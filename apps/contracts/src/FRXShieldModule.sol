// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {AccessControl} from "@openzeppelin/contracts/access/AccessControl.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {PendingTransactionStorage} from "./PendingTransactionStorage.sol";
import {RiskPolicyManager} from "./RiskPolicyManager.sol";

/**
 * @title FRXShieldModule
 * @notice Transaction interception gate with adaptive delay queue and invalidation.
 */
contract FRXShieldModule is AccessControl, ReentrancyGuard {
    bytes32 public constant RELAYER_ROLE = keccak256("RELAYER_ROLE");

    bytes4 private constant APPROVE_SELECTOR = 0x095ea7b3;

    PendingTransactionStorage public immutable storage_;
    RiskPolicyManager public immutable policy;

    event TransactionQueued(
        bytes32 indexed pendingId,
        address indexed user,
        address target,
        bytes32 indexed userOpHash,
        uint8 provisionalRiskScore,
        uint256 executableAt,
        bool isInfiniteApproval
    );
    event RiskFinalized(bytes32 indexed pendingId, uint8 riskScore, uint256 executableAt);
    event TransactionExecuted(bytes32 indexed pendingId, address indexed user);
    event TransactionInvalidated(bytes32 indexed pendingId, address indexed user);
    event TransactionForceExecuted(bytes32 indexed pendingId, address indexed user);

    error NotExecutableYet();
    error AlreadyFinalizedOrInvalid();
    error ExecutionFailed(bytes reason);
    error UnauthorizedCaller();

    constructor(address admin, PendingTransactionStorage storageContract, RiskPolicyManager policyManager) {
        _grantRole(DEFAULT_ADMIN_ROLE, admin);
        _grantRole(RELAYER_ROLE, admin);
        storage_ = storageContract;
        policy = policyManager;
    }

    function grantRelayer(address relayer) external onlyRole(DEFAULT_ADMIN_ROLE) {
        _grantRole(RELAYER_ROLE, relayer);
    }

    /**
     * @notice Enqueue a transaction for delayed execution. Called by smart account or authorized caller.
     */
    function enqueue(address user, address target, bytes calldata callData, bytes32 userOpHash)
        external
        nonReentrant
        returns (bytes32 pendingId)
    {
        if (msg.sender != user && !hasRole(RELAYER_ROLE, msg.sender)) revert UnauthorizedCaller();

        (bool isApprove, bool isInfinite, address spender, uint256 amount) = _parseApprove(callData);

        uint8 provisionalScore = isInfinite ? 8 : (isApprove ? 5 : 3);
        uint256 delay = policy.delayForScore(provisionalScore);
        uint256 executableAt = block.timestamp + delay;

        pendingId = storage_.store(
            user, target, callData, userOpHash, provisionalScore, executableAt, isInfinite, spender, amount
        );

        emit TransactionQueued(pendingId, user, target, userOpHash, provisionalScore, executableAt, isInfinite);
    }

    /// @notice Release held UserOperation execution after approval (relayer-only bookkeeping hook).
    function releaseExecution(bytes32 pendingId) external onlyRole(RELAYER_ROLE) {
        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        if (txRef.status != PendingTransactionStorage.Status.Queued) revert AlreadyFinalizedOrInvalid();
        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Released);
    }

    /**
     * @notice Finalize off-chain deterministic + AI risk score before execution window.
     */
    function finalizeRisk(bytes32 pendingId, uint8 riskScore) external onlyRole(RELAYER_ROLE) {
        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        if (txRef.status != PendingTransactionStorage.Status.Queued) revert AlreadyFinalizedOrInvalid();

        uint256 delay = policy.delayForScore(riskScore);
        uint256 executableAt = block.timestamp + delay;
        storage_.updateRisk(pendingId, riskScore, executableAt);
        emit RiskFinalized(pendingId, riskScore, executableAt);
    }

    /**
     * @notice Execute queued transaction after delay expires.
     */
    function execute(bytes32 pendingId) external nonReentrant {
        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        if (txRef.status != PendingTransactionStorage.Status.Queued) revert AlreadyFinalizedOrInvalid();
        if (block.timestamp < txRef.executableAt) revert NotExecutableYet();

        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Released);
        _executeCall(txRef.user, txRef.target, txRef.callData);

        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Executed);
        emit TransactionExecuted(pendingId, txRef.user);
    }

    /**
     * @notice Permanently invalidate — no nonce replacement hacks.
     */
    function invalidate(bytes32 pendingId) external {
        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        if (txRef.status != PendingTransactionStorage.Status.Queued) revert AlreadyFinalizedOrInvalid();
        if (msg.sender != txRef.user && !hasRole(RELAYER_ROLE, msg.sender)) revert UnauthorizedCaller();

        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Invalidated);
        emit TransactionInvalidated(pendingId, txRef.user);
    }

    /**
     * @notice Force execute before delay — explicit user intent via relayer.
     */
    function forceExecute(bytes32 pendingId) external onlyRole(RELAYER_ROLE) nonReentrant {
        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        if (txRef.status != PendingTransactionStorage.Status.Queued) revert AlreadyFinalizedOrInvalid();

        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Released);
        _executeCall(txRef.user, txRef.target, txRef.callData);

        storage_.setStatus(pendingId, PendingTransactionStorage.Status.Executed);
        emit TransactionForceExecuted(pendingId, txRef.user);
    }

    function _executeCall(address user, address target, bytes memory callData) internal {
        // Demo smart account path: execute via account so msg.sender is the smart account
        (bool isAccount, bytes memory reason) = user.call(
            abi.encodeWithSignature("executeFromShield(address,bytes)", target, callData)
        );
        if (isAccount) return;

        (bool success, bytes memory directReason) = target.call(callData);
        if (!success) revert ExecutionFailed(reason.length > 0 ? reason : directReason);
    }

    function _parseApprove(bytes calldata callData)
        internal
        pure
        returns (bool isApprove, bool isInfinite, address spender, uint256 amount)
    {
        if (callData.length < 68) return (false, false, address(0), 0);
        bytes4 selector = bytes4(callData[:4]);
        if (selector != APPROVE_SELECTOR) return (false, false, address(0), 0);

        isApprove = true;
        spender = address(uint160(uint256(bytes32(callData[4:36]))));
        amount = uint256(bytes32(callData[36:68]));
        isInfinite = amount == type(uint256).max;
    }
}

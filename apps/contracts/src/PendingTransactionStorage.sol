// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title PendingTransactionStorage
 * @notice Canonical storage for shield-delayed transactions.
 */
contract PendingTransactionStorage {
    enum Status {
        Queued,
        Released,
        Executed,
        Invalidated
    }

    struct PendingTransaction {
        address user;
        address target;
        bytes callData;
        bytes32 userOpHash;
        uint8 riskScore;
        Status status;
        uint256 executableAt;
        bool isInfiniteApproval;
        address spender;
        uint256 approvalAmount;
    }

    mapping(bytes32 => PendingTransaction) public transactions;
    mapping(bytes32 => bytes32) public pendingIdByUserOpHash;
    mapping(address => bytes32[]) private _userPendingIds;
    uint256 public nonce;

    event Stored(bytes32 indexed pendingId, address indexed user, address target);

    error NotAuthorized();
    error TransactionNotFound();
    error InvalidStatusTransition();

    address public shieldModule;

    modifier onlyShield() {
        if (msg.sender != shieldModule) revert NotAuthorized();
        _;
    }

    function setShieldModule(address module) external {
        require(shieldModule == address(0), "Already set");
        shieldModule = module;
    }

    function store(
        address user,
        address target,
        bytes calldata callData,
        bytes32 userOpHash,
        uint8 riskScore,
        uint256 executableAt,
        bool isInfiniteApproval,
        address spender,
        uint256 approvalAmount
    ) external onlyShield returns (bytes32 pendingId) {
        pendingId = keccak256(abi.encodePacked(user, target, callData, block.timestamp, nonce++));
        transactions[pendingId] = PendingTransaction({
            user: user,
            target: target,
            callData: callData,
            userOpHash: userOpHash,
            riskScore: riskScore,
            status: Status.Queued,
            executableAt: executableAt,
            isInfiniteApproval: isInfiniteApproval,
            spender: spender,
            approvalAmount: approvalAmount
        });
        if (userOpHash != bytes32(0)) {
            pendingIdByUserOpHash[userOpHash] = pendingId;
        }
        _userPendingIds[user].push(pendingId);
        emit Stored(pendingId, user, target);
    }

    function updateRisk(bytes32 pendingId, uint8 riskScore, uint256 executableAt) external onlyShield {
        PendingTransaction storage txRef = transactions[pendingId];
        if (txRef.user == address(0)) revert TransactionNotFound();
        if (txRef.status != Status.Queued) revert InvalidStatusTransition();
        txRef.riskScore = riskScore;
        txRef.executableAt = executableAt;
    }

    function setStatus(bytes32 pendingId, Status status) external onlyShield {
        PendingTransaction storage txRef = transactions[pendingId];
        if (txRef.user == address(0)) revert TransactionNotFound();
        txRef.status = status;
    }

    function get(bytes32 pendingId) external view returns (PendingTransaction memory) {
        PendingTransaction memory txRef = transactions[pendingId];
        if (txRef.user == address(0)) revert TransactionNotFound();
        return txRef;
    }

    function getUserPendingIds(address user) external view returns (bytes32[] memory) {
        return _userPendingIds[user];
    }
}

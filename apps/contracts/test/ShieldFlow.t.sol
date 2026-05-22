// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Test} from "forge-std/Test.sol";
import {PendingTransactionStorage} from "../src/PendingTransactionStorage.sol";
import {RiskPolicyManager} from "../src/RiskPolicyManager.sol";
import {FRXShieldModule} from "../src/FRXShieldModule.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MaliciousSpender} from "../src/mocks/MaliciousSpender.sol";
import {DemoSmartAccount} from "../src/DemoSmartAccount.sol";

contract ShieldFlowTest is Test {
    PendingTransactionStorage storage_;
    RiskPolicyManager policy;
    FRXShieldModule shield;
    MockUSDC usdc;
    MaliciousSpender spender;
    DemoSmartAccount account;

    address owner = makeAddr("owner");
    address relayer = makeAddr("relayer");

    function setUp() public {
        storage_ = new PendingTransactionStorage();
        policy = new RiskPolicyManager(address(this));
        shield = new FRXShieldModule(address(this), storage_, policy);
        storage_.setShieldModule(address(shield));
        shield.grantRelayer(relayer);

        usdc = new MockUSDC();
        spender = new MaliciousSpender();
        account = new DemoSmartAccount(owner, address(shield));
        usdc.mint(address(account), 1_000_000e6);
    }

    function testEnqueueInfiniteApprovalSetsHighBaseline() public {
        bytes memory callData = abi.encodeWithSelector(
            usdc.approve.selector, address(spender), type(uint256).max
        );

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        assertTrue(txRef.isInfiniteApproval);
        assertEq(txRef.riskScore, 8);
        assertGe(txRef.executableAt, block.timestamp + 120);
    }

    function testFinalizeRiskUpdatesDelay() public {
        bytes memory callData = abi.encodeWithSelector(usdc.approve.selector, address(spender), 100e6);

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        vm.prank(relayer);
        shield.finalizeRisk(pendingId, 9);

        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        assertEq(txRef.riskScore, 9);
        assertGe(txRef.executableAt, block.timestamp + 120);
    }

    function testExecuteAfterDelay() public {
        bytes memory callData = abi.encodeWithSelector(usdc.approve.selector, address(spender), 100e6);

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        vm.prank(relayer);
        shield.finalizeRisk(pendingId, 3);

        vm.warp(block.timestamp + 1);

        shield.execute(pendingId);
        assertEq(usdc.allowance(address(account), address(spender)), 100e6);
    }

    function testInvalidatePreventsExecute() public {
        bytes memory callData = abi.encodeWithSelector(
            usdc.approve.selector, address(spender), type(uint256).max
        );

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        vm.prank(owner);
        account.invalidate(pendingId);

        vm.warp(block.timestamp + 200);
        vm.expectRevert(FRXShieldModule.AlreadyFinalizedOrInvalid.selector);
        shield.execute(pendingId);
    }

    function testForceExecuteBypassesDelay() public {
        bytes memory callData = abi.encodeWithSelector(
            usdc.approve.selector, address(spender), type(uint256).max
        );

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        vm.prank(relayer);
        shield.forceExecute(pendingId);

        assertEq(usdc.allowance(address(account), address(spender)), type(uint256).max);
    }

    function testApproveDetection() public {
        bytes memory callData = abi.encodeWithSelector(usdc.approve.selector, address(spender), 500e6);

        vm.prank(owner);
        bytes32 pendingId = account.enqueue(address(usdc), callData);

        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        assertEq(txRef.spender, address(spender));
        assertEq(txRef.approvalAmount, 500e6);
        assertFalse(txRef.isInfiniteApproval);
    }

    function testEnqueueStoresUserOpHash() public {
        bytes32 userOpHash = keccak256("test-user-op");
        bytes memory callData = abi.encodeWithSelector(usdc.approve.selector, address(spender), 100e6);

        vm.prank(relayer);
        bytes32 pendingId = shield.enqueue(owner, address(usdc), callData, userOpHash);

        PendingTransactionStorage.PendingTransaction memory txRef = storage_.get(pendingId);
        assertEq(txRef.userOpHash, userOpHash);
        assertEq(storage_.pendingIdByUserOpHash(userOpHash), pendingId);
    }
}

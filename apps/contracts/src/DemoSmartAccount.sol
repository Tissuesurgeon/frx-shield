// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {FRXShieldModule} from "./FRXShieldModule.sol";

/**
 * @title DemoSmartAccount
 * @notice Minimal smart account for hackathon demos — only shield may execute on its behalf.
 */
contract DemoSmartAccount {
    address public owner;
    address public shieldModule;

    event ShieldModuleUpdated(address indexed shieldModule);
    event Executed(address indexed target, bytes callData);

    error NotOwner();
    error NotShield();
    error CallFailed(bytes reason);

    constructor(address _owner, address _shieldModule) {
        owner = _owner;
        if (_shieldModule != address(0)) {
            shieldModule = _shieldModule;
            emit ShieldModuleUpdated(_shieldModule);
        }
    }

    modifier onlyOwner() {
        if (msg.sender != owner) revert NotOwner();
        _;
    }

    modifier onlyShield() {
        if (msg.sender != shieldModule) revert NotShield();
        _;
    }

    function setShieldModule(address module) external onlyOwner {
        shieldModule = module;
        emit ShieldModuleUpdated(module);
    }

    function enqueue(address target, bytes calldata callData) external onlyOwner returns (bytes32) {
        return FRXShieldModule(shieldModule).enqueue(address(this), target, callData, bytes32(0));
    }

    function invalidate(bytes32 pendingId) external onlyOwner {
        FRXShieldModule(shieldModule).invalidate(pendingId);
    }

    function executeFromShield(address target, bytes calldata callData) external onlyShield {
        (bool success, bytes memory reason) = target.call(callData);
        if (!success) revert CallFailed(reason);
        emit Executed(target, callData);
    }

    receive() external payable {}
}

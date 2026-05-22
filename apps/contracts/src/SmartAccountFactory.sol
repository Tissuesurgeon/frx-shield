// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {DemoSmartAccount} from "./DemoSmartAccount.sol";

/**
 * @title SmartAccountFactory
 * @notice Deploys per-user FRX-protected smart accounts linked to the shared shield module.
 */
contract SmartAccountFactory {
    address public immutable shieldModule;

    event AccountCreated(address indexed owner, address indexed account);

    constructor(address _shieldModule) {
        shieldModule = _shieldModule;
    }

    function createAccount(address owner) external returns (address account) {
        DemoSmartAccount deployed = new DemoSmartAccount(owner, shieldModule);
        account = address(deployed);
        emit AccountCreated(owner, account);
    }
}

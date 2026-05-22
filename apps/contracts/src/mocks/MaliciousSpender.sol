// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title MaliciousSpender
 * @notice Demo contract representing a phishing spender for hackathon demos.
 */
contract MaliciousSpender {
    event ApprovalReceived(address indexed owner, address indexed token, uint256 amount);

    function onApproval(address token, address owner, uint256 amount) external {
        emit ApprovalReceived(owner, token, amount);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title RiskPolicyManager
 * @notice Configurable delay thresholds and risk band mapping.
 */
contract RiskPolicyManager is Ownable {
    uint256 public lowDelay = 0;
    uint256 public mediumDelay = 20;
    uint256 public highDelay = 120;

    uint256 public lowMaxScore = 3;
    uint256 public mediumMaxScore = 6;

    uint256 public abnormalApprovalThreshold = 1_000_000 ether;

    event DelaysUpdated(uint256 lowDelay, uint256 mediumDelay, uint256 highDelay);

    constructor(address initialOwner) Ownable(initialOwner) {}

    function setDelays(uint256 _low, uint256 _medium, uint256 _high) external onlyOwner {
        lowDelay = _low;
        mediumDelay = _medium;
        highDelay = _high;
        emit DelaysUpdated(_low, _medium, _high);
    }

    function setScoreThresholds(uint256 _lowMax, uint256 _mediumMax) external onlyOwner {
        lowMaxScore = _lowMax;
        mediumMaxScore = _mediumMax;
    }

    function setAbnormalApprovalThreshold(uint256 threshold) external onlyOwner {
        abnormalApprovalThreshold = threshold;
    }

    function delayForScore(uint8 score) external view returns (uint256) {
        if (score <= lowMaxScore) return lowDelay;
        if (score <= mediumMaxScore) return mediumDelay;
        return highDelay;
    }

    function threatLevelForScore(uint8 score) external view returns (string memory) {
        if (score <= lowMaxScore) return "LOW";
        if (score <= mediumMaxScore) return "MEDIUM";
        return "HIGH";
    }
}

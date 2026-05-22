// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @notice Mintable test DAI for Sepolia demos.
contract TestDAI is ERC20 {
    address public minter;

    constructor(address admin) ERC20("Test DAI", "tDAI") {
        minter = admin;
    }

    function mint(address to, uint256 amount) external {
        require(msg.sender == minter, "Not minter");
        _mint(to, amount);
    }

    function setMinter(address newMinter) external {
        require(msg.sender == minter, "Not minter");
        minter = newMinter;
    }
}

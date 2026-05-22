// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {PendingTransactionStorage} from "../src/PendingTransactionStorage.sol";
import {RiskPolicyManager} from "../src/RiskPolicyManager.sol";
import {FRXShieldModule} from "../src/FRXShieldModule.sol";
import {TestDAI} from "../src/mocks/TestDAI.sol";

/// @notice Sepolia production MVP — shield infra + optional TestDAI (USDC uses Circle Sepolia address).
contract DeploySepolia is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        vm.startBroadcast(deployerKey);

        PendingTransactionStorage storage_ = new PendingTransactionStorage();
        RiskPolicyManager policy = new RiskPolicyManager(deployer);
        FRXShieldModule shield = new FRXShieldModule(deployer, storage_, policy);
        storage_.setShieldModule(address(shield));

        TestDAI testDai = new TestDAI(deployer);

        vm.stopBroadcast();

        console2.log("STORAGE_ADDRESS", address(storage_));
        console2.log("POLICY_ADDRESS", address(policy));
        console2.log("SHIELD_MODULE_ADDRESS", address(shield));
        console2.log("TEST_DAI_ADDRESS", address(testDai));
        console2.log("SEPOLIA_USDC", 0x1c7D4B196Cb0C7B01d743Fbc6116a902379C7238);
        console2.log("SEPOLIA_WETH", 0x7B79995E5F793A07Bc2C331C0e7cdBB2098bB619);
    }
}

// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console2} from "forge-std/Script.sol";
import {PendingTransactionStorage} from "../src/PendingTransactionStorage.sol";
import {RiskPolicyManager} from "../src/RiskPolicyManager.sol";
import {FRXShieldModule} from "../src/FRXShieldModule.sol";
import {MockUSDC} from "../src/mocks/MockUSDC.sol";
import {MaliciousSpender} from "../src/mocks/MaliciousSpender.sol";
import {DemoSmartAccount} from "../src/DemoSmartAccount.sol";

contract Deploy is Script {
    function run() external {
        uint256 chainId = block.chainid;
        uint256 deployerPrivateKey;

        if (chainId == 31337) {
            deployerPrivateKey = vm.envOr(
                "DEPLOYER_PRIVATE_KEY",
                uint256(0xac0974bec39a17e36ba4a6b4d238ff944bacb478cbed5efcae784d7bf4f2ff80)
            );
        } else {
            deployerPrivateKey = vm.envUint("DEPLOYER_PRIVATE_KEY");
        }

        address deployer = vm.addr(deployerPrivateKey);

        vm.startBroadcast(deployerPrivateKey);

        PendingTransactionStorage storage_ = new PendingTransactionStorage();
        RiskPolicyManager policy = new RiskPolicyManager(deployer);
        FRXShieldModule shield = new FRXShieldModule(deployer, storage_, policy);
        storage_.setShieldModule(address(shield));
        MockUSDC usdc = new MockUSDC();
        MaliciousSpender malicious = new MaliciousSpender();
        DemoSmartAccount account = new DemoSmartAccount(deployer, address(shield));

        usdc.mint(address(account), 10_000_000e6);

        vm.stopBroadcast();

        console2.log("STORAGE", address(storage_));
        console2.log("POLICY", address(policy));
        console2.log("SHIELD", address(shield));
        console2.log("USDC", address(usdc));
        console2.log("MALICIOUS", address(malicious));
        console2.log("SMART_ACCOUNT", address(account));
        console2.log("DEPLOYER", deployer);
    }
}

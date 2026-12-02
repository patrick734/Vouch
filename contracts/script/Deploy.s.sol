// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Script, console2} from "forge-std/Script.sol";
import {VouchFeeVault} from "../src/VouchFeeVault.sol";
import {Vouch} from "../src/Vouch.sol";

/**
 * Deploys Vouch on Elysium mainnet: the fee vault and the reviews contract. The fee defaults to 0.002 HYPE per review.
 *
 *   forge script script/Deploy.s.sol --rpc-url <elysium rpc> --broadcast --account <keystore>
 */
contract Deploy is Script {
    function run() external returns (VouchFeeVault vault, Vouch vouch) {
        if (block.chainid != 99901 && !vm.envOr("ALLOW_OTHER_CHAIN", false)) {
            revert("Not Elysium mainnet (chain 99901)");
        }
        vm.startBroadcast();
        address owner = vm.envOr("OWNER", msg.sender);
        address treasury = vm.envOr("TREASURY", owner);
        vault = new VouchFeeVault(owner, treasury);
        vouch = new Vouch(owner, payable(address(vault)), vm.envOr("REVIEW_FEE", uint256(0.002 ether)));
        vm.stopBroadcast();
        console2.log("VouchFeeVault:", address(vault));
        console2.log("Vouch:        ", address(vouch));
        console2.log("Owner:", owner, "Treasury:", treasury);
        console2.log("Deployed at block (approx):", block.number);
    }
}

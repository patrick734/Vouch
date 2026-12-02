// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {VouchFeeVault} from "../src/VouchFeeVault.sol";
import {Vouch} from "../src/Vouch.sol";

/// Reviews a real Montra coin on a fork of Elysium. Skipped unless ELYSIUM_RPC_URL is set.
///   ELYSIUM_RPC_URL=https://rpc.elysium.kinetiq.xyz forge test --match-contract VouchFork -vv
contract VouchForkTest is Test {
    address constant TIP = 0x271fCb3Cd78139B759604dA0e550f6b8a0180131;
    address constant TIP_CREATOR = 0x453088ef2869F1eeB500FBCe1899f0c7801a187A;

    function setUp() public {
        string memory url = vm.envOr("ELYSIUM_RPC_URL", string(""));
        if (bytes(url).length == 0) vm.skip(true);
        vm.createSelectFork(url);
    }

    function test_reviewARealMontraCoin() public {
        VouchFeeVault vault = new VouchFeeVault(address(this), address(this));
        Vouch vouch = new Vouch(address(this), payable(address(vault)), 0.002 ether);
        assertEq(vouch.creatorOf(TIP), TIP_CREATOR);
        address fan = makeAddr("fan");
        vm.deal(fan, 1 ether);
        vm.prank(fan);
        vm.expectRevert(Vouch.NotHolder.selector);
        vouch.review{value: 0.002 ether}(TIP, 5, "");
        deal(TIP, fan, 1_000_000e18); // give the fan some $TIP (sets its balance in the token's storage)
        vm.prank(fan);
        uint256 id = vouch.review{value: 0.002 ether}(TIP, 5, "tipped my favourite dev");
        vm.prank(TIP_CREATOR);
        vouch.reply(id, "thank you");
        assertEq(vouch.statsOf(TIP).starSum, 5);
    }
}

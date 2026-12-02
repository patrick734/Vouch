// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {Test} from "forge-std/Test.sol";
import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {VouchFeeVault} from "../src/VouchFeeVault.sol";
import {Vouch} from "../src/Vouch.sol";

/// Like a Montra coin: an ERC-20 that names the wallet that launched it.
contract Coin is ERC20 {
    address public creator;

    constructor(address creator_) ERC20("Coin", "COIN") {
        creator = creator_;
        _mint(msg.sender, 1000e18);
    }
}

contract PlainCoin is ERC20 {
    constructor() ERC20("Plain", "PLN") {
        _mint(msg.sender, 1e18);
    }
}

contract VouchTest is Test {
    VouchFeeVault vault;
    Vouch vouch;
    Coin coin;
    address owner = makeAddr("owner");
    address treasury = makeAddr("treasury");
    address dev = makeAddr("dev");
    address alice = makeAddr("alice");
    address bob = makeAddr("bob");
    address carol = makeAddr("carol");
    uint256 constant FEE = 0.002 ether;

    function setUp() public {
        vault = new VouchFeeVault(owner, treasury);
        vouch = new Vouch(owner, payable(address(vault)), FEE);
        coin = new Coin(dev);
        coin.transfer(alice, 100e18); // 10%
        coin.transfer(bob, 5e18); // 0.5%
        coin.transfer(dev, 50e18);
        for (uint256 i; i < 4; ++i) {
            vm.deal([alice, bob, carol, dev][i], 1 ether);
        }
    }

    function _review(address who, uint8 stars, string memory text) internal returns (uint256) {
        vm.prank(who);
        return vouch.review{value: FEE}(address(coin), stars, text);
    }

    function _ids(uint256 a) internal pure returns (uint256[] memory ids) {
        ids = new uint256[](1);
        ids[0] = a;
    }

    function test_holdersReviewAndStatsAddUp() public {
        uint256 a = _review(alice, 5, "solid team");
        uint256 b = _review(bob, 2, "slow site");
        Vouch.Review memory r = vouch.getReviews(_ids(a))[0];
        assertEq(r.author, alice);
        assertEq(r.stars, 5);
        assertEq(r.heldBps, 1000);
        assertEq(r.held, 100e18);
        assertEq(vouch.getReviews(_ids(b))[0].heldBps, 50);
        Vouch.CoinStats memory s = vouch.statsOf(address(coin));
        assertEq(s.reviews, 2);
        assertEq(s.starSum, 7);
        assertEq(s.byStars[4], 1);
        assertEq(s.byStars[1], 1);
        assertEq(address(vault).balance, 2 * FEE);
        assertEq(vouch.reviewsOf(address(coin)).length, 2);
        assertEq(vouch.reviewsBy(alice)[0], a);
        assertEq(vouch.coinCount(), 1);
        (address[] memory list, Vouch.CoinStats[] memory st) = vouch.coins(0, 10);
        assertEq(list[0], address(coin));
        assertEq(st[0].reviews, 2);
    }

    function test_onlyHoldersAndNotTheCreator() public {
        vm.prank(carol);
        vm.expectRevert(Vouch.NotHolder.selector);
        vouch.review{value: FEE}(address(coin), 5, "");
        vm.prank(dev);
        vm.expectRevert(Vouch.OwnCoin.selector);
        vouch.review{value: FEE}(address(coin), 5, "best coin");
        PlainCoin plain = new PlainCoin();
        plain.transfer(alice, 1);
        vm.prank(alice);
        vm.expectRevert(Vouch.NotACoin.selector);
        vouch.review{value: FEE}(address(plain), 5, "");
    }

    function test_validation() public {
        vm.startPrank(alice);
        vm.expectRevert(abi.encodeWithSelector(Vouch.WrongValue.selector, FEE));
        vouch.review(address(coin), 5, "");
        vm.expectRevert(Vouch.BadStars.selector);
        vouch.review{value: FEE}(address(coin), 0, "");
        vm.expectRevert(Vouch.BadStars.selector);
        vouch.review{value: FEE}(address(coin), 6, "");
        bytes memory long = new bytes(281);
        for (uint256 i; i < long.length; ++i) {
            long[i] = "a";
        }
        vm.expectRevert(Vouch.BadText.selector);
        vouch.review{value: FEE}(address(coin), 3, string(long));
        vm.stopPrank();
    }

    function test_updateReplacesAndClearsReply() public {
        uint256 id = _review(alice, 2, "meh");
        vm.prank(bob);
        vm.expectRevert(Vouch.NotCreator.selector);
        vouch.reply(id, "hi");
        vm.prank(dev);
        vouch.reply(id, "fixed it, take another look");
        vm.prank(dev);
        vm.expectRevert(Vouch.AlreadyReplied.selector);
        vouch.reply(id, "again");
        assertEq(vouch.getReviews(_ids(id))[0].reply, "fixed it, take another look");

        vm.warp(block.timestamp + 1 days);
        vm.prank(alice);
        coin.transfer(carol, 50e18); // alice now holds 5%
        uint256 again = _review(alice, 4, "better now");
        assertEq(again, id); // same review, replaced
        Vouch.Review memory r = vouch.getReviews(_ids(id))[0];
        assertEq(r.stars, 4);
        assertEq(r.heldBps, 500);
        assertEq(r.reply, "");
        assertEq(r.repliedAt, 0);
        assertGt(r.updatedAt, r.createdAt);
        Vouch.CoinStats memory s = vouch.statsOf(address(coin));
        assertEq(s.reviews, 1);
        assertEq(s.starSum, 4);
        assertEq(s.byStars[1], 0);
        assertEq(s.byStars[3], 1);
        (bool found, uint256 rid) = vouch.reviewIdOf(address(coin), alice);
        assertTrue(found);
        assertEq(rid, id);
        vm.prank(dev);
        vouch.reply(id, "thanks!"); // a new version can be replied to again
    }

    function test_fee() public {
        vm.prank(owner);
        vm.expectRevert(Vouch.InvalidConfig.selector);
        vouch.setFee(0.2 ether);
        vm.prank(alice);
        vm.expectRevert();
        vouch.setFee(0);
        vm.prank(owner);
        vouch.setFee(0);
        vm.prank(alice);
        vouch.review(address(coin), 5, "");
        assertEq(address(vault).balance, 0);
        vm.prank(bob);
        vouch.review(address(coin), 1, "");
        assertEq(vouch.statsOf(address(coin)).reviews, 2);
    }

    /// Any sequence of reviews and rewrites keeps the stats equal to the stored reviews.
    function testFuzz_statsMatchReviews(uint8[6] memory stars, bool[6] memory byAlice) public {
        vm.prank(owner);
        vouch.setFee(0);
        uint256 sum;
        for (uint256 i; i < 6; ++i) {
            uint8 s = uint8(bound(stars[i], 1, 5));
            vm.prank(byAlice[i] ? alice : bob);
            vouch.review(address(coin), s, "");
        }
        uint256[] memory ids = vouch.reviewsOf(address(coin));
        Vouch.Review[] memory rs = vouch.getReviews(ids);
        uint32[5] memory counts;
        for (uint256 i; i < rs.length; ++i) {
            sum += rs[i].stars;
            ++counts[rs[i].stars - 1];
        }
        Vouch.CoinStats memory st = vouch.statsOf(address(coin));
        assertEq(st.reviews, rs.length);
        assertEq(st.starSum, sum);
        for (uint256 k; k < 5; ++k) {
            assertEq(st.byStars[k], counts[k]);
        }
    }
}

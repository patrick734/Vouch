// SPDX-License-Identifier: MIT
pragma solidity 0.8.26;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {Ownable, Ownable2Step} from "@openzeppelin/contracts/access/Ownable2Step.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";

/// @notice Montra coins expose the wallet that launched them.
interface ICreatorToken {
    function creator() external view returns (address);
}

/**
 * @title Vouch
 * @notice Holder reviews for every coin on Elysium. A wallet that holds a coin can rate it 1 to 5 stars with a short
 *         review; each review records how much of the supply the reviewer held at the time, so readers can weigh it.
 *         A wallet has one review per coin and can change it later. The coin's creator (read from the coin, as every
 *         Montra coin records it) can't review their own coin but can post one public reply to each review.
 *
 *         Every review and reply is stored on-chain, and each coin keeps running totals (number of reviews, sum of
 *         stars, count per star) so its rating is read straight from the chain. A small flat fee in HYPE per new or
 *         changed review goes to the fee vault, to keep reviews from being spammed; replies are free. The owner can
 *         change the fee within its cap and nothing else.
 */
contract Vouch is Ownable2Step, ReentrancyGuard {
    uint256 public constant MAX_FEE = 0.1 ether;
    uint256 public constant MAX_TEXT = 280;

    struct Review {
        address coin;
        address author;
        uint8 stars;
        uint40 createdAt;
        uint40 updatedAt;
        /// @notice The author's share of the coin's supply when they last wrote it, in basis points (10000 = all).
        uint16 heldBps;
        /// @notice The author's balance when they last wrote it.
        uint256 held;
        string text;
        /// @notice The coin creator's reply ("" = none).
        string reply;
        uint40 repliedAt;
    }

    struct CoinStats {
        uint32 reviews;
        uint32 starSum;
        /// @notice How many reviews gave 1, 2, 3, 4 and 5 stars.
        uint32[5] byStars;
    }

    address payable public immutable feeVault;
    uint256 public fee;

    Review[] private _reviews;
    mapping(address coin => uint256[]) private _byCoin;
    mapping(address author => uint256[]) private _byAuthor;
    mapping(address coin => mapping(address author => uint256)) private _reviewOf; // id + 1
    mapping(address coin => CoinStats) private _stats;
    /// @notice Coins in the order they got their first review.
    address[] private _coins;

    event Reviewed(
        uint256 indexed id,
        address indexed coin,
        address indexed author,
        uint8 stars,
        uint16 heldBps,
        bool updated,
        string text
    );
    event Replied(uint256 indexed id, address indexed coin, string reply);
    event FeeSet(uint256 fee);

    error InvalidConfig();
    error WrongValue(uint256 expected);
    error NotACoin();
    error BadStars();
    error BadText();
    error NotHolder();
    error OwnCoin();
    error NotCreator();
    error AlreadyReplied();
    error TransferFailed();

    constructor(address owner_, address payable feeVault_, uint256 fee_) Ownable(owner_) {
        if (feeVault_ == address(0) || fee_ > MAX_FEE) revert InvalidConfig();
        feeVault = feeVault_;
        fee = fee_;
        emit FeeSet(fee_);
    }

    /**
     * @notice Rates `coin` 1 to 5 stars with a review (up to 280 bytes). You must hold some of the coin. Writing again
     *         replaces your review (and clears the creator's reply to it). Send the fee.
     */
    function review(address coin, uint8 stars, string calldata text)
        external
        payable
        nonReentrant
        returns (uint256 id)
    {
        if (msg.value != fee) revert WrongValue(fee);
        if (stars < 1 || stars > 5) revert BadStars();
        if (bytes(text).length > MAX_TEXT) revert BadText();
        address creator = creatorOf(coin);
        if (creator == address(0)) revert NotACoin();
        if (msg.sender == creator) revert OwnCoin();
        (uint256 held, uint16 bps) = _holding(coin, msg.sender);
        bool updated;
        (id, updated) = _write(coin, stars, text, held, bps);
        if (fee != 0) {
            (bool ok,) = feeVault.call{value: fee}("");
            if (!ok) revert TransferFailed();
        }
        emit Reviewed(id, coin, msg.sender, stars, bps, updated, text);
    }

    /// @notice The coin's creator replies to a review, once per version of it (up to 280 bytes). Free.
    function reply(uint256 id, string calldata text) external {
        Review storage r = _reviews[id];
        if (msg.sender != creatorOf(r.coin)) revert NotCreator();
        uint256 n = bytes(text).length;
        if (n == 0 || n > MAX_TEXT) revert BadText();
        if (r.repliedAt != 0) revert AlreadyReplied();
        r.reply = text;
        r.repliedAt = uint40(block.timestamp);
        emit Replied(id, r.coin, text);
    }

    // ------------------------------------------------------------------ views

    /// @notice The wallet that launched `coin`, or address(0) if it doesn't say.
    function creatorOf(address coin) public view returns (address) {
        if (coin.code.length == 0) return address(0);
        try ICreatorToken(coin).creator() returns (address c) {
            return c;
        } catch {
            return address(0);
        }
    }

    function reviewCount() external view returns (uint256) {
        return _reviews.length;
    }

    function getReviews(uint256[] calldata ids) external view returns (Review[] memory out) {
        out = new Review[](ids.length);
        for (uint256 i; i < ids.length; ++i) {
            out[i] = _reviews[ids[i]];
        }
    }

    function reviewsOf(address coin) external view returns (uint256[] memory) {
        return _byCoin[coin];
    }

    function reviewsBy(address author) external view returns (uint256[] memory) {
        return _byAuthor[author];
    }

    /// @notice A wallet's review of a coin, if it wrote one.
    function reviewIdOf(address coin, address author) external view returns (bool found, uint256 id) {
        uint256 v = _reviewOf[coin][author];
        return v == 0 ? (false, 0) : (true, v - 1);
    }

    function statsOf(address coin) external view returns (CoinStats memory) {
        return _stats[coin];
    }

    function coinCount() external view returns (uint256) {
        return _coins.length;
    }

    /// @notice Reviewed coins, `limit` from `start` (in the order they got their first review), with their stats.
    function coins(uint256 start, uint256 limit)
        external
        view
        returns (address[] memory list, CoinStats[] memory stats)
    {
        uint256 end = start + limit > _coins.length ? _coins.length : start + limit;
        if (start >= end) return (list, stats);
        list = new address[](end - start);
        stats = new CoinStats[](end - start);
        for (uint256 i = start; i < end; ++i) {
            list[i - start] = _coins[i];
            stats[i - start] = _stats[_coins[i]];
        }
    }

    // --------------------------------------------------------------- internal

    /// @dev The author's balance and their share of the supply in basis points. Holding nothing is refused.
    function _holding(address coin, address author) private view returns (uint256 held, uint16 bps) {
        held = IERC20(coin).balanceOf(author);
        if (held == 0) revert NotHolder();
        uint256 supply = IERC20(coin).totalSupply();
        bps = uint16(supply == 0 ? 0 : (held * 10_000) / supply);
    }

    /// @dev Stores a new review or replaces the author's existing one, keeping the coin's totals in step.
    function _write(address coin, uint8 stars, string calldata text, uint256 held, uint16 bps)
        private
        returns (uint256 id, bool updated)
    {
        CoinStats storage st = _stats[coin];
        uint256 existing = _reviewOf[coin][msg.sender];
        updated = existing != 0;
        if (updated) {
            id = existing - 1;
            Review storage r = _reviews[id];
            st.starSum -= r.stars;
            --st.byStars[r.stars - 1];
            r.stars = stars;
            r.updatedAt = uint40(block.timestamp);
            r.heldBps = bps;
            r.held = held;
            r.text = text;
            r.reply = "";
            r.repliedAt = 0;
        } else {
            id = _reviews.length;
            Review storage r = _reviews.push();
            r.coin = coin;
            r.author = msg.sender;
            r.stars = stars;
            r.createdAt = uint40(block.timestamp);
            r.updatedAt = uint40(block.timestamp);
            r.heldBps = bps;
            r.held = held;
            r.text = text;
            _reviewOf[coin][msg.sender] = id + 1;
            _byCoin[coin].push(id);
            _byAuthor[msg.sender].push(id);
            if (st.reviews == 0) _coins.push(coin);
            ++st.reviews;
        }
        st.starSum += stars;
        ++st.byStars[stars - 1];
    }

    function setFee(uint256 f) external onlyOwner {
        if (f > MAX_FEE) revert InvalidConfig();
        fee = f;
        emit FeeSet(f);
    }
}

# Vouch ($VOUCH)

Holder reviews for every coin on **Elysium mainnet** (chain 99901). Any coin launched on Montra can be rated 1 to 5
stars by wallets that hold it; each review shows how much of the supply its author held, and the coin's creator can
reply in public. Everything is on-chain.

| Folder | What's in it |
|---|---|
| `contracts/` | Foundry: `Vouch`, `VouchFeeVault`, tests (incl. a fuzz test that ratings match the reviews, and a fork test against a real Montra coin), deploy and verify scripts |
| `web/` | Next.js site: look up any coin, most reviewed coins, latest reviews, my reviews, a page per coin (average, star breakdown, reviews, creator replies, review form), docs |
| `brand/` | Token image, X profile picture and banner |

## The contract

- **review(coin, stars, text)** with the review fee. Text is up to 280 bytes.
  - The coin must name its `creator()` (every Montra coin does), and the author must hold some of it.
  - The review stores the author's balance and share of the supply (basis points) at that moment.
  - One review per wallet per coin: writing again replaces it, keeps its id, marks it edited and clears the creator's
    reply to the old version.
  - The creator can't review their own coin.
- **reply(id, text)**: the coin's creator posts one free public reply per version of a review.
- **Ratings:** each coin keeps running totals (reviews, sum of stars, count per star) in `statsOf(coin)`, so its
  rating is read straight from the chain. `coins(start, limit)` lists reviewed coins with their stats.
- **Fee:** the review fee (0.002 HYPE at launch, capped at 0.1) goes to the fee vault to keep out spam; replies are
  free. The owner can change the fee within its cap, nothing else. Reviews and replies can't be edited or deleted by
  anyone else.

## Tests

```bash
cd contracts && npm install && forge test        # 6 tests incl. a fuzz test that ratings always match the stored reviews
ELYSIUM_RPC_URL=https://rpc.elysium.kinetiq.xyz forge test --match-contract VouchFork   # reviews $TIP, its creator replies
cd ../web && npm install && npm run typecheck && npm run build
```

The site was also tested end to end on a fork of Elysium with $ROOM:
- two holders (1% and 0.05% of the supply) reviewed it, each review showing its share;
- a non-holder was refused, and the coin's real creator could only reply;
- the creator's reply appeared;
- an updated review cleared that reply and was marked edited;
- the 4.5 average showed with its breakdown, on the coin page and in "most reviewed";
- a `<script>` in a review showed as plain text.

## Launch runbook

1. **Deploy** from a fresh wallet: `forge script script/Deploy.s.sol --rpc-url https://rpc.elysium.kinetiq.xyz --broadcast --account <keystore>`.
   Optional env: `OWNER`, `TREASURY`, `REVIEW_FEE` (wei).
2. **Verify**: `OWNER=0x… ./script/verify.sh <vault> <vouch>`.
3. **Fill in `web/src/config/site.ts`** (`vouch`, `feeVault`) and put the site on Vercel (root `web`).
4. **Before launching $VOUCH**: `python3 tools/launch-check.py bots` from the Flip repo; afterwards its `report` command.
5. **After $VOUCH launches**: set `addresses.token`. Its own review page is then `/coin/<token>`.

"use client";

import { useAccount, useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { newest, useReviews, useTickers, vouch } from "@/lib/coins";
import { ReviewList } from "./review-list";
import { Section } from "./ui";

/** Reviews the connected wallet wrote. */
export function Mine() {
  const { address } = useAccount();
  const ids = useReadContract({ ...vouch, functionName: "reviewsBy", args: [address!], query: { enabled: IS_LIVE && !!address, refetchInterval: 15_000 } }).data as bigint[] | undefined;
  const { reviews } = useReviews(newest(ids, SITE.pageSize));
  const ticker = useTickers(reviews.map((r) => r.coin));
  return (
    <Section id="mine" index="04" title="My reviews">
      {!IS_LIVE ? (
        <p className="text-sm text-muted">Your reviews show here once Vouch is live.</p>
      ) : !address ? (
        <p className="text-sm text-muted">Connect your wallet to see the reviews you wrote.</p>
      ) : !reviews.length ? (
        <p className="text-sm text-muted">You haven&apos;t reviewed a coin yet.</p>
      ) : (
        <ReviewList reviews={reviews} showCoin coinLabel={ticker} />
      )}
    </Section>
  );
}

"use client";

import { useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { lastIds, useReviews, useTickers, vouch } from "@/lib/coins";
import { ReviewList } from "./review-list";
import { Section } from "./ui";

/** The latest reviews across all coins. */
export function Feed() {
  const count = useReadContract({ ...vouch, functionName: "reviewCount", query: { enabled: IS_LIVE, refetchInterval: 15_000 } }).data as bigint | undefined;
  const { reviews, isLoading } = useReviews(lastIds(count, SITE.feedSize));
  const ticker = useTickers(reviews.map((r) => r.coin));
  return (
    <Section id="latest" index="03" title="Latest reviews">
      {!IS_LIVE ? (
        <p className="text-sm text-muted">Reviews show here once Vouch is live.</p>
      ) : isLoading || count == null ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : !reviews.length ? (
        <p className="text-sm text-muted">No reviews yet.</p>
      ) : (
        <ReviewList reviews={reviews} showCoin coinLabel={ticker} />
      )}
    </Section>
  );
}

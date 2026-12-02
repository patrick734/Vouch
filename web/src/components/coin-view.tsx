"use client";

import type { Address } from "viem";
import { useAccount, useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { average, newest, toStats, useCoin, useNames, useReviews, vouch } from "@/lib/coins";
import { explorerAddress } from "@/lib/chain";
import { short } from "@/lib/format";
import { CoinArt } from "./coin-art";
import { ReviewForm } from "./review-form";
import { ReviewList } from "./review-list";
import { Breakdown, Stars } from "./stars";

/** A coin's page: its rating, breakdown and reviews, and the form for holders. */
export function CoinView({ coin }: { coin: Address }) {
  const { address } = useAccount();
  const c = useCoin(coin);
  const q = { enabled: IS_LIVE, refetchInterval: 15_000 };
  const ids = useReadContract({ ...vouch, functionName: "reviewsOf", args: [coin], query: q });
  const stats = useReadContract({ ...vouch, functionName: "statsOf", args: [coin], query: q });
  const mineId = useReadContract({ ...vouch, functionName: "reviewIdOf", args: [coin, address!], query: { ...q, enabled: IS_LIVE && !!address } });
  const { reviews, refetch } = useReviews(newest(ids.data as bigint[] | undefined, SITE.pageSize));
  const s = toStats(stats.data);
  const avg = average(s);
  const creatorName = useNames(c.creator ? [c.creator] : [])(c.creator ?? "");
  const mine = reviews.find((r) => address && r.author.toLowerCase() === address.toLowerCase());
  const refresh = () => Promise.all([ids.refetch(), stats.refetch(), mineId.refetch(), refetch()]);

  if (!c.loading && !c.isCoin)
    return (
      <div className="panel p-5 text-[15px] leading-relaxed">
        <span className="num">{coin}</span> doesn&apos;t say who launched it, so it can&apos;t be reviewed here.
        <p className="mt-2 text-[13px] text-muted">Every coin launched on Montra records its creator; paste one of those.</p>
      </div>
    );

  return (
    <div className="space-y-4">
      <div className="panel p-4 sm:p-5">
        <div className="flex flex-wrap items-center gap-4">
          <CoinArt src={c.image} symbol={c.symbol} size={72} />
          <div className="min-w-0 flex-1">
            <span className="label">Holder reviews</span>
            <h1 className="mt-1 break-words text-[24px] font-semibold tracking-tight sm:text-[32px]">
              {c.name ?? "…"} <span className="text-gold">{c.symbol ? `$${c.symbol}` : ""}</span>
            </h1>
            {c.description && <p className="mt-1 line-clamp-3 text-[13.5px] leading-relaxed text-soft">{c.description}</p>}
          </div>
        </div>
        <div className="mt-5 grid gap-5 sm:grid-cols-[auto_1fr] sm:items-center">
          <div>
            <div className="num text-[44px] font-semibold leading-none text-gold">{s.reviews ? avg.toFixed(1) : "–"}</div>
            <div className="mt-1.5">
              <Stars value={avg} size={16} />
            </div>
            <div className="num mt-1 text-[11.5px] text-muted">
              {s.reviews} review{s.reviews === 1 ? "" : "s"} from holders
            </div>
          </div>
          <Breakdown byStars={s.byStars} total={s.reviews} />
        </div>
        <p className="num mt-4 text-[11.5px] text-muted">
          Coin{" "}
          <a href={explorerAddress(coin)} target="_blank" rel="noreferrer" className="text-sea hover:underline">
            {coin}
          </a>{" "}
          · launched by {c.creator ? (creatorName ?? short(c.creator)) : "…"}, who can reply to reviews
        </p>
      </div>
      <div className="grid gap-4 lg:grid-cols-[1fr_360px]">
        <div className="panel p-4 sm:p-5">
          <span className="label">Reviews · newest first</span>
          <div className="mt-2">{reviews.length ? <ReviewList reviews={reviews} creator={c.creator} onDone={refresh} /> : <p className="text-sm text-muted">No reviews yet.</p>}</div>
        </div>
        <div className="panel self-start p-4 sm:p-5">
          <span className="label">{mine ? "Your review" : "Review it"}</span>
          <div className="mt-3">
            <ReviewForm coin={coin} creator={c.creator} symbol={c.symbol} mine={mine} onDone={refresh} />
          </div>
        </div>
      </div>
    </div>
  );
}

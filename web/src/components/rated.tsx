"use client";

import Link from "next/link";
import type { Address } from "viem";
import { useReadContract } from "wagmi";
import { IS_LIVE, SITE } from "@/config/site";
import { average, toStats, useTickers, vouch } from "@/lib/coins";
import { short } from "@/lib/format";
import { Stars } from "./stars";
import { Section } from "./ui";

/** Coins with the most holder reviews. */
export function Rated() {
  const count = useReadContract({ ...vouch, functionName: "coinCount", query: { enabled: IS_LIVE, refetchInterval: 20_000 } }).data as bigint | undefined;
  const n = Number(count ?? 0n);
  const start = Math.max(0, n - SITE.coinsSize);
  const page = useReadContract({ ...vouch, functionName: "coins", args: [BigInt(start), BigInt(SITE.coinsSize)], query: { enabled: IS_LIVE && n > 0, refetchInterval: 20_000 } }).data as
    | readonly [readonly Address[], readonly unknown[]]
    | undefined;
  const rows = (page?.[0] ?? []).map((c, i) => ({ coin: c, s: toStats(page?.[1][i]) })).sort((a, b) => b.s.reviews - a.s.reviews || average(b.s) - average(a.s)).slice(0, 12);
  const ticker = useTickers(rows.map((r) => r.coin));
  return (
    <Section id="rated" index="02" title="Most reviewed coins" right={count != null ? <span className="num text-[11.5px] text-muted">{String(count)} coins reviewed</span> : undefined}>
      {!IS_LIVE ? (
        <p className="text-sm text-muted">Rated coins show here once Vouch is live.</p>
      ) : !rows.length ? (
        <p className="text-sm text-muted">No coins reviewed yet. Look one up above.</p>
      ) : (
        <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
          {rows.map(({ coin, s }) => (
            <Link key={coin} href={`/coin/${coin}`} className="panel flex items-center justify-between gap-3 p-3.5 hover:border-line-2 hover:bg-panel-2">
              <span className="min-w-0">
                <span className="block truncate text-[15px] font-semibold text-text">{ticker(coin) ?? short(coin)}</span>
                <span className="num text-[11.5px] text-muted">
                  {s.reviews} review{s.reviews === 1 ? "" : "s"}
                </span>
              </span>
              <span className="text-right">
                <span className="num block text-[20px] font-semibold text-gold">{average(s).toFixed(1)}</span>
                <Stars value={average(s)} size={11} />
              </span>
            </Link>
          ))}
        </div>
      )}
    </Section>
  );
}

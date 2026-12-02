"use client";

import Link from "next/link";
import { useState } from "react";
import type { Address } from "viem";
import { useAccount, usePublicClient, useWriteContract } from "wagmi";
import { ELYSIUM, SITE } from "@/config/site";
import { ago, share, useNames, vouch, type Review } from "@/lib/coins";
import { explorerTx } from "@/lib/chain";
import { short } from "@/lib/format";
import { confirmed, explain, useNow, useReadyWallet } from "@/lib/hooks";
import { Stars } from "./stars";

/** Reviews with their stars, the reviewer's holding, and the creator's reply. All text is shown as plain text. */
export function ReviewList({
  reviews,
  creator,
  showCoin,
  coinLabel,
  onDone,
}: {
  reviews: Review[];
  creator?: Address;
  showCoin?: boolean;
  coinLabel?: (c: Address) => string | undefined;
  onDone?: () => unknown;
}) {
  const now = useNow();
  const { address } = useAccount();
  const name = useNames(reviews.map((r) => r.author));
  const isCreator = !!address && !!creator && address.toLowerCase() === creator.toLowerCase();
  if (!reviews.length) return null;
  return (
    <div className="divide-y divide-line border border-line">
      {reviews.map((r) => (
        <div key={String(r.id)} className="px-3.5 py-3">
          <div className="num flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-[12px]">
            <span className="flex flex-wrap items-center gap-2">
              <Stars value={r.stars} size={13} />
              <span className="text-soft">{name(r.author) ?? short(r.author)}</span>
              <span className="chip !h-5 border-sea/40 text-sea" title="Their share of the supply when they wrote this review">
                held {share(r.heldBps)}
              </span>
              {showCoin && (
                <Link href={`/coin/${r.coin}`} className="text-gold hover:underline">
                  {coinLabel?.(r.coin) ?? short(r.coin)}
                </Link>
              )}
            </span>
            <span className="text-muted">
              {ago(r.updatedAt, now)}
              {r.updatedAt !== r.createdAt && " · edited"}
            </span>
          </div>
          {r.text && <p className="mt-1.5 whitespace-pre-wrap break-words text-[14px] leading-relaxed text-text">{r.text}</p>}
          {r.reply ? (
            <div className="mt-2 border-l-2 border-gold/50 pl-3">
              <span className="label !text-[10px] !text-gold">Reply from the coin&apos;s creator · {ago(r.repliedAt, now)}</span>
              <p className="mt-0.5 whitespace-pre-wrap break-words text-[13.5px] leading-relaxed text-soft">{r.reply}</p>
            </div>
          ) : (
            isCreator && <ReplyBox review={r} onDone={onDone} />
          )}
        </div>
      ))}
    </div>
  );
}

function ReplyBox({ review, onDone }: { review: Review; onDone?: () => unknown }) {
  const pc = usePublicClient({ chainId: ELYSIUM.id });
  const { ensure } = useReadyWallet();
  const { writeContractAsync } = useWriteContract();
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tx?: string } | null>(null);
  const send = async () => {
    setMsg(null);
    try {
      setBusy("Preparing…");
      await ensure();
      setBusy("Confirm in your wallet…");
      const hash = await writeContractAsync({ ...vouch, functionName: "reply", args: [review.id, text.trim()] });
      setBusy("Posting…");
      await confirmed(pc!, hash);
      setMsg({ text: "Reply posted.", tx: hash });
      await onDone?.();
    } catch (e) {
      setMsg({ text: explain(e) });
    } finally {
      setBusy(null);
    }
  };
  if (!open)
    return (
      <button onClick={() => setOpen(true)} className="num mt-2 text-[11.5px] text-gold hover:underline">
        Reply as the creator →
      </button>
    );
  return (
    <div className="mt-2 space-y-2">
      <textarea value={text} onChange={(e) => setText(e.target.value)} rows={2} maxLength={SITE.limits.text} placeholder="Your public reply (one per review)" className="w-full resize-y border border-line bg-panel-2 p-2.5 text-[13px] outline-none focus:border-gold/60" />
      <div className="flex items-center gap-2">
        <button onClick={() => void send()} disabled={!!busy || !text.trim()} className="btn btn-gold h-8 px-3 text-[11px]">
          {busy ?? "Post reply"}
        </button>
        {msg && (
          <span className="num text-[12px] text-soft">
            {msg.text}{" "}
            {msg.tx && (
              <a href={explorerTx(msg.tx)} target="_blank" rel="noreferrer" className="text-sea hover:underline">
                tx ↗
              </a>
            )}
          </span>
        )}
      </div>
    </div>
  );
}

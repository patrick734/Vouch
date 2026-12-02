"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import type { Address } from "viem";
import { useAccount, usePublicClient, useReadContract, useWriteContract } from "wagmi";
import { ELYSIUM, IS_LIVE, SITE } from "@/config/site";
import { erc20Abi } from "@/lib/abis";
import { share, vouch, type Review } from "@/lib/coins";
import { explorerTx } from "@/lib/chain";
import { amount as fmt } from "@/lib/format";
import { confirmed, explain, useReadyWallet } from "@/lib/hooks";
import { Stars } from "./stars";

const bytes = (s: string) => new TextEncoder().encode(s).length;

/** Rate a coin (holders only). Writing again replaces your review. */
export function ReviewForm({ coin, creator, symbol, mine, onDone }: { coin: Address; creator?: Address; symbol?: string; mine?: Review; onDone?: () => unknown }) {
  const qc = useQueryClient();
  const pc = usePublicClient({ chainId: ELYSIUM.id });
  const { address } = useAccount();
  const { ensure } = useReadyWallet();
  const { writeContractAsync } = useWriteContract();
  const fee = useReadContract({ ...vouch, functionName: "fee", query: { enabled: IS_LIVE } }).data as bigint | undefined;
  const held = useReadContract({ address: coin, abi: erc20Abi, functionName: "balanceOf", args: [address!], chainId: ELYSIUM.id, query: { enabled: !!address, refetchInterval: 15_000 } }).data as
    | bigint
    | undefined;
  const supply = useReadContract({ address: coin, abi: erc20Abi, functionName: "totalSupply", chainId: ELYSIUM.id, query: { staleTime: 60_000 } }).data as bigint | undefined;
  const [stars, setStars] = useState(mine?.stars ?? 0);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ text: string; tx?: string } | null>(null);
  const isCreator = !!address && !!creator && address.toLowerCase() === creator.toLowerCase();
  const bps = held != null && supply ? Number((held * 10_000n) / supply) : 0;
  const sym = symbol ? `$${symbol}` : "this coin";

  const send = async () => {
    if (fee == null) return;
    setMsg(null);
    try {
      setBusy("Preparing…");
      await ensure();
      setBusy("Confirm in your wallet…");
      const hash = await writeContractAsync({ ...vouch, functionName: "review", args: [coin, stars, text.trim()], value: fee });
      setBusy("Posting…");
      await confirmed(pc!, hash);
      setMsg({ text: mine ? "Your review is updated." : "Your review is posted.", tx: hash });
      setText("");
      await Promise.all([qc.invalidateQueries(), onDone?.()]);
    } catch (e) {
      setMsg({ text: explain(e) });
    } finally {
      setBusy(null);
    }
  };

  if (!IS_LIVE) return <p className="text-[13px] text-muted">Reviews open once Vouch is live.</p>;
  if (!address) return <p className="text-[13px] text-muted">Connect a wallet that holds {sym} to review it.</p>;
  if (isCreator) return <p className="text-[13px] text-muted">You launched {sym}, so you can&apos;t review it, but you can reply to each review below.</p>;
  if (held === 0n) return <p className="text-[13px] text-muted">Only holders can review. This wallet holds no {sym}.</p>;

  return (
    <div className="space-y-3">
      <p className="num text-[12px] text-muted">
        You hold {held != null ? fmt(held) : "…"} {symbol ?? ""} ({share(bps)} of the supply). That share is shown with your review.
      </p>
      <div className="flex items-center gap-2">
        <Stars value={stars} size={24} onPick={setStars} />
        <span className="num text-[12px] text-muted">{stars ? `${stars} of 5` : "pick a rating"}</span>
      </div>
      <div>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          rows={3}
          placeholder={mine ? "Your new review (replaces the old one and its reply)" : "What's good, what's not? (optional, public)"}
          className="w-full resize-y border border-line bg-panel-2 p-3 text-[13px] leading-relaxed outline-none focus:border-gold/60"
        />
        <div className="num flex justify-between gap-3 text-[11px] text-dim">
          <span>{fee != null ? `${fmt(fee)} HYPE per review, to keep out spam` : " "}</span>
          <span className={bytes(text) > SITE.limits.text ? "text-amber" : ""}>
            {bytes(text)}/{SITE.limits.text}
          </span>
        </div>
      </div>
      <button onClick={() => void send()} disabled={!!busy || !stars || bytes(text) > SITE.limits.text || fee == null} className="btn btn-gold h-11 w-full">
        {busy ?? (mine ? "Update my review" : "Post review")}
      </button>
      {msg && (
        <p className="num text-[12.5px] text-soft">
          {msg.text}{" "}
          {msg.tx && (
            <a href={explorerTx(msg.tx)} target="_blank" rel="noreferrer" className="text-sea hover:underline">
              tx ↗
            </a>
          )}
        </p>
      )}
    </div>
  );
}

import type { Metadata } from "next";
import { Bullets, DocLayout, type DocSection } from "@/components/doc-layout";
import { ELYSIUM, SITE } from "@/config/site";
import { explorerAddress } from "@/lib/chain";

export const metadata: Metadata = { title: `Docs · ${SITE.brand.name}` };

function A({ address }: { address?: string }) {
  if (!address) return <span className="num text-[12px] text-dim">at launch</span>;
  return (
    <a href={explorerAddress(address)} target="_blank" rel="noreferrer" className="num break-all text-[12px] text-sea hover:underline">
      {address} ↗
    </a>
  );
}

export default function Docs() {
  const t = SITE.brand.ticker;
  const sections: DocSection[] = [
    {
      id: "what",
      title: "What Vouch does",
      body: (
        <p>
          Vouch gives every coin launched on Montra a review page on Elysium (chain {ELYSIUM.id}). Wallets that hold a coin can rate it 1 to 5 stars with a short review; the coin&apos;s
          creator can reply. Ratings are computed on-chain from the reviews.
        </p>
      ),
    },
    {
      id: "write",
      title: "Writing a review",
      body: (
        <Bullets
          items={[
            <>Open a coin&apos;s page, pick 1 to 5 stars and write up to 280 bytes. You must hold some of the coin; the review shows your share of the supply at the time.</>,
            <>One review per wallet per coin. Writing again replaces it and clears the creator&apos;s reply to the old version; edits are marked.</>,
            <>Each review costs a small flat fee in HYPE, to keep out spam.</>,
          ]}
        />
      ),
    },
    {
      id: "read",
      title: "Reading reviews",
      body: (
        <Bullets
          items={[
            <>Each coin shows its average, a breakdown by stars, and its reviews newest first, each with the reviewer&apos;s holding when they wrote it.</>,
            <>Weigh reviews yourself: a large holder may be biased one way, a tiny one may not care much. Ratings are opinions, not advice.</>,
          ]}
        />
      ),
    },
    {
      id: "creators",
      title: "For coin creators",
      body: <p>Every Montra coin records the wallet that launched it. That wallet can&apos;t review its own coin, but can post one free public reply to each review, shown under it.</p>,
    },
    {
      id: "token",
      title: `Fees and $${t}`,
      body: <p>The review fee (0.002 HYPE at launch, capped at 0.1) goes to the fee vault, which sends it only to the treasury. Replies are free. ${t} is Vouch&apos;s token on Montra.</p>,
    },
    {
      id: "contracts",
      title: "Contracts & addresses",
      body: (
        <div className="space-y-2">
          {[
            ["Vouch", SITE.addresses.vouch],
            ["Fee vault", SITE.addresses.feeVault],
            [`$${t} token`, SITE.addresses.token],
          ].map(([k, v]) => (
            <div key={k} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-2">
              <span className="text-text">{k}</span>
              <A address={v || undefined} />
            </div>
          ))}
        </div>
      ),
    },
    {
      id: "devs",
      title: "For developers",
      body: (
        <p>
          Read a coin&apos;s rating with <span className="num">statsOf(coin)</span> (reviews, sum of stars, count per star) and its reviews with <span className="num">reviewsOf(coin)</span>{" "}
          and <span className="num">getReviews(ids)</span>; reviewed coins with <span className="num">coins(start, limit)</span>. Events: <span className="num">Reviewed</span>,{" "}
          <span className="num">Replied</span>. Show a coin&apos;s rating in your own app by reading <span className="num">statsOf</span>.
        </p>
      ),
    },
  ];
  return (
    <DocLayout
      label="Docs"
      title={`How ${SITE.brand.name} works`}
      summary={<p>Holders rate any Montra coin 1 to 5 stars; each review shows what its author held, and the creator can reply.</p>}
      sections={sections}
    />
  );
}

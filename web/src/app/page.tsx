import { Contracts } from "@/components/contracts";
import { Feed } from "@/components/feed";
import { Footer } from "@/components/footer";
import { Header } from "@/components/header";
import { Lookup } from "@/components/lookup";
import { Mine } from "@/components/mine";
import { Rated } from "@/components/rated";

export default function Home() {
  return (
    <div id="top">
      <Header />
      <main className="mx-auto max-w-[1240px] space-y-4 px-4 pb-16 sm:px-6">
        <div className="py-8 sm:py-12">
          <span className="label !text-sea">Holder reviews on Elysium mainnet</span>
          <h1 className="mt-3 max-w-[900px] text-[32px] font-semibold leading-[1.08] tracking-tight sm:text-[48px]">
            Reviews for every coin. <span className="text-gold">Only from holders.</span>
          </h1>
          <p className="mt-4 max-w-[700px] text-[15px] leading-relaxed text-soft">
            Any coin launched on Montra can be rated 1 to 5 stars by wallets that hold it. Each review shows how much of the supply its author held, and the coin&apos;s creator can
            reply in public. Everything is on-chain.
          </p>
        </div>
        <Lookup />
        <Rated />
        <Feed />
        <Mine />
        <Contracts />
      </main>
      <Footer />
    </div>
  );
}

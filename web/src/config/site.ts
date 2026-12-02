/**
 * Every setting for the Vouch site lives here. Until the contract's address is set, the site shows its pre-launch state.
 */

export const SITE = {
  brand: {
    name: "Vouch",
    ticker: "VOUCH",
    tagline: "Holder reviews for every coin on Elysium. Only wallets that hold a coin can rate it, and each review shows how much they held.",
  },

  /** On-chain addresses on Elysium mainnet (chain 99901). Empty = not deployed yet. */
  addresses: {
    vouch: "0x371f90c68062de93Cc75aaa0191ff8222Dc02d0F" as `0x${string}` | "",
    feeVault: "0x7f2B14f0ab880AFb14fC3e2eA872Ce17aBF83d0A" as `0x${string}` | "",
    /** The $VOUCH token, once launched on Montra. */
    token: "0x95ba88440b0296926d494d270f45cbe2957bdcd2" as `0x${string}` | "",
  },

  /** ElyNames on Elysium, for showing names next to wallets. */
  elyNames: {
    resolver: "0xa4E247B5ACE7c8dCD0215018B296e6FBE2AD0B25" as `0x${string}`,
    reverse: "0xCa82F7456C08E7412F5F861D1eBA488428D9f283" as `0x${string}`,
  },

  /** How ipfs:// links (coin metadata and images) are fetched. */
  ipfsGateway: "https://ipfs.io/ipfs/",
  /** How many of the latest reviews the feed reads, and how many per coin page. */
  feedSize: 30,
  pageSize: 80,
  /** How many reviewed coins the "most reviewed" list reads. */
  coinsSize: 200,
  /** Limits the contract enforces (kept here for the form's counter). */
  limits: { text: 280 },

  links: {
    /** The site's own address: share cards and links on X point here. NEXT_PUBLIC_SITE_URL overrides it. */
    site: process.env.NEXT_PUBLIC_SITE_URL || "https://vouch.example",
    montraTrade: "https://montramarkets.xyz",
    x: "",
    telegram: "",
  },
} as const;

/** Elysium mainnet (Kinetiq's Hyperliquid L2). */
export const ELYSIUM = {
  id: 99901,
  name: "Elysium",
  rpc: process.env.NEXT_PUBLIC_ELYSIUM_RPC_URL || "https://rpc.elysium.kinetiq.xyz",
  explorer: "https://elysium.kinetiq.xyz/explorer",
  multicall3: "0xcA11bde05977b3631167028862bE2a173976CA11" as `0x${string}`,
} as const;

/** Live once the contract is set. */
export const IS_LIVE = Boolean(SITE.addresses.vouch);

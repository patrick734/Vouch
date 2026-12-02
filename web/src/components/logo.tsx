import { SITE } from "@/config/site";

/** The Vouch mark: a yellow star inside a blue speech bubble. Drawn on a 64 grid. */
export const BUBBLE = "M14 10h36a6 6 0 0 1 6 6v24a6 6 0 0 1-6 6H30l-10 9v-9h-6a6 6 0 0 1-6-6V16a6 6 0 0 1 6-6z";
export const STAR = "M32 15.5l4.4 8.9 9.8 1.4-7.1 6.9 1.7 9.8-8.8-4.6-8.8 4.6 1.7-9.8-7.1-6.9 9.8-1.4z";

export function LogoMark({ size = 32, glow = false }: { size?: number; glow?: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true" style={glow ? { filter: "drop-shadow(0 0 10px rgba(255,200,87,0.45))" } : undefined}>
      <path d={BUBBLE} fill="none" stroke="#5CC8FF" strokeWidth="4" strokeLinejoin="round" />
      <path d={STAR} fill="#FFC857" />
    </svg>
  );
}

/** The brand name as a logo, with a yellow first letter. */
export function Wordmark({ className = "" }: { className?: string }) {
  const name = SITE.brand.name;
  return (
    <span className={`font-semibold tracking-tight ${className}`}>
      <span className="text-gold">{name.slice(0, 1)}</span>
      {name.slice(1)}
    </span>
  );
}

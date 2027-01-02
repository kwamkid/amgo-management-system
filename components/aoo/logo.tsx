import type { ReactNode } from "react";

/**
 * Every logo in the app — brand, company, bank, platform, customer chain (owner 2 Jan 2570: one central logo,
 * change it once). Look lives in globals.css `.aoo-logo*`; sizes are `--logo-*` tokens, corner = `--logo-radius`
 * (set it to 50% there to make every logo round). Wrappers: BrandLogo · BankLogo · CompanyLogo · PlatformLogo.
 *   mark = square logo (brand, bank, company) · wide = long wordmark (Central, B2S) at a fixed height
 *   bare = no frame/background (logo-only tabs)
 * No `src` → `fallback` (icon / initials) in the same box, or nothing.
 */
export type LogoSize = "xs" | "sm" | "md" | "lg" | "xl" | "2xl";

export function Logo({
  src,
  alt = "",
  size = "sm",
  shape = "mark",
  bare = false,
  title,
  fallback,
}: {
  src?: string | null;
  alt?: string;
  size?: LogoSize;
  shape?: "mark" | "wide";
  bare?: boolean;
  title?: string;
  fallback?: ReactNode;
}) {
  const cls = `aoo-logo aoo-logo--${size}${shape === "wide" ? " aoo-logo--wide" : ""}${bare ? " aoo-logo--bare" : ""}`;
  if (!src) return fallback ? <span className={`${cls} aoo-logo--empty`} title={title}>{fallback}</span> : null;
  // eslint-disable-next-line @next/next/no-img-element -- small files in public / storage, no next/image
  return <img src={src} alt={alt} title={title} className={cls} draggable={false} />;
}

import React, { type CSSProperties } from "react";

/**
 * Small loading indicator — the same four jelly friends as the page loader (owner 2 Jan 2570:
 * replaces the spinning logo, in buttons too). Look lives in globals.css `.aoo-jelly*` / `.aoo-spinner*`.
 * Pass `label` for a caption underneath; leave it out for inline use (buttons, rows).
 */

export type SpinnerSize = "xs" | "sm" | "md" | "lg" | "xl";
export type SpinnerTone = "brand" | "on-brand";
export type JellySize = "tiny" | "xs" | "sm" | "md" | "lg";

/** The four hopping jelly friends. `onBrand` = on a red/brand surface (the red friend turns white). */
export function LoaderFriends({ size = "md", onBrand = false }: { size?: JellySize; onBrand?: boolean }) {
  return (
    <span aria-hidden className={`aoo-jelly aoo-jelly--${size}${onBrand ? " aoo-jelly--on-brand" : ""}`}>
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
      <span className="aoo-jelly__one" />
    </span>
  );
}

const JELLY: Record<SpinnerSize, JellySize> = { xs: "tiny", sm: "xs", md: "sm", lg: "md", xl: "lg" };

export interface SpinnerProps {
  size?: SpinnerSize;
  /** "brand" on neutral surfaces (default) · "on-brand" inside red buttons/toasts. */
  tone?: SpinnerTone;
  /** Caption rendered beneath. Omit for inline use. */
  label?: string;
  /** Override caption colour. Defaults to --fg-3. */
  labelColor?: string;
  className?: string;
  style?: CSSProperties;
}

export function Spinner({ size = "md", tone = "brand", label, labelColor, className, style }: SpinnerProps) {
  return (
    <span
      className={["aoo-spinner", label ? "aoo-spinner--labelled" : "", className].filter(Boolean).join(" ")}
      style={style}
      role="status"
      aria-live="polite"
    >
      <LoaderFriends size={JELLY[size]} onBrand={tone === "on-brand"} />
      {label && (
        <span className="aoo-spinner__label" style={labelColor ? { color: labelColor } : undefined}>
          {label}
        </span>
      )}
      <span className="sr-only">{label ?? "Loading…"}</span>
    </span>
  );
}

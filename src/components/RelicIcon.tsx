"use client";
import { useState } from "react";
import quality from "@/lib/relic-quality.json";

const QUALITY = quality as Record<string, string>;

export function RelicIcon({ id, size = 24 }: { id: number; size?: number }) {
  const [failed, setFailed] = useState(false);
  if (failed) return null;
  const q = QUALITY[String(id)];
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className={q ? `relic-icon relic-q-${q}` : "relic-icon"}
      style={{ width: size, height: size }}
      src={`/relics/${id}.webp`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

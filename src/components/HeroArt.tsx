"use client";
import { useState } from "react";

export function HeroArt({ id, className }: { id: number; className?: string }) {
  const [failed, setFailed] = useState<number | null>(null);
  if (failed === id) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      key={id}
      className={className}
      src={`/cards/${id}.webp`}
      alt=""
      onError={() => setFailed(id)}
    />
  );
}

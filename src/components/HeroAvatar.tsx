"use client";
import { useState } from "react";

export function HeroAvatar({
  id,
  name,
  size = 40,
}: {
  id: number;
  name: string;
  size?: number;
}) {
  const [failed, setFailed] = useState(false);
  const style = { width: size, height: size };
  if (failed) {
    return (
      <span className="avatar avatar-empty" style={style} aria-hidden>
        {name.slice(0, 1)}
      </span>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      className="avatar"
      style={style}
      src={`/heroes/${id}.webp`}
      alt=""
      loading="lazy"
      onError={() => setFailed(true)}
    />
  );
}

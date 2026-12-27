'use client';
import { useState } from 'react';

/** 角色立绘，没有图时不占位 */
export function HeroArt({ id, className }: { id: number; className?: string }) {
  // 记录失败的 id，换角色后自动重试
  const [failed, setFailed] = useState<number | null>(null);
  if (failed === id) return null;
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img key={id} className={className} src={`/cards/${id}.webp`} alt="" onError={() => setFailed(id)} />
  );
}

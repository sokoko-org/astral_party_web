'use client';
import { useRouter } from 'next/navigation';
import { useState, useTransition, type FormEvent } from 'react';

export function SearchBox({ initial = '', autoFocus = false }: { initial?: string; autoFocus?: boolean }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState('');
  const [pending, startTransition] = useTransition();

  function submit(event: FormEvent) {
    event.preventDefault();
    const uid = value.trim();
    if (!/^\d{1,19}$/.test(uid) || /^0+$/.test(uid)) {
      setError('请输入数字 UID');
      return;
    }
    setError('');
    startTransition(() => router.push(`/player/${uid}`));
  }

  return (
    <form className="search" onSubmit={submit} role="search">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="numeric"
        placeholder="输入玩家 UID"
        aria-label="玩家 UID"
        aria-invalid={!!error}
        autoFocus={autoFocus}
      />
      <button type="submit" disabled={pending}>{pending ? '查询中…' : '查询'}</button>
      {error && <p className="search-error" role="alert">{error}</p>}
    </form>
  );
}

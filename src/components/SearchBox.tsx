"use client";
import { useRouter } from "next/navigation";
import { useState, type SubmitEventHandler } from "react";

export function SearchBox({ initial = "" }: { initial?: string }) {
  const router = useRouter();
  const [value, setValue] = useState(initial);
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const submit: SubmitEventHandler<HTMLFormElement> = (event) => {
    event.preventDefault();
    const uid = value.trim();
    if (!/^\d{1,19}$/.test(uid) || /^0+$/.test(uid)) {
      setError("请输入数字 UID");
      return;
    }
    setError("");
    setPending(true);
    router.push(`/player/${uid}`);
  };

  return (
    <form className="search" onSubmit={submit} role="search">
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        inputMode="numeric"
        placeholder="输入玩家 UID"
        aria-label="玩家 UID"
        aria-invalid={!!error}
      />
      <button type="submit" disabled={pending}>
        {pending ? "查询中…" : "查询"}
      </button>
      {error && (
        <p className="search-error" role="alert">
          {error}
        </p>
      )}
    </form>
  );
}

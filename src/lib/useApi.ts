"use client";
import { useEffect, useState } from "react";

export type ApiState<T> =
  | { status: "loading" }
  | { status: "ok"; data: T }
  | { status: "error"; code: number; message: string; retryAfter?: number };

export function useApi<T>(url: string | null): ApiState<T> {
  const [state, setState] = useState<ApiState<T>>({ status: "loading" });
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    setState({ status: "loading" });
    fetch(url, { signal: controller.signal })
      .then(async (res) => {
        const body = await res.json().catch(() => ({}));
        if (res.ok) return setState({ status: "ok", data: body as T });
        const retry = Number(res.headers.get("retry-after")) || undefined;
        setState({
          status: "error",
          code: res.status,
          message: body.detail ?? `请求失败（${res.status}）`,
          retryAfter: retry,
        });
      })
      .catch((error) => {
        if (error.name !== "AbortError")
          setState({
            status: "error",
            code: 0,
            message: "网络错误，请检查网络后重试",
          });
      });
    return () => controller.abort();
  }, [url]);
  return state;
}

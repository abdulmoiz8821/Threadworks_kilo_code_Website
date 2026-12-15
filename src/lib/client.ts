"use client";

// Client-side data helpers: typed fetch with consistent error handling and a
// useApi hook that gives every data-driven page loading / error / empty states.

import { useCallback, useEffect, useRef, useState } from "react";

export class ApiClientError extends Error {
  status: number;
  fields?: Record<string, string>;

  constructor(status: number, message: string, fields?: Record<string, string>) {
    super(message);
    this.status = status;
    this.fields = fields;
  }
}

export async function fetchJson<T>(
  url: string,
  options?: RequestInit & { json?: unknown }
): Promise<T> {
  let init: RequestInit = { ...options };
  if (options?.json !== undefined) {
    init = {
      ...init,
      method: options.method ?? "POST",
      headers: { "Content-Type": "application/json", ...(options.headers ?? {}) },
      body: JSON.stringify(options.json),
    };
    delete (init as Record<string, unknown>).json;
  }
  const res = await fetch(url, init);
  let payload: { data?: T; error?: string; fields?: Record<string, string> } = {};
  try {
    payload = await res.json();
  } catch {
    // non-JSON response
  }
  if (!res.ok) {
    throw new ApiClientError(res.status, payload.error || `Request failed (${res.status})`, payload.fields);
  }
  return payload.data as T;
}

interface ApiState<T> {
  data: T | null;
  error: string | null;
  loading: boolean;
}

export function useApi<T>(url: string | null) {
  const [state, setState] = useState<ApiState<T>>({ data: null, error: null, loading: true });
  const [tick, setTick] = useState(0);
  const urlRef = useRef(url);
  urlRef.current = url;

  useEffect(() => {
    if (!url) {
      setState({ data: null, error: null, loading: false });
      return;
    }
    let alive = true;
    setState((s) => ({ ...s, loading: true, error: null }));
    fetchJson<T>(url)
      .then((data) => alive && setState({ data, error: null, loading: false }))
      .catch((e: unknown) => {
        if (!alive) return;
        const message = e instanceof Error ? e.message : "Request failed";
        setState({ data: null, error: message, loading: false });
      });
    return () => {
      alive = false;
    };
  }, [url, tick]);

  const reload = useCallback(() => setTick((t) => t + 1), []);
  const setData = useCallback((data: T) => setState((s) => ({ ...s, data })), []);

  return { ...state, reload, setData };
}

/** Simple submit-state wrapper for form actions. */
export function useSubmit() {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fields, setFields] = useState<Record<string, string> | undefined>(undefined);

  const run = useCallback(
    async <T,>(fn: () => Promise<T>): Promise<T | null> => {
      setSubmitting(true);
      setError(null);
      setFields(undefined);
      try {
        const result = await fn();
        return result;
      } catch (e: unknown) {
        if (e instanceof ApiClientError) {
          setError(e.message);
          setFields(e.fields);
        } else {
          setError("Something went wrong. Please try again.");
        }
        return null;
      } finally {
        setSubmitting(false);
      }
    },
    []
  );

  return { submitting, error, fields, setError, run };
}

/** Build a query string from an object, skipping empty values. */
export function qs(params: Record<string, string | number | undefined | null>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      search.set(key, String(value));
    }
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

"use client";

import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import type { Command } from "@/lib/commands";
import type { PlatformView } from "@/lib/domain";
import type { CommandResult } from "@/lib/model";

type PlatformContext = {
  data: PlatformView | null;
  error: string;
  notice: string;
  busy: boolean;
  reload: () => Promise<void>;
  run: (command: Command) => Promise<CommandResult>;
};
const Context = createContext<PlatformContext | null>(null);
export function PlatformProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<PlatformView | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState(false);
  const keys = useRef(new Map<string, string>());
  const reload = useCallback(async () => {
    const response = await fetch("/api/platform", { cache: "no-store" });
    const result = await response.json();
    if (!response.ok)
      throw new Error(
        result.error ?? "Could not load the platform. Retry in a moment.",
      );
    setData(result);
    setError("");
  }, []);
  useEffect(() => {
    reload().catch((e: Error) => setError(e.message));
    const refresh = () => reload().catch((e: Error) => setError(e.message));
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, [reload]);
  const run = async (command: Command) => {
    setNotice("");
    if (data?.demo?.persona) {
      const message =
        "The demo tour is read-only. Exit the tour and sign in with your own account to take part.";
      setError(message);
      throw new Error(message);
    }
    setBusy(true);
    setError("");
    setNotice("");
    const digest = JSON.stringify(command);
    const key = keys.current.get(digest) ?? crypto.randomUUID();
    keys.current.set(digest, key);
    try {
      const response = await fetch("/api/platform", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, command }),
      });
      const result = await response.json();
      if (!response.ok) {
        if (response.status < 500) keys.current.delete(digest);
        throw new Error(result.error ?? "The change was not saved. Retry.");
      }
      keys.current.delete(digest);
      setNotice(result.message);
      try {
        await reload();
      } catch {
        setError(
          "Your change was saved, but the refreshed view could not load. Refresh before making another change.",
        );
      }
      return result as CommandResult;
    } catch (e) {
      const message =
        e instanceof Error
          ? e.message
          : "The request failed. Retry with the same form.";
      setError(message);
      throw new Error(message);
    } finally {
      setBusy(false);
    }
  };
  return (
    <Context.Provider value={{ data, error, notice, busy, reload, run }}>
      {children}
    </Context.Provider>
  );
}
export function usePlatform() {
  const value = useContext(Context);
  if (!value) throw new Error("PlatformProvider is required");
  return value;
}

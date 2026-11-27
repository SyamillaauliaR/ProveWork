import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from "react";
import type { Attestation, AuditEvent, Role, Submission, Task } from "./types";
import { seed } from "./seed";

export interface Wallet { address: string; role: Role; provider: "phantom" | "demo"; alias?: string }
interface State { tasks: Task[]; submissions: Submission[]; attestations: Attestation[]; audit: AuditEvent[] }

interface Store extends State {
  ready: boolean;
  wallet: Wallet | null;
  connect: (w: Wallet) => void;
  disconnect: () => void;
  updateProfile: (alias: string, address: string) => void;
  update: (fn: (s: State) => State, log?: { action: string; target: string; detail: string }) => void;
  reset: () => void;
}

const Ctx = createContext<Store | null>(null);
const KEY = "provework:v1";
const WKEY = "provework:wallet";

export const uid = (p: string) => `${p}-${Math.random().toString(36).slice(2, 8)}`;
export const short = (a: string) => (a.length > 12 ? `${a.slice(0, 4)}…${a.slice(-4)}` : a);

const B58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
export const randomB58 = (n: number) => Array.from({ length: n }, () => B58[Math.floor(Math.random() * B58.length)]).join("");

export function StoreProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<State>(seed);
  const [wallet, setWallet] = useState<Wallet | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    try {
      const s = localStorage.getItem(KEY); if (s) setState(JSON.parse(s));
      const w = localStorage.getItem(WKEY); if (w) setWallet(JSON.parse(w));
    } catch { /* ignore corrupt storage */ }
    setReady(true);
  }, []);
  useEffect(() => { if (ready) localStorage.setItem(KEY, JSON.stringify(state)); }, [state, ready]);

  const update: Store["update"] = useCallback((fn, log) => {
    setState((s) => {
      const next = fn(s);
      if (!log) return next;
      const ev: AuditEvent = { id: uid("ev"), at: new Date().toISOString(), actor: wallet?.address ?? "anon", ...log };
      return { ...next, audit: [ev, ...next.audit] };
    });
  }, [wallet]);

  const connect = useCallback((w: Wallet) => {
    setWallet(w); localStorage.setItem(WKEY, JSON.stringify(w));
    setState((s) => ({ ...s, audit: [{ id: uid("ev"), at: new Date().toISOString(), actor: w.address, action: "wallet.connect", target: w.role, detail: `Terhubung via ${w.provider} (devnet)` }, ...s.audit] }));
  }, []);
  const disconnect = useCallback(() => { setWallet(null); localStorage.removeItem(WKEY); }, []);
  const updateProfile = useCallback((alias: string, address: string) => {
    setWallet((w) => {
      if (!w) return w;
      const next = { ...w, alias, address };
      localStorage.setItem(WKEY, JSON.stringify(next));
      setState((s) => ({ ...s, audit: [{ id: uid("ev"), at: new Date().toISOString(), actor: address, action: "profile.update", target: w.role, detail: address !== w.address ? "Alias & alamat wallet diperbarui" : "Alias diperbarui" }, ...s.audit] }));
      return next;
    });
  }, []);
  const reset = useCallback(() => setState(seed), []);

  const value = useMemo(() => ({ ...state, ready, wallet, connect, disconnect, updateProfile, update, reset }), [state, ready, wallet, connect, disconnect, updateProfile, update, reset]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useStore outside provider");
  return c;
}

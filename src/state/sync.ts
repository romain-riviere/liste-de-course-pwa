import { PK } from "./storage";
import type { Recipe } from "./types";

export const getPasscode = () => localStorage.getItem(PK) || "";
export const setPasscode = (v: string) => localStorage.setItem(PK, v);
export const clearPasscode = () => localStorage.removeItem(PK);

const api = (method: "GET" | "PUT", body?: unknown) =>
  fetch("/api/recipes", {
    method,
    headers: { "x-passcode": getPasscode(), "content-type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });

export type SyncResult = "off" | "unauthorized" | "error" | "ok";

export async function pushRecipes(recipes: Recipe[], updatedAt: number): Promise<SyncResult> {
  if (!getPasscode()) return "off";
  try {
    const r = await api("PUT", { recipes, updatedAt });
    if (r.status === 401) { clearPasscode(); return "unauthorized"; }
    return r.ok ? "ok" : "error";
  } catch {
    return "error";
  }
}

export async function pullRecipes(): Promise<
  { result: "off" | "unauthorized" | "error" } | { result: "ok"; recipes: Recipe[]; updatedAt: number }
> {
  if (!getPasscode()) return { result: "off" };
  try {
    const r = await api("GET");
    if (r.status === 401) { clearPasscode(); return { result: "unauthorized" }; }
    if (!r.ok) return { result: "error" };
    const d = await r.json();
    return { result: "ok", recipes: d.recipes, updatedAt: d.updatedAt || 0 };
  } catch {
    return { result: "error" };
  }
}

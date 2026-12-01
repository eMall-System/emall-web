// Session storage for the two roles this app serves.
//
// Phase-1 decision (matches the Admin and Retail apps): the access + refresh tokens live in
// localStorage and are sent as a Bearer header. Moving to httpOnly cookies needs a server-side
// proxy and is planned as a cross-app change. Until then: never log tokens, and don't load
// third-party scripts that could read them.

import type { Role } from "./types";

const KEY = "emall.session";

export interface BranchProfile {
  shopId: number;
  shopName: string;
  username: string;
  email: string;
}

export interface PackagerProfile {
  pacID: number;
  shopId: number;
  username: string;
  fullNames: string;
  email: string;
  phone: string;
}

export type Session =
  | { role: "Branch Shop"; token: string; refreshToken: string; profile: BranchProfile }
  | { role: "Packager"; token: string; refreshToken: string; profile: PackagerProfile };

const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

/** Reads the role claim from a JWT without verifying it (the server verifies on every call). */
export function roleFromToken(token: string): string | null {
  try {
    const part = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const payload = JSON.parse(atob(part.padEnd(part.length + ((4 - (part.length % 4)) % 4), "=")));
    const role = payload[ROLE_CLAIM] ?? payload.role;
    return Array.isArray(role) ? role[0] : (role ?? null);
  } catch {
    return null;
  }
}

export function isAppRole(role: string | null): role is Role {
  return role === "Branch Shop" || role === "Packager";
}

export function readSession(): Session | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return null;
    const s = JSON.parse(raw) as Session;
    // Trust the token's role over the stored one, and drop anything that doesn't line up.
    if (!s?.token || !s.refreshToken || !s.profile || roleFromToken(s.token) !== s.role) return null;
    return s;
  } catch {
    return null;
  }
}

export function writeSession(session: Session | null) {
  try {
    if (session) localStorage.setItem(KEY, JSON.stringify(session));
    else localStorage.removeItem(KEY);
  } catch {
    // Storage unavailable (private mode / blocked): the session then lasts for this page only.
  }
  window.dispatchEvent(new Event(SESSION_EVENT));
}

/** Fired (same tab) whenever the stored session changes; other tabs get the native "storage" event. */
export const SESSION_EVENT = "emall-session";
export const SESSION_STORAGE_KEY = KEY;

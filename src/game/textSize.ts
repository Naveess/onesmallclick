import { useSyncExternalStore } from "react";

// V1, decision 61: the text-size setting. Normal, Large or Larger, saved in this browser like the theme
// (so guests have it too). The inline scripts in index.html, the content pages and the landing set
// <html data-text-size> before the first paint; base.css turns it into --ts, which every text size multiplies.
// It scales text only: the pixel art, THRUST and PING stay as they are, and the browser's zoom still works.

export type TextSize = "normal" | "large" | "larger";

export const TEXT_SIZES: { size: TextSize; label: string }[] = [
  { size: "normal", label: "Normal" },
  { size: "large", label: "Large" },
  { size: "larger", label: "Larger" },
];

const STORAGE_KEY = "osc-text-size"; // keep in step with the inline scripts

function readSaved(): TextSize {
  try {
    const v = localStorage.getItem(STORAGE_KEY);
    return v === "large" || v === "larger" ? v : "normal";
  } catch {
    return "normal";
  }
}

let current: TextSize = readSaved();
const listeners = new Set<() => void>();

function apply(next: TextSize) {
  current = next;
  if (next === "normal") delete document.documentElement.dataset.textSize;
  else document.documentElement.dataset.textSize = next;
  listeners.forEach((fn) => fn());
}

export function setTextSize(next: TextSize) {
  try {
    if (next === "normal") localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, next);
  } catch {
    // storage blocked: it still applies to this page
  }
  apply(next);
}

function onStorage(e: StorageEvent) {
  if (e.key === STORAGE_KEY) apply(readSaved());
}

function subscribe(fn: () => void) {
  listeners.add(fn);
  if (listeners.size === 1) window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(fn);
    if (listeners.size === 0) window.removeEventListener("storage", onStorage);
  };
}

export function useTextSize(): TextSize {
  return useSyncExternalStore(subscribe, () => current);
}

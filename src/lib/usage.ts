/**
 * Freemium usage tracking — persisted in localStorage.
 * Free tier: FREE_LIMIT AI analyses.
 * Premium: unlimited (set via in-app purchase flow).
 */

export const FREE_LIMIT = 5;

const USAGE_KEY   = "formiq_analyses_used";
const PREMIUM_KEY = "formiq_premium";

export function getAnalysesUsed(): number {
  return parseInt(localStorage.getItem(USAGE_KEY) ?? "0", 10);
}

export function incrementAnalysesUsed(): void {
  localStorage.setItem(USAGE_KEY, String(getAnalysesUsed() + 1));
}

export function getRemainingFreeAnalyses(): number {
  return Math.max(0, FREE_LIMIT - getAnalysesUsed());
}

export function hasReachedLimit(): boolean {
  return !isPremium() && getAnalysesUsed() >= FREE_LIMIT;
}

export function isPremium(): boolean {
  return localStorage.getItem(PREMIUM_KEY) === "true";
}

export function setPremium(value: boolean): void {
  localStorage.setItem(PREMIUM_KEY, String(value));
}

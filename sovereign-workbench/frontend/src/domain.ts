import type { ModelAdvice, Role } from "./types";

export const escapeHtml = (value: unknown): string => String(value ?? "")
  .replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")
  .replaceAll('"', "&quot;").replaceAll("'", "&#039;");

export const formatBytes = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 ** 2).toFixed(1)} MB`;
};

export const relativeTime = (iso: string): string => {
  const seconds = Math.max(0, Math.round((Date.now() - new Date(iso).getTime()) / 1000));
  if (seconds < 60) return `${seconds}s ago`;
  if (seconds < 3600) return `${Math.round(seconds / 60)}m ago`;
  return new Date(iso).toLocaleString();
};

export const roleInitials = (role: Role): string =>
  role.title.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

export const shortHash = (hash: string): string =>
  hash ? `${hash.slice(0, 8)}…${hash.slice(-6)}` : "not available";

/**
 * Fit wording comes from the server, which knows the profile, the placement and
 * the lifecycle. The browser must not re-derive it: a second implementation
 * would eventually disagree with the one that actually gates the run.
 */
export const adviceFor = (advice: ModelAdvice[] | undefined, id: string): ModelAdvice | undefined =>
  advice?.find((row) => row.id === id);

const VERDICT_LABEL: Record<ModelAdvice["verdict"], string> = {
  recommended: "Recommended",
  fits_with_swap: "Fits · expect swap",
  will_not_fit: "Outside budget",
  wrong_device: "Wrong device",
  not_approved: "Not approved",
};

export const verdictLabel = (verdict: ModelAdvice["verdict"]): string => VERDICT_LABEL[verdict];

const VERDICT_CLASS: Record<ModelAdvice["verdict"], string> = {
  recommended: "fits",
  fits_with_swap: "swap",
  will_not_fit: "outside",
  wrong_device: "outside",
  not_approved: "missing",
};

export const verdictClass = (verdict: ModelAdvice["verdict"]): string => VERDICT_CLASS[verdict];

/** Human wording for a check status. Never renders a bare enum to the operator. */
const CHECK_LABEL: Record<string, string> = {
  pass: "Verified",
  partial: "Partial",
  warning: "Review",
  fail: "Failed",
  unverified: "Unverified here",
};

export const checkLabel = (status: string): string => CHECK_LABEL[status] ?? status.toUpperCase();

export const titleCase = (value: string): string =>
  value.replace(/[_-]+/g, " ").replace(/\b\w/g, (char) => char.toUpperCase());

export const initials = (name: string): string =>
  name.split(/\s+/).filter(Boolean).map((part) => part[0]).join("").slice(0, 2).toUpperCase();

/**
 * Wording for where the step budget came from.
 *
 * The distinction that matters to an operator is not the number but WHO set it:
 * a budget the role bundle grants, one the operator typed, and one the server
 * silently reduced are three different facts. Rendering them all as "Steps 12"
 * is how a workbench ends up claiming a limit it did not apply.
 */
const STEP_BUDGET_SOURCE: Record<string, string> = {
  role_default: "role bundle default",
  operator: "set by you",
  clamped_to_role_ceiling: "reduced to the role ceiling",
  clamped_to_minimum: "raised to the minimum of 1",
};

export const stepBudgetSourceLabel = (source: string | undefined): string =>
  (source && STEP_BUDGET_SOURCE[source]) || "role bundle default";

/**
 * The step budget the operator asked for, as a number or undefined.
 *
 * Clamped to the role ceiling HERE as well as on the server, because the input
 * must not offer a number the server will refuse. The server re-clamps anyway:
 * this is a usability guard, not the enforcement point.
 */
export const requestedStepBudget = (raw: string, roleCeiling: number): number | undefined => {
  const trimmed = raw.trim();
  if (!trimmed) return undefined;              // empty means "use the role's own"
  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isFinite(parsed)) return undefined;
  if (parsed < 1) return 1;
  return Math.min(parsed, roleCeiling);
};


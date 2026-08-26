/**
 * Only allow same-origin admin redirects after login.
 * Rejects protocol-relative (`//evil.com`) and scheme-smuggling (`://`, `\`).
 */
export function safeAdminPath(next: string | null | undefined): "/admin" {
  if (!next) return "/admin";
  if (next !== "/admin" && !next.startsWith("/admin/")) return "/admin";
  if (next.startsWith("//") || next.includes("\\") || next.includes("://")) {
    return "/admin";
  }
  return next as "/admin";
}

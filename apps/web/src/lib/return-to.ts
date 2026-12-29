export function getSafeReturnTo(): string {
  const candidate = new URLSearchParams(window.location.search).get("returnTo");
  if (!candidate?.startsWith("/") || candidate.startsWith("//")) {
    return "/dashboard";
  }
  const target = new URL(candidate, window.location.origin);
  if (target.origin !== window.location.origin) return "/dashboard";
  if (target.pathname === "/login" || target.pathname === "/register") {
    return "/dashboard";
  }
  return `${target.pathname}${target.search}${target.hash}`;
}

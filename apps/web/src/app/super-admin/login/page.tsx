"use client";

import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { api, getApiErrorMessage, type ApiResponse } from "../../../lib/api";
import type { UserProfile } from "../../../lib/types";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const cache = useQueryClient();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => { void api.get<ApiResponse<UserProfile>>("/auth/super-admin/me").then((response) => { if (response.data.data?.platformRole === "SUPER_ADMIN") { cache.setQueryData(["profile"], response.data.data); router.replace("/super-admin"); } }).catch(() => undefined); }, [cache, router]);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault(); if (loading) return; setLoading(true); setError("");
    const form = new FormData(event.currentTarget);
    try {
      const response = await api.post<ApiResponse<UserProfile>>("/auth/super-admin/login", { email: form.get("email"), password: form.get("password") });
      if (!response.data.data?.id || response.data.data.platformRole !== "SUPER_ADMIN") throw new Error("Super Admin authentication was not confirmed.");
      cache.setQueryData(["profile"], response.data.data); router.replace("/super-admin"); router.refresh();
    } catch (cause) { setError(getApiErrorMessage(cause, "Unable to sign in.")); }
    finally { setLoading(false); }
  }
  return <main className="auth-page"><aside className="auth-aside"><Link className="brand" href="/"><span className="brand-mark">N</span><span>Nexus</span></Link><blockquote>Platform administration<span>Restricted access</span></blockquote></aside><section className="auth-main"><div className="auth-card"><h1>Super Admin sign in</h1><p>Use the platform administrator account configured for Nexus.</p><form className="form" onSubmit={submit}><div className="field"><label htmlFor="email">Email address</label><input className="input" id="email" name="email" type="email" autoComplete="username" required disabled={loading} /></div><div className="field"><label htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" autoComplete="current-password" required disabled={loading} /></div>{error && <p className="form-error" role="alert">{error}</p>}<button className="button button-primary" type="submit" disabled={loading}>{loading ? "Signing in…" : "Sign in securely"}</button></form><div className="auth-footer"><Link href="/login">Return to workspace sign in</Link></div></div></section></main>;
}

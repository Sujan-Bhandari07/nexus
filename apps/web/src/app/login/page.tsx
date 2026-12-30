"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { api, getApiErrorMessage, type ApiResponse } from "../../lib/api";
import { fetchCurrentProfile } from "../../lib/tasks";
import { getSafeReturnTo } from "../../lib/return-to";
import type { UserProfile } from "../../lib/types";
import { AuthFormSkeleton } from "../../components/skeletons";

export default function LoginPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const redirected = useRef(false);
  const [loading, setLoading] = useState(false);
  const [loginError, setLoginError] = useState("");
  const [returnTo, setReturnTo] = useState("/dashboard");
  const [returnToReady, setReturnToReady] = useState(false);
  const session = useQuery({
    queryKey: ["login-session"],
    queryFn: fetchCurrentProfile,
    retry: false,
    staleTime: 0,
    refetchOnMount: "always",
  });

  useEffect(() => {
    setReturnTo(getSafeReturnTo());
    setReturnToReady(true);
  }, []);

  useEffect(() => {
    if (
      !returnToReady ||
      !session.isSuccess ||
      session.isFetching ||
      !session.data.id ||
      redirected.current
    ) {
      return;
    }

    redirected.current = true;
    queryClient.setQueryData(["profile"], session.data);
    router.replace(returnTo);
    router.refresh();
  }, [
    queryClient,
    returnTo,
    returnToReady,
    router,
    session.data,
    session.isFetching,
    session.isSuccess,
  ]);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;

    const form = new FormData(event.currentTarget);
    setLoading(true);
    setLoginError("");
    try {
      const { data: response } = await api.post<ApiResponse<UserProfile>>(
        "/auth/manualLogin",
        {
          email: form.get("email"),
          password: form.get("password"),
        },
      );
      if (!response.success || !response.data?.id) {
        throw new Error(response.message || "The login response did not include a user profile.");
      }

      queryClient.setQueryData(["profile"], response.data);
      redirected.current = true;
      toast.success("Welcome back");
      router.replace(returnTo);
      router.refresh();
    } catch (error: unknown) {
      const fallback = error instanceof Error ? error.message : "Unable to sign in.";
      const message = getApiErrorMessage(error, fallback);
      setLoginError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }
  }

  if (session.isPending || session.isFetching || !returnToReady) {
    return (
      <main className="auth-page">
        <section className="auth-main"><AuthFormSkeleton /></section>
      </main>
    );
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" href="/"><span className="brand-mark">N</span><span>Nexus</span></Link>
        <blockquote>
          “The team has never been this aligned.”
          <span>Operations Director, Northstar Labs</span>
        </blockquote>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <h1>Sign in to Nexus</h1>
          <p>Use your workspace account to continue.</p>
          <form className="form" onSubmit={submit}>
            <div className="field"><label htmlFor="email">Email address</label><input className="input" disabled={loading} id="email" name="email" type="email" required autoComplete="email" /></div>
            <div className="field"><label htmlFor="password">Password</label><input className="input" disabled={loading} id="password" name="password" type="password" required autoComplete="current-password" /></div>
            {loginError && <p className="form-error" role="alert">{loginError}</p>}
            <button className="button button-primary" style={{ minWidth: 132 }} disabled={loading} type="submit">{loading && <LoaderCircle className="inline-spinner" size={15} />}{loading ? "Signing in…" : "Sign in"}</button>
          </form>
          <div className="auth-footer">New to Nexus? <Link href={`/register?returnTo=${encodeURIComponent(returnTo)}`}>Create an account</Link></div>
        </div>
      </section>
    </main>
  );
}

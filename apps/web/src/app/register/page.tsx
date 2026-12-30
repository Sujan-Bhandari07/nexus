"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";
import { LoaderCircle } from "lucide-react";
import { useEffect } from "react";
import { toast } from "sonner";
import { api } from "../../lib/api";
import { getSafeReturnTo } from "../../lib/return-to";

export default function RegisterPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [returnTo, setReturnTo] = useState("/dashboard");

  useEffect(() => {
    setReturnTo(getSafeReturnTo());
  }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (loading) return;
    setLoading(true);
    const form = new FormData(event.currentTarget);
    try {
      await api.post("/auth/manualSignUp", {
        fullName: form.get("fullName"),
        email: form.get("email"),
        password: form.get("password"),
      });
      toast.success("Account created");
      router.replace(returnTo);
    } catch (error: unknown) {
      const response = (error as { response?: { data?: { message?: string } } }).response;
      toast.error(response?.data?.message || "Unable to create account");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="auth-page">
      <aside className="auth-aside">
        <Link className="brand" href="/"><span className="brand-mark">N</span><span>Nexus</span></Link>
        <blockquote>Bring projects, tasks, knowledge and conversations into one focused workspace.<span>Your team&apos;s operating system</span></blockquote>
      </aside>
      <section className="auth-main">
        <div className="auth-card">
          <h1>Create your account</h1><p>Start your Nexus workspace.</p>
          <form className="form" onSubmit={submit}>
            <div className="field"><label htmlFor="fullName">Full name</label><input className="input" id="fullName" name="fullName" required autoComplete="name" /></div>
            <div className="field"><label htmlFor="email">Email address</label><input className="input" id="email" name="email" type="email" required autoComplete="email" /></div>
            <div className="field"><label htmlFor="password">Password</label><input className="input" id="password" name="password" type="password" required minLength={8} autoComplete="new-password" /></div>
            <button className="button button-primary" style={{ minWidth: 160 }} disabled={loading}>{loading && <LoaderCircle className="inline-spinner" size={15} />}{loading ? "Creating account…" : "Create account"}</button>
          </form>
          <div className="auth-footer">Already have an account? <Link href={`/login?returnTo=${encodeURIComponent(returnTo)}`}>Sign in</Link></div>
        </div>
      </section>
    </main>
  );
}

"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api, getApiErrorMessage, type ApiResponse } from "../../../lib/api";

interface InvitationDetails {
  invitationId: string;
  organizationId: string;
  email: string;
  role: string;
  expiresAt: string;
}

export default function AcceptInvitationPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [token, setToken] = useState("");
  const [invitation, setInvitation] = useState<InvitationDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [responding, setResponding] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    const invitationToken = new URLSearchParams(window.location.hash.slice(1)).get("token");
    if (!invitationToken) {
      setErrorMessage("This invitation link is missing its token.");
      setLoading(false);
      return;
    }
    setToken(invitationToken);
    let active = true;
    api.get<ApiResponse<InvitationDetails>>("/organization/invitations/validate", {
      params: { token: invitationToken },
    }).then(({ data }) => {
      if (active) setInvitation(data.data);
    }).catch((error: unknown) => {
      if (active) {
        setErrorMessage(getApiErrorMessage(error, "This invitation could not be validated."));
      }
    }).finally(() => {
      if (active) setLoading(false);
    });
    return () => {
      active = false;
    };
  }, []);

  async function respond(status: "ACCEPTED" | "REJECTED") {
    if (!invitation?.invitationId || responding) return;
    setResponding(true);
    setErrorMessage("");
    try {
      const { data } = await api.post<ApiResponse<{ organizationId: string }>>(
        "/organization/invitations/respond",
        { invitationId: invitation.invitationId, status },
      );
      if (!data.data?.organizationId) {
        throw new Error("The invitation service did not return an organization response.");
      }
      await queryClient.invalidateQueries({ queryKey: ["organizations"] });
      window.history.replaceState(null, "", window.location.pathname);
      if (status === "ACCEPTED") {
        toast.success("You joined the organization");
        router.replace(`/organization/${data.data.organizationId}`);
      } else {
        toast.success("Invitation declined");
        router.replace("/dashboard");
      }
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Unable to respond to this invitation.");
      setErrorMessage(message);
      toast.error(message);
    } finally {
      setResponding(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-main">
        <div className="auth-card">
          <Link className="brand" href="/"><span className="brand-mark">N</span><span>Nexus</span></Link>
          <h1>Organization invitation</h1>
          {loading ? (
            <p>Checking your invitation…</p>
          ) : invitation ? (
            <>
              <p>
                This invitation is for <strong>{invitation.email}</strong> as{" "}
                {invitation.role.replace(/_/g, " ").toLowerCase()}.
              </p>
              <div className="invitation-actions">
                <button className="button button-primary" disabled={responding} onClick={() => void respond("ACCEPTED")} type="button">
                  {responding ? "Saving…" : "Accept invitation"}
                </button>
                <button className="button button-secondary" disabled={responding} onClick={() => void respond("REJECTED")} type="button">
                  Decline invitation
                </button>
              </div>
            </>
          ) : (
            <p role="alert">{errorMessage || "This invitation is unavailable."}</p>
          )}
          {errorMessage && invitation && <p role="alert">{errorMessage}</p>}
          {!invitation && !loading && (
            <div className="auth-footer">
              Need an account? <Link href={`/register?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.hash}`)}`}>Create one</Link>
              {" or "}
              <Link href={`/login?returnTo=${encodeURIComponent(`${window.location.pathname}${window.location.hash}`)}`}>sign in</Link>
            </div>
          )}
        </div>
      </section>
    </main>
  );
}

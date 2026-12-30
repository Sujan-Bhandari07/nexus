"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Building2, ImagePlus, LoaderCircle } from "lucide-react";
import { toast } from "sonner";
import { useOrganizationContext } from "../../../../components/organization-context";
import { api, getApiErrorMessage, type ApiResponse } from "../../../../lib/api";
import type { Organization } from "../../../../lib/types";
import styles from "../organization.module.css";

const maxLogoSize = 5 * 1024 * 1024;

export default function NewOrganizationPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectOrganization } = useOrganizationContext();
  const [logo, setLogo] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    if (!logo) {
      setPreview(null);
      return;
    }
    const objectUrl = URL.createObjectURL(logo);
    setPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [logo]);

  function chooseLogo(file: File | undefined) {
    setErrorMessage("");
    setUploadProgress(0);
    if (!file) {
      setLogo(null);
      return;
    }
    if (!file.type.startsWith("image/")) {
      setLogo(null);
      setErrorMessage("Choose an image file for the organization logo.");
      return;
    }
    if (file.size > maxLogoSize) {
      setLogo(null);
      setErrorMessage("The logo must be 5 MB or smaller.");
      return;
    }
    setLogo(file);
  }

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    if (!logo) {
      setErrorMessage("Add an organization logo to continue.");
      return;
    }

    const values = new FormData(event.currentTarget);
    const payload = new FormData();
    payload.append("organizationName", String(values.get("organizationName") ?? "").trim());
    payload.append("organizationEmail", String(values.get("organizationEmail") ?? "").trim());
    payload.append("description", String(values.get("description") ?? "").trim());
    payload.append("slogan", String(values.get("slogan") ?? "").trim());
    payload.append("logo", logo);

    setSubmitting(true);
    setErrorMessage("");
    let organization: Organization;
    try {
      const { data } = await api.post<ApiResponse<Organization>>(
        "/organization/createOrganization",
        payload,
        { timeout: 60000, onUploadProgress: (event) => { if (event.total) setUploadProgress(Math.round((event.loaded / event.total) * 100)); } },
      );
      if (!data.success || !data.data?.id) {
        throw new Error(
          data.message || "The organization service did not confirm the created workspace.",
        );
      }
      organization = data.data;
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Unable to create organization.");
      setErrorMessage(message);
      toast.error(message);
      setSubmitting(false);
      return;
    }

    queryClient.setQueryData<Organization[]>(["organizations"], (current = []) => [
      ...current.filter((item) => item.id !== organization.id),
      organization,
    ]);
    void queryClient.invalidateQueries({ queryKey: ["organizations"] });
    selectOrganization(organization.id);
    toast.success("Organization created");
    router.replace(`/organization/${organization.id}`);
    setSubmitting(false);
  }

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <div>
          <Link className={styles.muted} href="/organization">
            <ArrowLeft aria-hidden="true" size={14} /> Back to organizations
          </Link>
          <span className={styles.eyebrow} style={{ marginTop: 18 }}>New workspace</span>
          <h1>Create an organization</h1>
          <p>Set up a shared home for your team and its projects.</p>
        </div>
      </div>

      <div className={styles.formLayout}>
        <form className={styles.form} onSubmit={createOrganization}>
          <div className={styles.field}>
            <label htmlFor="organizationName">Organization name</label>
            <input
              autoComplete="organization"
              id="organizationName"
              maxLength={50}
              name="organizationName"
              placeholder="Acme Studio"
              required
            />
            <span className={styles.hint}>Use the name your team recognizes.</span>
          </div>
          <div className={styles.field}>
            <label htmlFor="organizationEmail">Organization email</label>
            <input
              autoComplete="email"
              id="organizationEmail"
              name="organizationEmail"
              placeholder="team@example.com"
              required
              type="email"
            />
            <span className={styles.hint}>This address must be unique across Nexus.</span>
          </div>
          <div className={styles.field}>
            <label htmlFor="description">Description</label>
            <textarea
              id="description"
              maxLength={2000}
              name="description"
              placeholder="What does this organization work on?"
              required
              rows={4}
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="slogan">Short tagline</label>
            <input
              id="slogan"
              maxLength={80}
              name="slogan"
              placeholder="A short line about your team"
              required
            />
          </div>
          <div className={styles.field}>
            <label htmlFor="logo">Organization logo</label>
            <input
              accept="image/*"
              id="logo"
              name="logo"
              onChange={(event) => chooseLogo(event.currentTarget.files?.[0])}
              required={!logo}
              type="file"
            />
            <span className={styles.hint}>PNG, JPG, or another image format. Maximum 5 MB.</span>
          </div>
          {errorMessage && <p className={styles.error} role="alert">{errorMessage}</p>}
          <div className={styles.formActions}>
            <button className={styles.primary} disabled={submitting} type="submit">
              {submitting && <LoaderCircle className="inline-spinner" size={15} />}
              {submitting ? uploadProgress < 100 ? `Uploading… ${uploadProgress}%` : "Creating organization…" : "Create organization"}
            </button>
            <Link className={styles.secondary} href="/organization">Cancel</Link>
          </div>
        </form>

        <aside className={styles.previewPanel}>
          <h2>Workspace identity</h2>
          {preview ? (
            <Image
              alt="Selected organization logo preview"
              className={styles.previewLogo}
              height={72}
              src={preview}
              unoptimized
              width={72}
            />
          ) : (
            <div className={styles.previewLogo} aria-hidden="true">
              <Building2 size={26} />
            </div>
          )}
          <p className={styles.muted}>
            A clear name and logo help teammates recognize this workspace in the organization
            switcher.
          </p>
          <div className={styles.hint}>
            <ImagePlus aria-hidden="true" size={15} /> Logo uploads are stored by the existing media service.
          </div>
        </aside>
      </div>
    </main>
  );
}

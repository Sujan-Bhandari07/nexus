"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, ExternalLink, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { useOrganizationContext } from "../../../../components/organization-context";
import { OrganizationDetailSkeleton } from "../../../../components/skeletons";
import { api, getApiErrorMessage, type ApiResponse } from "../../../../lib/api";
import { graphqlRequest, unwrapGraphQL } from "../../../../lib/graphql";
import { fetchOrganizationMembers } from "../../../../lib/tasks";
import type { Organization, Project, UserProfile } from "../../../../lib/types";
import styles from "../organization.module.css";

const maxLogoSize = 5 * 1024 * 1024;

export default function OrganizationDetailsPage() {
  const params = useParams<{ organizationId: string }>();
  const organizationId = params.organizationId;
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectOrganization } = useOrganizationContext();
  const [saving, setSaving] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [logoError, setLogoError] = useState("");
  const [inviteSearch, setInviteSearch] = useState("");
  const [selectedInvite, setSelectedInvite] = useState<{ id: string; fullName: string; email: string; profilePic: string } | null>(null);

  const organizationQuery = useQuery({
    queryKey: ["organization", organizationId],
    queryFn: async () => {
      const result = await graphqlRequest<{ organization: unknown }>("query Organization($organizationId: ID!) { organization(organizationId: $organizationId) }", { organizationId });
      return unwrapGraphQL<Organization>(result.organization);
    },
    enabled: Boolean(organizationId),
  });
  const profileQuery = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const result = await graphqlRequest<{ me: unknown }>("query Me { me }");
      return unwrapGraphQL<UserProfile>(result.me);
    },
  });
  const organization = organizationQuery.data;
  const isAdmin = Boolean(organization && profileQuery.data?.id === organization.admin);

  useEffect(() => {
    if (organization) selectOrganization(organization.id);
  }, [organization, selectOrganization]);

  const projectsQuery = useQuery({
    queryKey: ["projects", organizationId],
    queryFn: async () => {
      const result = await graphqlRequest<{ projects: unknown }>("query Projects($organizationId: ID!) { projects(organizationId: $organizationId) }", { organizationId });
      return unwrapGraphQL<Project[]>(result.projects) ?? [];
    },
    enabled: Boolean(organization),
  });
  const userSearch = useQuery({
    queryKey: ["user-search", inviteSearch],
    enabled: isAdmin && inviteSearch.trim().length >= 2,
    queryFn: async () => {
      const result = await graphqlRequest<{ searchUsers: unknown }>("query SearchUsers($query: String!) { searchUsers(query: $query) }", { query: inviteSearch.trim() });
      return unwrapGraphQL<Array<{ id: string; fullName: string; email: string; profilePic: string }>>(result.searchUsers) ?? [];
    },
  });
  const organizationMembersQuery = useQuery({
    queryKey: ["organization-members", organizationId],
    enabled: Boolean(organization),
    queryFn: () => fetchOrganizationMembers(organizationId),
    refetchOnMount: "always",
    refetchInterval: isAdmin ? 15_000 : false,
  });

  async function updateOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!organization || !isAdmin || saving) return;
    const values = new FormData(event.currentTarget);
    setSaving(true);
    try {
      await graphqlRequest("mutation UpdateOrganization($input: JSON!) { updateOrganization(input: $input) }", { input: {
        organizationId: organization.id,
        organizationName: String(values.get("organizationName") ?? "").trim(),
        description: String(values.get("description") ?? "").trim(),
        slogan: String(values.get("slogan") ?? "").trim(),
      } });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["organization", organization.id] }),
        queryClient.invalidateQueries({ queryKey: ["organizations"] }),
      ]);
      toast.success("Organization details updated");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update organization."));
    } finally {
      setSaving(false);
    }
  }

  async function updateLogo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!organization || !isAdmin || saving) return;
    const form = event.currentTarget;
    const file = (new FormData(form).get("logo")) as File | null;
    if (!file || file.size === 0) {
      setLogoError("Choose an image to upload.");
      return;
    }
    if (!file.type.startsWith("image/") || file.size > maxLogoSize) {
      setLogoError("Choose an image file no larger than 5 MB.");
      return;
    }
    setLogoError("");
    const payload = new FormData();
    payload.append("logo", file);
    setSaving(true);
    try {
      await api.post<ApiResponse<Organization>>(
        "/organization/updateOrganizationLogo",
        payload,
        { params: { organizationId: organization.id } },
      );
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["organization", organization.id] }),
        queryClient.invalidateQueries({ queryKey: ["organizations"] }),
      ]);
      form.reset();
      toast.success("Organization logo updated");
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Unable to update organization logo.");
      setLogoError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  async function inviteMember(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!organization || !isAdmin || inviting || !selectedInvite) return;
    setInviting(true);
    try {
      await graphqlRequest("mutation CreateOrganizationInvitation($input: JSON!) { createOrganizationInvitation(input: $input) }", { input: {
        organizationId: organization.id,
        email: selectedInvite.email,
      } });
      setInviteSearch("");
      setSelectedInvite(null);
      toast.success("Invitation created");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to create invitation."));
    } finally {
      setInviting(false);
    }
  }

  async function deleteOrganization() {
    if (!organization || !isAdmin || saving) return;
    if (!window.confirm(`Delete "${organization.organizationName}"? This will remove it from your workspace list.`)) {
      return;
    }
    setSaving(true);
    try {
      await graphqlRequest("mutation DeleteOrganization($organizationId: ID!) { deleteOrganization(organizationId: $organizationId) }", { organizationId: organization.id });
      await queryClient.invalidateQueries({ queryKey: ["organizations"] });
      toast.success("Organization deleted");
      router.replace("/organization");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to delete organization."));
    } finally {
      setSaving(false);
    }
  }

  if (organizationQuery.isPending) {
    return <main className={styles.page}><OrganizationDetailSkeleton /></main>;
  }

  if (organizationQuery.isError || !organization) {
    return (
      <main className={styles.page}>
        <div className={styles.heading}>
          <div>
            <Link className={styles.muted} href="/organization"><ArrowLeft size={14} /> Organizations</Link>
            <h1>Organization unavailable</h1>
            <p>This organization may not exist or you may not have access to it.</p>
          </div>
        </div>
      </main>
    );
  }

  const activeMemberIds = new Set((organizationMembersQuery.data ?? []).map((member) => member.id));
  const memberCount = organizationMembersQuery.data?.length ?? new Set([organization.admin, ...(Array.isArray(organization.members) ? organization.members : [])]).size;

  return (
    <main className={styles.page}>
      <div className={styles.heading}>
        <div>
          <Link className={styles.muted} href="/organization">
            <ArrowLeft aria-hidden="true" size={14} /> All organizations
          </Link>
        </div>
        <span className={styles.role}>{isAdmin ? "Organization admin" : "Organization member"}</span>
      </div>

      <div className={styles.detailHeader}>
        {organization.logo ? (
          <Image
            alt=""
            className={styles.logo}
            height={56}
            src={organization.logo}
            unoptimized
            width={56}
          />
        ) : (
          <span className={styles.logoFallback} aria-hidden="true">
            {organization.organizationName.slice(0, 1).toUpperCase()}
          </span>
        )}
        <div>
          <span className={styles.eyebrow}>Organization</span>
          <h1>{organization.organizationName}</h1>
          <p>{organization.organizationEmail}</p>
        </div>
      </div>

      <div className={styles.detailGrid}>
        <div>
          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2>Projects</h2>
              <span className={styles.muted}>{projectsQuery.data?.length ?? 0}</span>
            </div>
            {projectsQuery.isPending ? (
              <p className={styles.muted}>Loading projects…</p>
            ) : projectsQuery.isError ? (
              <p className={styles.error} role="alert">Projects could not be loaded.</p>
            ) : projectsQuery.data?.length ? (
              <div className={styles.projectList}>
                {projectsQuery.data.map((project) => (
                  <Link className={styles.projectRow} href={`/projects/${project.id}`} key={project.id}>
                    <span>
                      <strong>{project.projectName}</strong>
                      <span>{project.status} · {project.priority}</span>
                    </span>
                    <ExternalLink aria-hidden="true" size={15} />
                  </Link>
                ))}
              </div>
            ) : (
              <p className={styles.muted}>No projects in this organization yet.</p>
            )}
          </section>

          <section className={styles.section}>
            <div className={styles.sectionHeader}>
              <h2>People</h2>
              <span className={styles.muted}>{memberCount}</span>
            </div>
            {organizationMembersQuery.isPending ? <p className={styles.muted}>Loading member profiles…</p> : organizationMembersQuery.isError ? <p className={styles.error} role="alert">Member profiles could not be loaded. Refresh to try again.</p> : (
              <div className={styles.memberList}>
                {(organizationMembersQuery.data ?? []).map((member) => {
                  const isOwner = member.id === organization.admin;
                  const isCurrentUser = member.id === profileQuery.data?.id;
                  return (
                    <div className={styles.memberRow} key={member.id}>
                      <div className={styles.memberIdentity}>
                        {member.profilePic ? <Image className={styles.memberAvatar} src={member.profilePic} alt="" width={36} height={36} unoptimized /> : <span className={styles.memberAvatar} aria-hidden="true">{member.fullName.slice(0, 1).toUpperCase()}</span>}
                        <span>
                          <strong>{member.fullName}{isCurrentUser ? " (you)" : ""}</strong>
                          <span>{member.email}</span>
                        </span>
                      </div>
                      {isOwner && <span className={styles.role}>Admin</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {isAdmin && (
            <section className={styles.section}>
              <div className={styles.sectionHeader}><h2>Invite a teammate</h2></div>
              <form className={styles.form} onSubmit={inviteMember}>
                <div className={styles.field}>
                  <label htmlFor="invite-search">Search Nexus users</label>
                  <input autoComplete="off" id="invite-search" value={inviteSearch} onChange={(event) => { setInviteSearch(event.target.value); setSelectedInvite(null); }} placeholder="Name or email" />
                </div>
                {userSearch.data?.filter((user) => !activeMemberIds.has(user.id) && user.id !== organization.admin).map((user) => (
                  <button className={styles.projectRow} key={user.id} type="button" onClick={() => { setSelectedInvite(user); setInviteSearch(user.fullName); }}>
                    <span><strong>{user.fullName}</strong><span>{user.email}</span></span>
                  </button>
                ))}
                {selectedInvite && <p className={styles.muted}>Selected: {selectedInvite.fullName} ({selectedInvite.email})</p>}
                <div>
                  <button className={styles.secondary} disabled={inviting || !selectedInvite} type="submit">
                    {inviting ? "Sending…" : "Send invitation"}
                  </button>
                </div>
              </form>
            </section>
          )}
        </div>

        <aside>
          <section className={`${styles.section} ${styles.settingsForm}`}>
            <div className={styles.sectionHeader}><h2>Organization details</h2></div>
            <p className={styles.muted}>{organization.description}</p>
            {organization.slogan && <p className={styles.muted}>{organization.slogan}</p>}
            {isAdmin && (
              <>
                <hr className={styles.settingsDivider} />
                <form className={styles.form} onSubmit={updateOrganization}>
                  <div className={styles.field}>
                    <label htmlFor="edit-organization-name">Name</label>
                    <input
                      defaultValue={organization.organizationName}
                      id="edit-organization-name"
                      maxLength={50}
                      name="organizationName"
                      required
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="edit-organization-description">Description</label>
                    <textarea
                      defaultValue={organization.description}
                      id="edit-organization-description"
                      maxLength={2000}
                      name="description"
                      required
                      rows={4}
                    />
                  </div>
                  <div className={styles.field}>
                    <label htmlFor="edit-organization-slogan">Tagline</label>
                    <input
                      defaultValue={organization.slogan}
                      id="edit-organization-slogan"
                      maxLength={80}
                      name="slogan"
                      required
                    />
                  </div>
                  <button className={styles.primary} disabled={saving} type="submit">
                    {saving ? "Saving…" : "Save changes"}
                  </button>
                </form>

                <hr className={styles.settingsDivider} />
                <form className={styles.form} onSubmit={updateLogo}>
                  <div className={styles.field}>
                    <label htmlFor="update-organization-logo">Update logo</label>
                    <input
                      accept="image/*"
                      id="update-organization-logo"
                      name="logo"
                      required
                      type="file"
                    />
                    <span className={styles.hint}>Image file, maximum 5 MB.</span>
                  </div>
                  {logoError && <p className={styles.error} role="alert">{logoError}</p>}
                  <button className={styles.secondary} disabled={saving} type="submit">
                    <Upload aria-hidden="true" />
                    Upload logo
                  </button>
                </form>
              </>
            )}

            {isAdmin && (
              <div className={styles.deleteSection}>
                <strong>Delete organization</strong>
                <p>This soft-deletes the workspace and removes it from your organization list.</p>
                <button className={styles.danger} disabled={saving} onClick={deleteOrganization} type="button">
                  <Trash2 aria-hidden="true" />
                  Delete organization
                </button>
              </div>
            )}
          </section>
        </aside>
      </div>
    </main>
  );
}

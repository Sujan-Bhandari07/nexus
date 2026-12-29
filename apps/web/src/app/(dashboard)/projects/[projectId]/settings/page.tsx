"use client";

import Image from "next/image";
import { useParams } from "next/navigation";
import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { fetchCurrentProfile, fetchOrganizationMembers, fetchProject, fetchProjectMembers, getProjectRole } from "../../../../../lib/tasks";
import { graphqlRequest } from "../../../../../lib/graphql";
import { getApiErrorMessage } from "../../../../../lib/api";
import type { ProjectMember } from "../../../../../lib/types";

const projectRoles = ["PROJECT_ADMIN", "PROJECT_MANAGER", "PROJECT_MEMBER"];

export default function ProjectSettingsPage() {
  const params = useParams<{ projectId: string }>();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState<string[]>([]);
  const [newRole, setNewRole] = useState("PROJECT_MEMBER");
  const project = useQuery({ queryKey: ["project", params.projectId], queryFn: () => fetchProject(params.projectId) });
  const profile = useQuery({ queryKey: ["profile"], queryFn: fetchCurrentProfile });
  const members = useQuery({ queryKey: ["project-members", params.projectId], queryFn: () => fetchProjectMembers(params.projectId) });
  const organizationId = project.data?.organization?.organizationId ?? "";
  const organizationMembers = useQuery({
    queryKey: ["organization-members", organizationId],
    enabled: Boolean(organizationId),
    queryFn: () => fetchOrganizationMembers(organizationId),
    staleTime: 0,
    refetchOnMount: "always",
    refetchOnWindowFocus: true,
  });
  const role = getProjectRole(project.data, profile.data?.id);
  const canManage = ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "");
  const memberIds = useMemo(() => new Set((members.data ?? []).map((member) => member.id)), [members.data]);
  const eligible = (organizationMembers.data ?? []).filter((member) => !memberIds.has(member.id) &&
    `${member.fullName} ${member.email}`.toLowerCase().includes(search.toLowerCase()));

  const addMembers = useMutation({
    mutationFn: () => graphqlRequest("mutation AddProjectMembers($input: JSON!) { addProjectMembers(input: $input) }", {
      input: { projectId: params.projectId, members: selected.map((memberId) => ({ memberId, role: newRole })) },
    }),
    onSuccess: async () => {
      setSelected([]);
      await queryClient.invalidateQueries({ queryKey: ["project-members", params.projectId] });
      await queryClient.invalidateQueries({ queryKey: ["project", params.projectId] });
      toast.success("Project members added");
    },
    onError: (error) => toast.error(getApiErrorMessage(error, "Unable to add project members.")),
  });

  async function updateRole(member: ProjectMember, nextRole: string) {
    try {
      await graphqlRequest("mutation UpdateProjectMemberRole($input: JSON!) { updateProjectMemberRole(input: $input) }", {
        input: { projectId: params.projectId, memberId: member.id, role: nextRole },
      });
      await queryClient.invalidateQueries({ queryKey: ["project-members", params.projectId] });
      await queryClient.invalidateQueries({ queryKey: ["project", params.projectId] });
      toast.success("Member role updated");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update member role."));
    }
  }

  async function removeMember(member: ProjectMember) {
    if (!window.confirm(`Remove ${member.fullName} from this project?`)) return;
    try {
      await graphqlRequest("mutation RemoveProjectMember($input: JSON!) { removeProjectMember(input: $input) }", {
        input: { projectId: params.projectId, memberId: member.id },
      });
      await queryClient.invalidateQueries({ queryKey: ["project-members", params.projectId] });
      await queryClient.invalidateQueries({ queryKey: ["project", params.projectId] });
      toast.success("Project member removed");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to remove project member."));
    }
  }

  function toggleSelected(id: string) {
    setSelected((current) => current.includes(id) ? current.filter((value) => value !== id) : [...current, id]);
  }

  return (
    <>
      <div className="page-heading"><div><h1>Project members</h1><p>Manage the people and roles in {project.data?.projectName ?? "this project"}.</p></div></div>
      <section className="panel settings-panel">
        <div className="panel-header"><h2>Current members</h2><span className="muted-copy">{members.data?.length ?? 0} people</span></div>
        {members.isLoading ? <div className="empty">Loading project members...</div> : members.data?.length ? members.data.map((member) => (
          <div className="setting-row" key={member.id}>
            <div className="member-identity">
              {member.profilePic ? <Image className="avatar" src={member.profilePic} alt="" width={36} height={36} unoptimized /> : <span className="avatar">{member.fullName.slice(0, 1).toUpperCase()}</span>}
              <div><strong>{member.fullName}</strong><span>{member.email}</span></div>
            </div>
            {canManage && member.role !== "PROJECT_OWNER" ? <div className="member-actions">
              <select className="select" aria-label={`Role for ${member.fullName}`} value={member.role ?? "PROJECT_MEMBER"} onChange={(event) => void updateRole(member, event.target.value)}>
                {projectRoles.map((projectRole) => <option key={projectRole} value={projectRole}>{projectRole.replace("PROJECT_", "").replace("_", " ")}</option>)}
              </select>
              <button className="button button-danger" type="button" onClick={() => void removeMember(member)}>Remove</button>
            </div> : <span className="badge">{member.role === "PROJECT_OWNER" ? "Owner" : member.role ?? "Member"}</span>}
          </div>
        )) : <div className="empty">No project members found.</div>}
      </section>

      {canManage && <section className="panel settings-panel" style={{ marginTop: 18 }}>
        <div className="panel-header"><div><h2>Add organization members</h2><p className="muted-copy">Only members of the parent organization can join this project.</p></div></div>
        {!organizationId ? <div className="empty">Project organization is unavailable.</div> : <>
          <div className="toolbar"><input className="input" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search organization members" aria-label="Search organization members" /></div>
          <div className="member-picker">
            {organizationMembers.isLoading ? <div className="empty">Loading organization members...</div> : eligible.length ? eligible.map((member) => (
              <label className="member-picker-option" key={member.id}>
                <input type="checkbox" checked={selected.includes(member.id)} onChange={() => toggleSelected(member.id)} />
                {member.profilePic ? <Image className="avatar" src={member.profilePic} alt="" width={34} height={34} unoptimized /> : <span className="avatar">{member.fullName.slice(0, 1).toUpperCase()}</span>}
                <span><strong>{member.fullName}</strong><small>{member.email}</small></span>
              </label>
            )) : <div className="empty">No eligible organization members found.</div>}
          </div>
          <div className="member-picker-footer">
            <label className="field"><span>Project role</span><select className="select" value={newRole} onChange={(event) => setNewRole(event.target.value)}>{projectRoles.map((projectRole) => <option key={projectRole} value={projectRole}>{projectRole.replace("PROJECT_", "").replace("_", " ")}</option>)}</select></label>
            <button className="button button-primary" type="button" disabled={!selected.length || addMembers.isPending} onClick={() => addMembers.mutate()}>{addMembers.isPending ? "Adding..." : `Add ${selected.length || "members"}`}</button>
          </div>
        </>}</section>}
    </>
  );
}

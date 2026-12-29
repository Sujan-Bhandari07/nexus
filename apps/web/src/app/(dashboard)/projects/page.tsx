"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";
import type { Project } from "../../../lib/types";
import { useOrganizationContext } from "../../../components/organization-context";

export default function ProjectsPage() {
  const [dialog, setDialog] = useState(false);
  const [search, setSearch] = useState("");
  const { selectedOrganization: organization } = useOrganizationContext();
  const projects = useQuery({
    queryKey: ["projects", organization?.id],
    enabled: Boolean(organization?.id),
    queryFn: async () => {
      if (!organization?.id) throw new Error("Select an organization to load projects.");
      const result = await graphqlRequest<{ projects: unknown }>("query Projects($organizationId: ID!) { projects(organizationId: $organizationId) }", { organizationId: organization.id });
      return unwrapGraphQL<Project[]>(result.projects) ?? [];
    },
  });
  const visible = projects.data?.filter((project) => project.projectName.toLowerCase().includes(search.toLowerCase()));

  async function createProject(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!organization) return toast.error("Create or select an organization first");
    const form = new FormData(event.currentTarget);
    try {
      await graphqlRequest("mutation CreateProject($input: JSON!) { createProject(input: $input) }", { input: {
        projectName: form.get("projectName"), description: form.get("description"),
        deadLine: form.get("deadLine"), status: form.get("status"), priority: form.get("priority"),
        organization: { organizationName: organization.organizationName, organizationId: organization.id },
      } });
      toast.success("Project created");
      setDialog(false);
      projects.refetch();
    } catch (error: unknown) {
      const message = (error as { response?: { data?: { message?: string } } }).response?.data?.message;
      toast.error(message || "Unable to create project");
    }
  }

  return (
    <>
      <div className="page-heading"><div><h1>Projects</h1><p>Plan and track work across your workspace.</p></div><button className="button button-primary" onClick={() => setDialog(true)}><Plus />New project</button></div>
      <div className="toolbar"><div className="search"><Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search projects" /></div></div>
      {projects.isLoading ? <div className="empty">Loading projects...</div> : visible?.length ? (
        <div className="project-grid">{visible.map((project) => (
          <Link className="card project-card" href={`/projects/${project.id}`} key={project.id}>
            <div style={{ display:"flex", justifyContent:"space-between" }}><span className={`badge ${project.status === "COMPLETED" ? "green" : ""}`}>{project.status}</span><span className="badge">{project.priority}</span></div>
            <h3>{project.projectName}</h3><p>{project.description}</p>
            <div className="progress"><i style={{ width: project.status === "COMPLETED" ? "100%" : project.status === "ACTIVE" ? "58%" : "20%" }} /></div>
            <div className="project-meta"><span>Deadline</span><b>{new Date(project.deadLine).toLocaleString(undefined, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })}</b></div>
          </Link>
        ))}</div>
      ) : <div className="empty"><div><strong>No projects found</strong>{organization ? "Create a project to get started." : "Select or create an organization first."}</div></div>}

      {dialog && (
        <div className="overlay" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && setDialog(false)}>
          <form className="dialog" onSubmit={createProject}>
            <div className="dialog-header"><h2>Create project</h2><button type="button" className="icon-button" onClick={() => setDialog(false)}>×</button></div>
            <div className="dialog-body form">
              <div className="field"><label htmlFor="projectName">Project name</label><input className="input" id="projectName" name="projectName" required /></div>
              <div className="field"><label htmlFor="description">Description</label><textarea className="textarea" id="description" name="description" required /></div>
              <div className="field"><label htmlFor="deadLine">Deadline</label><input className="input" id="deadLine" name="deadLine" type="datetime-local" required /></div>
              <div style={{ display:"grid", gridTemplateColumns:"1fr 1fr", gap:12 }}>
                <div className="field"><label htmlFor="status">Status</label><select className="select" id="status" name="status" defaultValue="PLANNING"><option>PLANNING</option><option>ACTIVE</option><option>ON_HOLD</option><option>COMPLETED</option></select></div>
                <div className="field"><label htmlFor="priority">Priority</label><select className="select" id="priority" name="priority" defaultValue="MEDIUM"><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select></div>
              </div>
            </div>
            <div className="dialog-footer"><button type="button" className="button" onClick={() => setDialog(false)}>Cancel</button><button className="button button-primary">Create project</button></div>
          </form>
        </div>
      )}
    </>
  );
}

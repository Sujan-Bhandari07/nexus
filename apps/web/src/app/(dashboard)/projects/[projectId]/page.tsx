"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { graphqlRequest, unwrapGraphQL } from "../../../../lib/graphql";
import type { Project } from "../../../../lib/types";
import { ProjectDetailSkeleton } from "../../../../components/skeletons";

export default function ProjectDetailPage() {
  const params = useParams<{ projectId: string }>();
  const project = useQuery({
    queryKey: ["project", params.projectId],
    queryFn: async () => {
      const result = await graphqlRequest<{ project: unknown }>("query Project($projectId: ID!) { project(projectId: $projectId) }", { projectId: params.projectId });
      return unwrapGraphQL<Project>(result.project);
    },
  });

  return (
    <>
      <div className="page-heading">
        <div><h1>{project.data?.projectName || "Project"}</h1><p>{project.data?.description || "Project details"}</p></div>
        {project.data && <Link className="button" href={`/projects/${project.data.id}/settings`}>Project settings</Link>}
      </div>
      {project.isLoading ? <ProjectDetailSkeleton /> : project.isError ? <div className="empty"><div><strong>Project could not be loaded</strong><button className="button button-secondary" onClick={() => void project.refetch()}>Try again</button></div></div> : project.data ? (
        <>
          <div className="stats-grid">
            <Stat title="Status" value={project.data.status} /><Stat title="Priority" value={project.data.priority} /><Stat title="Members" value={String(project.data.members?.length || 0)} /><Stat title="Deadline" value={new Date(project.data.deadLine).toLocaleString(undefined, { timeZone: "UTC", dateStyle: "medium", timeStyle: "short" })} />
          </div>
          <div className="dashboard-grid">
            <section className="panel"><div className="panel-header"><h2>Project tabs</h2></div><div className="task-row"><strong>Tasks</strong><Link className="badge" href={`/tasks?projectId=${project.data.id}`}>Open</Link></div><div className="task-row"><strong>Team chat</strong><Link className="badge" href="/chat">Open</Link></div><div className="task-row"><strong>Nexus AI</strong><Link className="badge" href="/ai">Open</Link></div></section>
            <section className="panel"><div className="panel-header"><h2>Overview</h2></div><p style={{ color:"var(--muted)", fontSize:13, lineHeight:1.7 }}>{project.data.description}</p></section>
          </div>
        </>
      ) : <div className="empty"><div><strong>Project unavailable</strong>You may not have access or the project does not exist.</div></div>}
    </>
  );
}

function Stat({ title, value }: { title: string; value: string }) {
  return <article className="card stat-card"><header><span>{title}</span></header><strong style={{ fontSize:20 }}>{value}</strong><footer>Live project data</footer></article>;
}

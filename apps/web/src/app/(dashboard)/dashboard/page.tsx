"use client";

import { useQueries, useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useOrganizationContext } from "../../../components/organization-context";
import { getApiErrorMessage } from "../../../lib/api";
import { fetchCurrentProfile, fetchProjectTasks, fetchProjects } from "../../../lib/tasks";
import { DashboardSkeleton } from "../../../components/skeletons";

export default function DashboardPage() {
  const { selectedOrganization: organization } = useOrganizationContext();
  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: fetchCurrentProfile,
  });
  const projects = useQuery({
    queryKey: ["projects", organization?.id],
    enabled: Boolean(organization?.id),
    queryFn: () => fetchProjects(organization!.id),
  });
  const taskQueries = useQueries({
    queries: (projects.data ?? []).map((project) => ({
      queryKey: ["tasks", project.id],
      queryFn: () => fetchProjectTasks(project.id),
      enabled: Boolean(profile.data?.id),
    })),
  });
  const assignedTasks = taskQueries
    .flatMap((query) => query.data ?? [])
    .filter((task) => profile.data?.id && task.members.includes(profile.data.id))
    .sort((left, right) => new Date(left.dueDate).getTime() - new Date(right.dueDate).getTime());
  const openTaskCount = assignedTasks.filter((task) => task.status !== "DONE").length;
  const loadingAssignedTasks = profile.isLoading || projects.isLoading || taskQueries.some((query) => query.isLoading);
  const taskQueryError = taskQueries.find((query) => query.isError);

  if (profile.isPending || (Boolean(organization?.id) && projects.isPending)) {
    return <DashboardSkeleton />;
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Good morning, {profile.data?.fullName?.split(" ")[0] || "there"}</h1><p>Here is what is happening across your workspace.</p></div>
        <Link className="button button-primary" href="/projects">Create project</Link>
      </div>
      <div className="stats-grid">
        <Stat title="Active projects" value={String(projects.data?.filter((project) => project.status !== "COMPLETED").length ?? 0)} footer="From project service" />
        <Stat title="Organization members" value={String(organization?.members?.length ?? 0)} footer={organization ? "Current workspace" : "No workspace found"} />
        <Stat title="My open tasks" value={loadingAssignedTasks ? "—" : String(openTaskCount)} footer="Assigned to you" />
        <Stat title="Seat usage" value="—" footer="Subscription endpoint pending" />
      </div>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-header"><h2>Project progress</h2><Link href="/projects">View all</Link></div>
          {projects.isError ? <p className="form-error" role="alert">{getApiErrorMessage(projects.error, "Projects could not be loaded.")}</p> : projects.isLoading ? <div className="empty">Loading projects...</div> : projects.data?.length ? (
            projects.data.map((project) => (
              <div className="task-row" key={project.id}>
                <div><strong>{project.projectName}</strong><span>{project.status} · {project.priority}</span></div>
                <Link className="badge" href={`/projects/${project.id}`}>Open</Link>
              </div>
            ))
          ) : <div className="empty"><div><strong>No projects yet</strong>Create the first project for this workspace.</div></div>}
        </section>
        <section className="panel">
          <div className="panel-header"><h2>My tasks</h2><Link href="/tasks">Open task board</Link></div>
          {profile.isError ? <p className="form-error" role="alert">{getApiErrorMessage(profile.error, "Your profile could not be loaded.")}</p> : projects.isError ? <p className="form-error" role="alert">Your tasks could not be loaded because projects are unavailable.</p> : taskQueryError ? <p className="form-error" role="alert">{getApiErrorMessage(taskQueryError.error, "Your tasks could not be loaded.")}</p> : loadingAssignedTasks ? <div className="empty">Loading your tasks...</div> : assignedTasks.length ? (
            assignedTasks.slice(0, 6).map((task) => (
              <div className="task-row" key={task.id}>
                <div><strong>{task.taskTitle}</strong><span>{task.status} · Due {new Date(task.dueDate).toLocaleDateString()}</span></div>
                <Link className="badge" href={`/tasks/${task.id}?projectId=${encodeURIComponent(task.projectId)}`}>Open</Link>
              </div>
            ))
          ) : <div className="empty"><div><strong>No tasks assigned</strong>Tasks assigned to you will appear here.</div></div>}
        </section>
      </div>
    </>
  );
}

function Stat({ title, value, footer }: { title: string; value: string; footer: string }) {
  return <article className="card stat-card"><header><span>{title}</span><span>•••</span></header><strong>{value}</strong><footer>{footer}</footer></article>;
}

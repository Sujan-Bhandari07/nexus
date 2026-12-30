"use client";

import { FormEvent, Suspense, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { toast } from "sonner";
import { useOrganizationContext } from "../../../components/organization-context";
import { getApiErrorMessage } from "../../../lib/api";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";
import {
  canManageProjectTasks,
  fetchCurrentProfile,
  fetchProject,
  fetchProjectMembers,
  fetchProjectTasks,
  fetchProjects,
  fromDateTimeLocal,
  getMemberInitials,
  getProjectRole,
} from "../../../lib/tasks";
import type { ProjectMember, Task, TaskStatus } from "../../../lib/types";
import { TaskListSkeleton } from "../../../components/skeletons";

const taskColumns: Array<{ status: TaskStatus; label: string }> = [
  { status: "PROGRESS", label: "In progress" },
  { status: "REVIEWING", label: "Reviewing" },
  { status: "DONE", label: "Done" },
];

export default function TasksPage() {
  return (
    <Suspense fallback={<div className="empty">Loading tasks...</div>}>
      <TasksContent />
    </Suspense>
  );
}

function TasksContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectedOrganization } = useOrganizationContext();
  const requestedProjectId = searchParams.get("projectId") ?? "";
  const [search, setSearch] = useState("");
  const [assigneeFilter, setAssigneeFilter] = useState("all");
  const [priorityFilter, setPriorityFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState("");

  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: fetchCurrentProfile,
  });
  const projects = useQuery({
    queryKey: ["projects", selectedOrganization?.id],
    enabled: Boolean(selectedOrganization?.id),
    queryFn: () => fetchProjects(selectedOrganization!.id),
  });
  const projectId = requestedProjectId || projects.data?.[0]?.id || "";
  const project = useQuery({
    queryKey: ["project", projectId],
    enabled: Boolean(projectId),
    queryFn: () => fetchProject(projectId),
  });
  const members = useQuery({
    queryKey: ["project-members", projectId],
    enabled: Boolean(projectId),
    queryFn: () => fetchProjectMembers(projectId),
  });
  const tasks = useQuery({
    queryKey: ["tasks", projectId],
    enabled: Boolean(projectId),
    queryFn: () => fetchProjectTasks(projectId),
  });
  const role = getProjectRole(project.data, profile.data?.id);
  const canCreate = canManageProjectTasks(role);

  const filteredTasks = (tasks.data ?? []).filter((task) => {
    const matchesSearch =
      `${task.taskTitle} ${task.description}`.toLowerCase().includes(search.toLowerCase());
    const matchesAssignee =
      assigneeFilter === "all" ||
      (assigneeFilter === "unassigned" ? task.members.length === 0 : task.members.includes(assigneeFilter));
    const matchesPriority = priorityFilter === "all" || task.priority === priorityFilter;
    const matchesStatus = statusFilter === "all" || task.status === statusFilter;
    return matchesSearch && matchesAssignee && matchesPriority && matchesStatus;
  });

  async function createTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!projectId || !canCreate || creating) return;

    const formData = new FormData(event.currentTarget);
    setCreating(true);
    setCreateError("");
    try {
      const result = await graphqlRequest<{ createTask: unknown }>("mutation CreateTask($input: JSON!) { createTask(input: $input) }", { input: {
        taskTitle: String(formData.get("taskTitle") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        dueDate: fromDateTimeLocal(String(formData.get("dueDate") ?? "")),
        projectId,
        dependencies: [],
        priority: formData.get("priority"),
        status: formData.get("status"),
      } });
      const createdTask = unwrapGraphQL<Task>(result.createTask);
      if (!createdTask?.id) throw new Error("The task service did not return the created task.");

      const assigneeId = String(formData.get("assigneeId") ?? "");
      let assignmentSucceeded = !assigneeId;
      if (assigneeId) {
        try {
          await graphqlRequest("mutation AssignTask($input: JSON!) { assignTask(input: $input) }", { input: { taskId: createdTask.id, membersId: [assigneeId] } });
          assignmentSucceeded = true;
        } catch (error: unknown) {
          toast.warning(
            `Task created, but assignment failed: ${getApiErrorMessage(error, "Try assigning it from task details.")}`,
          );
        }
      }

      await queryClient.invalidateQueries({ queryKey: ["tasks", projectId] });
      setShowCreateForm(false);
      toast.success(assignmentSucceeded ? (assigneeId ? "Task created and assigned" : "Task created") : "Task created");
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Unable to create task.");
      setCreateError(message);
      toast.error(message);
    } finally {
      setCreating(false);
    }
  }

  function changeProject(nextProjectId: string) {
    if (nextProjectId) router.replace(`/tasks?projectId=${encodeURIComponent(nextProjectId)}`);
  }

  function getMember(memberId: string): ProjectMember | undefined {
    return members.data?.find((member) => member.id === memberId);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Tasks</h1>
          <p>Coordinate project work, ownership, and deadlines.</p>
        </div>
        <button
          className="button button-primary"
          disabled={!canCreate || !projectId || members.isLoading}
          onClick={() => setShowCreateForm(true)}
          title={canCreate ? "Create a project task" : "Task creation is limited to project managers."}
          type="button"
        >
          <Plus aria-hidden="true" size={16} /> New task
        </button>
      </div>

      <div className="toolbar task-filters">
        <label className="field">
          <span>Project</span>
          <select
            aria-label="Project"
            className="select"
            disabled={!projects.data?.length}
            onChange={(event) => changeProject(event.currentTarget.value)}
            value={projectId}
          >
            {(projects.data ?? []).map((item) => (
              <option key={item.id} value={item.id}>{item.projectName}</option>
            ))}
          </select>
        </label>
        <label className="search">
          <Search aria-hidden="true" />
          <input
            aria-label="Search tasks"
            onChange={(event) => setSearch(event.currentTarget.value)}
            placeholder="Search tasks"
            value={search}
          />
        </label>
        <label className="field">
          <span>Assignee</span>
          <select
            aria-label="Filter by assignee"
            className="select"
            onChange={(event) => setAssigneeFilter(event.currentTarget.value)}
            value={assigneeFilter}
          >
            <option value="all">Everyone</option>
            <option value="unassigned">Unassigned</option>
            {(members.data ?? []).map((member) => (
              <option key={member.id} value={member.id}>{member.fullName}</option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Priority</span>
          <select
            aria-label="Filter by priority"
            className="select"
            onChange={(event) => setPriorityFilter(event.currentTarget.value)}
            value={priorityFilter}
          >
            <option value="all">Every priority</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>
        </label>
        <label className="field">
          <span>Status</span>
          <select
            aria-label="Filter by status"
            className="select"
            onChange={(event) => setStatusFilter(event.currentTarget.value)}
            value={statusFilter}
          >
            <option value="all">All statuses</option>
            {taskColumns.map((column) => (
              <option key={column.status} value={column.status}>{column.label}</option>
            ))}
          </select>
        </label>
      </div>

      {!selectedOrganization && <div className="empty"><div><strong>Select an organization</strong>Choose a workspace before opening its tasks.</div></div>}
      {selectedOrganization && projects.isLoading && <div className="panel"><TaskListSkeleton rows={4} /></div>}
      {projects.isError && <p className="form-error" role="alert">{getApiErrorMessage(projects.error, "Projects could not be loaded.")}</p>}
      {project.isError && <p className="form-error" role="alert">{getApiErrorMessage(project.error, "Project details could not be loaded.")}</p>}
      {members.isError && <p className="form-error" role="alert">{getApiErrorMessage(members.error, "Project members could not be loaded.")}</p>}
      {tasks.isError && <p className="form-error" role="alert">{getApiErrorMessage(tasks.error, "Tasks could not be loaded.")}</p>}
      {projectId && tasks.isLoading ? <div className="task-board-skeleton" role="status" aria-label="Loading task board">{taskColumns.map((column) => <section className="kanban-column" key={column.status}><header><strong>{column.label}</strong></header><TaskListSkeleton rows={3} /></section>)}</div> : null}
      {projectId && !tasks.isLoading && tasks.data && (
        <div className="kanban">
          {taskColumns
            .filter((column) => statusFilter === "all" || column.status === statusFilter)
            .map((column) => {
              const columnTasks = filteredTasks.filter((task) => task.status === column.status);
              return (
                <section className="kanban-column" key={column.status}>
                  <header>
                    <strong>{column.label}</strong>
                    <span className="badge">{columnTasks.length}</span>
                  </header>
                  {columnTasks.map((task) => {
                    const assignees = task.members.map(getMember).filter(Boolean);
                    return (
                      <Link
                        className="task-card"
                        href={`/tasks/${task.id}?projectId=${encodeURIComponent(projectId)}`}
                        key={task.id}
                      >
                        <div className="task-card-heading">
                          <h3>{task.taskTitle}</h3>
                          <span className={`badge ${task.priority === "HIGH" ? "red" : task.priority === "MEDIUM" ? "yellow" : ""}`}>
                            {task.priority}
                          </span>
                        </div>
                        <p>{task.description}</p>
                        <div className="task-assignees">
                          {assignees.length ? assignees.map((member) => (
                            <span className="task-assignee" key={member!.id}>
                              <i aria-hidden="true">{getMemberInitials(member!.fullName)}</i>
                              {member!.fullName}
                            </span>
                          )) : <span className="muted-copy">Unassigned</span>}
                        </div>
                        <footer>
                          <span>{task.status}</span>
                          <time dateTime={task.dueDate}>{new Date(task.dueDate).toLocaleString()}</time>
                        </footer>
                      </Link>
                    );
                  })}
                  {!columnTasks.length && <p className="kanban-empty">No matching tasks.</p>}
                </section>
              );
            })}
        </div>
      )}
      {projectId && !tasks.isLoading && tasks.data?.length === 0 && (
        <div className="empty"><div><strong>No tasks yet</strong>Create a task for this project to get work moving.</div></div>
      )}

      {showCreateForm && (
        <div className="overlay" onMouseDown={(event) => event.target === event.currentTarget && setShowCreateForm(false)} role="presentation">
          <form className="dialog" onSubmit={createTask}>
            <div className="dialog-header">
              <h2>Create a task</h2>
              <button aria-label="Close dialog" className="icon-button" onClick={() => setShowCreateForm(false)} type="button">×</button>
            </div>
            <div className="dialog-body form">
              <div className="field">
                <label htmlFor="taskTitle">Task title</label>
                <input className="input" id="taskTitle" maxLength={120} name="taskTitle" required />
              </div>
              <div className="field">
                <label htmlFor="taskDescription">Description</label>
                <textarea className="textarea" id="taskDescription" name="description" required rows={4} />
              </div>
              <div className="field">
                <label htmlFor="taskAssignee">Assign to project member</label>
                <select className="select" defaultValue="" id="taskAssignee" name="assigneeId">
                  <option value="">Leave unassigned</option>
                  {(members.data ?? []).map((member) => (
                    <option key={member.id} value={member.id}>{member.fullName} · {member.email}</option>
                  ))}
                </select>
                <span className="muted-copy">Only members returned for this project can be assigned.</span>
              </div>
              <div className="field">
                <label htmlFor="taskDueDate">Due date</label>
                <input className="input" id="taskDueDate" name="dueDate" required type="datetime-local" />
              </div>
              <div className="task-form-row">
                <div className="field">
                  <label htmlFor="taskPriority">Priority</label>
                  <select className="select" defaultValue="MEDIUM" id="taskPriority" name="priority">
                    <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
                  </select>
                </div>
                <div className="field">
                  <label htmlFor="taskStatus">Status</label>
                  <select className="select" defaultValue="PROGRESS" id="taskStatus" name="status">
                    <option value="PROGRESS">In progress</option><option value="REVIEWING">Reviewing</option><option value="DONE">Done</option>
                  </select>
                </div>
              </div>
              {createError && <p className="form-error" role="alert">{createError}</p>}
            </div>
            <div className="dialog-footer">
              <button className="button button-secondary" disabled={creating} onClick={() => setShowCreateForm(false)} type="button">Cancel</button>
              <button className="button button-primary" disabled={creating || members.isLoading} type="submit">
                {creating ? "Creating..." : "Create task"}
              </button>
            </div>
          </form>
        </div>
      )}
    </>
  );
}

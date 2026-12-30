"use client";

import Image from "next/image";
import Link from "next/link";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { ArrowLeft, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useOrganizationContext } from "../../../../components/organization-context";
import { getApiErrorMessage } from "../../../../lib/api";
import { graphqlRequest } from "../../../../lib/graphql";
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
  toDateTimeLocal,
} from "../../../../lib/tasks";
import type { ProjectMember, Task, TaskStatus } from "../../../../lib/types";
import { TaskDetailSkeleton } from "../../../../components/skeletons";

const taskStatuses: TaskStatus[] = ["PROGRESS", "REVIEWING", "DONE"];
const priorities = ["LOW", "MEDIUM", "HIGH"] as const;

export default function TaskDetailPage() {
  return (
    <Suspense fallback={<TaskDetailSkeleton />}>
      <TaskDetailContent />
    </Suspense>
  );
}

function TaskDetailContent() {
  const params = useParams<{ taskId: string }>();
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { selectedOrganization } = useOrganizationContext();
  const requestedProjectId = searchParams.get("projectId") ?? "";
  const [savingTask, setSavingTask] = useState(false);
  const [savingAssignees, setSavingAssignees] = useState(false);
  const [savingComment, setSavingComment] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [assigneeIds, setAssigneeIds] = useState<string[]>([]);

  const profile = useQuery({
    queryKey: ["profile"],
    queryFn: fetchCurrentProfile,
  });
  const task = useQuery({
    queryKey: ["task", params.taskId, requestedProjectId, selectedOrganization?.id],
    enabled: Boolean(params.taskId),
    queryFn: async () => {
      if (requestedProjectId) {
        const projectTasks = await fetchProjectTasks(requestedProjectId);
        return projectTasks.find((item) => item.id === params.taskId) ?? null;
      }
      if (!selectedOrganization?.id) return null;
      const projects = await fetchProjects(selectedOrganization.id);
      const taskLists = await Promise.all(projects.map((project) => fetchProjectTasks(project.id)));
      return taskLists.flat().find((item) => item.id === params.taskId) ?? null;
    },
  });
  const projectId = task.data?.projectId ?? requestedProjectId;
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

  useEffect(() => {
    setAssigneeIds(task.data?.members ?? []);
  }, [task.data?.id, task.data?.members]);

  const role = getProjectRole(project.data, profile.data?.id);
  const canManage = canManageProjectTasks(role);
  const canEdit = canManage || Boolean(profile.data?.id && task.data?.members.includes(profile.data.id));
  const canComment = Boolean(profile.data?.id && project.data?.members.includes(profile.data.id));

  function getMember(memberId: string): ProjectMember | undefined {
    return members.data?.find((member) => member.id === memberId);
  }

  async function updateTask(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task.data || !canEdit || savingTask) return;
    const formData = new FormData(event.currentTarget);
    setSavingTask(true);
    try {
      await graphqlRequest("mutation UpdateTask($input: JSON!) { updateTask(input: $input) }", { input: {
        taskId: task.data.id,
        taskTitle: String(formData.get("taskTitle") ?? "").trim(),
        description: String(formData.get("description") ?? "").trim(),
        dueDate: fromDateTimeLocal(String(formData.get("dueDate") ?? "")),
        status: formData.get("status"),
        priority: formData.get("priority"),
      } });
      await invalidateTaskQueries();
      toast.success("Task updated");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update task."));
    } finally {
      setSavingTask(false);
    }
  }

  async function updateAssignees(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task.data || !canManage || savingAssignees) return;
    setSavingAssignees(true);
    try {
      await graphqlRequest("mutation AssignTask($input: JSON!) { assignTask(input: $input) }", { input: { taskId: task.data.id, membersId: assigneeIds } });
      await invalidateTaskQueries();
      toast.success("Task assignment updated");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to update task assignment."));
    } finally {
      setSavingAssignees(false);
    }
  }

  async function createComment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task.data || !profile.data?.fullName || !canComment || savingComment) return;
    const form = event.currentTarget;
    const formData = new FormData(form);
    const comment = String(formData.get("comment") ?? "").trim();
    if (!comment) return;
    setSavingComment(true);
    try {
      await graphqlRequest("mutation CreateTaskComment($input: JSON!) { createTaskComment(input: $input) }", { input: {
        taskId: task.data.id,
        comment,
        from: profile.data.fullName,
      } });
      await invalidateTaskQueries();
      form.reset();
      toast.success("Comment added");
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to add comment."));
    } finally {
      setSavingComment(false);
    }
  }

  async function deleteTask() {
    if (!task.data || !canManage || deleting) return;
    if (!window.confirm("Delete this task? This action cannot be undone.")) return;
    setDeleting(true);
    try {
      await graphqlRequest("mutation DeleteTask($taskId: ID!) { deleteTask(taskId: $taskId) }", { taskId: task.data.id });
      await invalidateTaskQueries();
      toast.success("Task deleted");
      router.replace(`/tasks?projectId=${encodeURIComponent(projectId)}`);
    } catch (error: unknown) {
      toast.error(getApiErrorMessage(error, "Unable to delete task."));
    } finally {
      setDeleting(false);
    }
  }

  async function invalidateTaskQueries() {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: ["tasks", projectId] }),
      queryClient.invalidateQueries({ queryKey: ["task", params.taskId] }),
    ]);
  }

  const comments = [...(task.data?.comments ?? [])].sort(
    (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime(),
  );

  return (
    <>
      <div className="page-heading">
        <div>
          <Link className="muted-copy task-back-link" href={projectId ? `/tasks?projectId=${encodeURIComponent(projectId)}` : "/tasks"}>
            <ArrowLeft aria-hidden="true" size={14} /> Back to tasks
          </Link>
          <h1>{task.data?.taskTitle ?? "Task details"}</h1>
          <p>{project.data?.projectName ?? "Project task"}</p>
        </div>
        {canManage && (
          <button className="button button-danger" disabled={deleting} onClick={deleteTask} type="button">
            <Trash2 aria-hidden="true" size={15} /> {deleting ? "Deleting..." : "Delete task"}
          </button>
        )}
      </div>

      {task.isLoading && <TaskDetailSkeleton />}
      {task.isError && <p className="form-error" role="alert">{getApiErrorMessage(task.error, "Task details could not be loaded.")}</p>}
      {!task.isLoading && !task.isError && !task.data && (
        <div className="empty"><div><strong>Task not found</strong>Open a task from a project board, or choose a project where this task belongs.</div></div>
      )}
      {task.data && (
        <div className="task-details-grid">
          <section className="panel">
            <div className="panel-header">
              <h2>Task information</h2>
              <div className="task-state-badges">
                <span className="badge">{task.data.status}</span>
                <span className={`badge ${task.data.priority === "HIGH" ? "red" : task.data.priority === "MEDIUM" ? "yellow" : ""}`}>
                  {task.data.priority}
                </span>
              </div>
            </div>
            <p className="task-description">{task.data.description}</p>
            <div className="task-detail-meta">
              <div><span>Due date</span><strong>{new Date(task.data.dueDate).toLocaleString()}</strong></div>
              <div><span>Created</span><strong>{new Date(task.data.createdAt).toLocaleDateString()}</strong></div>
              <div><span>Project</span><strong>{project.data?.projectName ?? projectId}</strong></div>
            </div>
            <div className="task-detail-assignees">
              <h3>Assigned members</h3>
              {task.data.members.length ? task.data.members.map((memberId) => {
                const member = getMember(memberId);
                return (
                  <div className="task-assignee-row" key={memberId}>
                    <MemberAvatar member={member} />
                    <div><strong>{member?.fullName ?? "Project member"}</strong><span>{member?.email ?? ""}</span></div>
                  </div>
                );
              }) : <p className="muted-copy">This task is not assigned yet.</p>}
            </div>
          </section>

          {canEdit && (
            <section className="panel">
              <div className="panel-header"><h2>Update task</h2><span className="muted-copy">{canManage ? "Project manager" : "Assigned to you"}</span></div>
              <form className="form" onSubmit={updateTask}>
                <div className="field">
                  <label htmlFor="editTaskTitle">Title</label>
                  <input className="input" defaultValue={task.data.taskTitle} id="editTaskTitle" name="taskTitle" required />
                </div>
                <div className="field">
                  <label htmlFor="editTaskDescription">Description</label>
                  <textarea className="textarea" defaultValue={task.data.description} id="editTaskDescription" name="description" required rows={3} />
                </div>
                <div className="field">
                  <label htmlFor="editTaskDueDate">Due date</label>
                  <input className="input" defaultValue={toDateTimeLocal(task.data.dueDate)} id="editTaskDueDate" name="dueDate" required type="datetime-local" />
                </div>
                <div className="task-form-row">
                  <div className="field">
                    <label htmlFor="editTaskStatus">Status</label>
                    <select className="select" defaultValue={task.data.status} id="editTaskStatus" name="status">
                      {taskStatuses.map((status) => <option key={status} value={status}>{status}</option>)}
                    </select>
                  </div>
                  <div className="field">
                    <label htmlFor="editTaskPriority">Priority</label>
                    <select className="select" defaultValue={task.data.priority} id="editTaskPriority" name="priority">
                      {priorities.map((priority) => <option key={priority} value={priority}>{priority}</option>)}
                    </select>
                  </div>
                </div>
                <button className="button button-primary" disabled={savingTask} type="submit">
                  {savingTask ? "Saving..." : "Save changes"}
                </button>
              </form>
            </section>
          )}

          {canManage && (
            <section className="panel">
              <div className="panel-header"><h2>Manage assignment</h2></div>
              <form className="form" onSubmit={updateAssignees}>
                <div className="field">
                  <label htmlFor="taskAssignees">Project members</label>
                  <select
                    className="select task-member-select"
                    id="taskAssignees"
                    multiple
                    onChange={(event) => setAssigneeIds(Array.from(event.currentTarget.selectedOptions, (option) => option.value))}
                    value={assigneeIds}
                  >
                    {(members.data ?? []).map((member) => (
                      <option key={member.id} value={member.id}>{member.fullName} · {member.email}</option>
                    ))}
                  </select>
                  <span className="muted-copy">Only this project’s members can be assigned.</span>
                </div>
                {members.isError && <p className="form-error" role="alert">{getApiErrorMessage(members.error, "Members could not be loaded.")}</p>}
                <button className="button button-primary" disabled={savingAssignees || members.isLoading} type="submit">
                  {savingAssignees ? "Saving..." : "Save assignees"}
                </button>
              </form>
            </section>
          )}

          <section className="panel task-comments">
            <div className="panel-header"><h2>Comments</h2><span className="badge">{comments.length}</span></div>
            {comments.length ? comments.map((comment) => (
              <article className="task-comment" key={comment.id}>
                <div className="task-comment-heading"><strong>{comment.from}</strong><time dateTime={comment.createdAt}>{new Date(comment.createdAt).toLocaleString()}</time></div>
                <p>{comment.message}</p>
              </article>
            )) : <p className="muted-copy">No comments yet.</p>}
            {canComment ? (
              <form className="form task-comment-form" onSubmit={createComment}>
                <div className="field">
                  <label htmlFor="taskComment">Add a comment</label>
                  <textarea className="textarea" id="taskComment" maxLength={2000} name="comment" required rows={3} />
                </div>
                <button className="button button-primary" disabled={savingComment} type="submit">
                  {savingComment ? "Posting..." : "Post comment"}
                </button>
              </form>
            ) : <p className="muted-copy">Project members can comment on this task.</p>}
          </section>
        </div>
      )}
    </>
  );
}

function MemberAvatar({ member }: { member: ProjectMember | undefined }) {
  return member?.profilePic ? (
    <Image alt="" className="task-member-avatar" height={34} src={member.profilePic} unoptimized width={34} />
  ) : (
    <span aria-hidden="true" className="task-member-avatar task-member-initials">
      {member ? getMemberInitials(member.fullName) : "?"}
    </span>
  );
}

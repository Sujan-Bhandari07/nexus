import {
  Injectable,
  Logger,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  EmailNotificationEvent,
  IAssignTask,
  ICreateComment,
  ICreateTask,
  IDeleteTask,
  IGetAllTaskByProjectId,
  IUpdateTask,
  publishEmailNotification,
  success,
} from "@nexus/shared";
import { PrismaService } from "./prisma/prisma.service";
import { Inject } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

@Injectable()
export class AppService {
  private readonly logger = new Logger(AppService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject("PROJECT_SERVICE") private readonly projectClient: ClientProxy,
    @Inject("NOTIFICATION_SERVICE") private readonly notificationClient: ClientProxy,
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  async getPlatformTaskCount(actorId: string) {
    const profile = await firstValueFrom(this.authClient.send("getProfile", { id: actorId })) as { data?: { platformRole?: string } };
    if (profile?.data?.platformRole !== "SUPER_ADMIN") throw new ServiceUnavailableException("Super Admin access is required.");
    return { count: await this.prisma.task.count() };
  }

  private async getAuthorizedProject(projectId: string, actorId: string) {
    if (!actorId) throw new NotFoundException("Authenticated user is required.");
    const response = await firstValueFrom(this.projectClient.send("getProjectById", { projectId, actorId }));
    const project = response?.data;
    if (!project) throw new NotFoundException("Project not found.");
    const role = project.ownerId === actorId
      ? "PROJECT_OWNER"
      : ((project.memberRoles ?? {}) as Record<string, string>)[actorId] ?? null;
    return { project, role };
  }

  async createTask(data: ICreateTask) {
    const context = data as ICreateTask & { actorId?: string };
    const { role } = await this.getAuthorizedProject(data.projectId, context.actorId ?? "");
    if (!["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "")) {
      throw new ServiceUnavailableException("Task creation permission is required.");
    }
    const newTask = await this.prisma.task.create({
      data: {
        taskTitle: data.taskTitle,
        description: data.description,
        dueDate: new Date(data.dueDate),
        members: [],
        projectId: data.projectId,
        dependencies: data.dependencies ?? [],
        ...(data.priority ? { priority: data.priority } : {}),
        ...(data.status ? { status: data.status } : {}),
      },
    });

    if (!newTask) {
      throw new ServiceUnavailableException("Couldnot create new task.");
    }

    return success("Task created", newTask);
  }

  async assignTask(data: IAssignTask) {
    const context = data as IAssignTask & { actorId?: string };
    if (!context.actorId) throw new NotFoundException("Authenticated user is required.");
    const isTaskExist = await this.prisma.task.findUnique({
      where: {
        id: data.taskId,
      },
    });
    if (!isTaskExist) {
      throw new NotFoundException("Task not found.");
    }
    const { project, role } = await this.getAuthorizedProject(isTaskExist.projectId, context.actorId);
    if (!["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "")) {
      throw new ServiceUnavailableException("Task assignment permission is required.");
    }
    const invalidAssignees = data.membersId.filter((memberId) => !project.members.includes(memberId));
    if (invalidAssignees.length) {
      throw new NotFoundException("One or more assignees are not project members.");
    }

    const newlyAssigned = Array.from(
      new Set(data.membersId.filter((memberId) => !isTaskExist.members.includes(memberId))),
    );
    const updatedMembers = Array.from(new Set([...isTaskExist.members, ...newlyAssigned]));

    const updatedTask = await this.prisma.task.update({
      where: {
        id: data.taskId,
      },
      data: {
        members: updatedMembers,
      },
    });
    newlyAssigned.forEach((userId) => {
      this.notificationClient.emit("notification.create", {
        eventId: `task-assigned:${updatedTask.id}:${userId}:${updatedTask.updatedAt.toISOString()}`,
        userId,
        type: "TASK_ASSIGNED",
        title: "You were assigned a task",
        message: isTaskExist.taskTitle,
        data: { taskId: isTaskExist.id, projectId: isTaskExist.projectId },
      }).subscribe({ error: () => this.logger.warn(`Unable to publish task assignment notification for ${userId}.`) });
    });
    for (const recipientUserId of newlyAssigned) {
      this.publishEmail({
        eventId: `task-assigned:${updatedTask.id}:${recipientUserId}:${updatedTask.updatedAt.toISOString()}`,
        type: "TASK_ASSIGNED",
        recipientUserId,
        actorUserId: context.actorId,
        data: {
          taskTitle: updatedTask.taskTitle,
          projectName: project.projectName,
          taskId: updatedTask.id,
          projectId: project.id,
        },
      });
    }

    return success("Task assigned successfully.", updatedTask);
  }

  async updateTask(data: IUpdateTask) {
    const context = data as IUpdateTask & { actorId?: string };
    const existingTask = await this.prisma.task.findUnique({
      where: {
        id: data.taskId,
      },
    });

    if (!existingTask) {
      throw new NotFoundException("Task not found");
    }
    const { project, role } = await this.getAuthorizedProject(existingTask.projectId, context.actorId ?? "");
    const canManage = ["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "");
    const isAssignee = existingTask.members.includes(context.actorId ?? "");
    if (!canManage && !isAssignee) {
      throw new ServiceUnavailableException("Task update permission is required.");
    }
    const updatedData: Record<string, string | Date> = {};
    if (data.taskTitle) {
      updatedData.taskTitle = data.taskTitle;
    }

    if (data.description) {
      updatedData.description = data.description;
    }

    if (data.dueDate) {
      updatedData.dueDate = new Date(data.dueDate);
    }

    if (data.status) {
      updatedData.status = data.status;
    }

    if (data.priority) {
      updatedData.priority = data.priority;
    }

    const updatedTask = await this.prisma.task.update({
      where: {
        id: data.taskId,
      },
      data: updatedData,
    });
    const changedFields = Object.keys(updatedData);
    if (changedFields.length > 0) {
      for (const recipientUserId of existingTask.members) {
        if (recipientUserId === context.actorId) continue;
        this.notificationClient.emit("notification.create", {
          eventId: `task-updated:${updatedTask.id}:${recipientUserId}:${updatedTask.updatedAt.toISOString()}`,
          userId: recipientUserId,
          type: data.dueDate && existingTask.dueDate?.toISOString() !== updatedTask.dueDate?.toISOString() ? "TASK_DEADLINE_UPDATED" : "TASK_UPDATED",
          title: data.dueDate && existingTask.dueDate?.toISOString() !== updatedTask.dueDate?.toISOString() ? "Task deadline updated" : "Task details updated",
          message: `${updatedTask.taskTitle}: ${changedFields.join(", ")}`,
          data: { taskId: updatedTask.id, projectId: project.id },
        }).subscribe({ error: () => this.logger.warn(`Unable to publish task update notification for ${recipientUserId}.`) });
        this.publishEmail({
          eventId: `task-updated:${updatedTask.id}:${updatedTask.updatedAt.toISOString()}:${recipientUserId}`,
          type: "TASK_UPDATED",
          recipientUserId,
          actorUserId: context.actorId,
          data: {
            taskTitle: updatedTask.taskTitle,
            projectName: project.projectName,
            status: data.dueDate ? `deadline ${updatedTask.dueDate.toLocaleDateString()}` : data.status ? String(updatedTask.status) : changedFields.join(", "),
            taskId: updatedTask.id,
            projectId: project.id,
          },
        });
      }
    }

    return success("Task updated successfully.", updatedTask);
  }

  async deleteTask(data:IDeleteTask){
    const context = data as IDeleteTask & { actorId?: string };
    const existing = await this.prisma.task.findUnique({ where: { id: data.taskId } });
    if (!existing) throw new NotFoundException("Task not found.");
    const { role } = await this.getAuthorizedProject(existing.projectId, context.actorId ?? "");
    if (!["PROJECT_OWNER", "PROJECT_ADMIN", "PROJECT_MANAGER"].includes(role ?? "")) {
      throw new ServiceUnavailableException("Task deletion permission is required.");
    }
    const deletedTask = await this.prisma.task.delete({
      where:{

        id:data.taskId
      }
    })
  
  if(!deletedTask){
    throw new ServiceUnavailableException("Could not delete task.");
  }

  return success("Task deleted successfully.")
  }

  async getAllTaskByProjectId(data:IGetAllTaskByProjectId & { actorId: string }) {
    await this.getAuthorizedProject(data.projectId, data.actorId);

    const tasks = await this.prisma.task.findMany({
      where:{
        projectId:data.projectId
        
      },
      include:{
        comments:true
      }
     
    })
    if(!tasks){
      throw new NotFoundException("Tasks not found");
    }

    return success("Tasks found.", tasks);

  }

  async createComment(data:ICreateComment){
    const context = data as ICreateComment & { actorId?: string };
    const task = await this.prisma.task.findUnique({ where: { id: data.taskId } });
    if (!task) throw new NotFoundException("Task not found.");
    const { project } = await this.getAuthorizedProject(task.projectId, context.actorId ?? "");
    if (!project.members.includes(context.actorId)) {
      throw new ServiceUnavailableException("Project membership is required.");
    }
    const newComment = await this.prisma.comment.create({
      data:{
        from:data.from,
        message:data.comment,
        to:data.taskId,
        task:{
          connect:{
            id:data.taskId
          }
        }
      }
    })

    if(!newComment){
      throw new ServiceUnavailableException("Couldnot send comment.")
    }
    return success("Commented",newComment)

  }

  private publishEmail(event: EmailNotificationEvent): void {
    publishEmailNotification(this.notificationClient, this.logger, event);
  }

}

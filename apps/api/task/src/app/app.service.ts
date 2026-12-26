import {
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import { IAssignTask, ICreateComment, ICreateTask, IDeleteTask, IGetAllTaskByProjectId, IUpdateTask, success } from "@nexus/shared";
import { PrismaService } from "./prisma/prisma.service";

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService) {}

  async createTask(data: ICreateTask) {
    const newTask = await this.prisma.task.create({
      data,
    });

    if (!newTask) {
      throw new ServiceUnavailableException("Couldnot create new task.");
    }

    return success("Task created", newTask);
  }

  async assignTask(data: IAssignTask) {
    const isTaskExist = await this.prisma.task.findUnique({
      where: {
        id: data.taskId,
      },
    });
    if (!isTaskExist) {
      throw new NotFoundException("Task not found.");
    }

    const updatedMembers = [...isTaskExist.members, ...data.membersId];

    const updatedTask = await this.prisma.task.update({
      where: {
        id: data.taskId,
      },
      data: {
        members: updatedMembers,
      },
    });

    return success("Task assigned successfully.", updatedTask);
  }

  async updateTask(data: IUpdateTask) {
    const existingTask = await this.prisma.task.findUnique({
      where: {
        id: data.taskId,
      },
    });

    if (!existingTask) {
      throw new NotFoundException("Task not found");
    }
    let updatedData: Record<string, string | null>;
    if (data.taskTitle) {
      updatedData.taskTitle = data.taskTitle;
    }

    if (data.description) {
      updatedData.description = data.description;
    }

    if (data.dueDate) {
      updatedData.dueDate = data.dueDate;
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

    return success("Task updated successfully.", updatedTask);
  }

  async deleteTask(data:IDeleteTask){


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

  async getAllTaskByProjectId(data:IGetAllTaskByProjectId) {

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

    return success("Task]s found.")

  }

  async createComment(data:ICreateComment){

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

  















}

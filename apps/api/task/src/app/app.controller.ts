import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  AssignTaskDto,
  CreateCommentDto,
  CreateTaskDto,
  DeleteTaskDto,
  GetAllTaskByProjectId,
  UpdateTaskDto,
} from '@nexus/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly taskService: AppService) {}

  @MessagePattern("createTask")
  createTask(@Payload() data: CreateTaskDto) {
    return this.taskService.createTask(data);
  }

  @MessagePattern("task.admin.count")
  platformTaskCount(@Payload() data: { actorId: string }) {
    return this.taskService.getPlatformTaskCount(data.actorId);
  }

  @MessagePattern("assignTask")
  assignTask(@Payload() data: AssignTaskDto) {
    return this.taskService.assignTask(data);
  }

  @MessagePattern("updateTask")
  updateTask(@Payload() data: UpdateTaskDto) {
    return this.taskService.updateTask(data);
  }

  @MessagePattern("deleteTask")
  deleteTask(@Payload() data: DeleteTaskDto) {
    return this.taskService.deleteTask(data);
  }

  @MessagePattern("getAllTaskByProjectId")
  getAllTaskByProjectId(@Payload() data: GetAllTaskByProjectId & { actorId: string }) {
    return this.taskService.getAllTaskByProjectId(data);
  }

  @MessagePattern("createComment")
  createComment(@Payload() data: CreateCommentDto) {
    return this.taskService.createComment(data);
  }
}

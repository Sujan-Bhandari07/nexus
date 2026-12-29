import { Body, Controller, Get, Inject, Post, Query, Req, UseGuards } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiCookieAuth, ApiTags } from "@nestjs/swagger";
import {
  AssignTaskDto,
  CreateCommentDto,
  CreateTaskDto,
  DeleteTaskDto,
  GetAllTaskByProjectId,
  UpdateTaskDto,
} from "@nexus/shared";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";

@ApiTags("task")
@ApiCookieAuth()
@UseGuards(AuthGuard)
@Controller("task")
export class TaskController {
  constructor(@Inject("TASK_SERVICE") private readonly taskClient: ClientProxy) {}

  @Post("createTask")
  createTask(@Body() data: CreateTaskDto, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("createTask", { ...data, actorId: req.user }));
  }

  @Post("assignTask")
  assignTask(@Body() data: AssignTaskDto, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("assignTask", { ...data, actorId: req.user }));
  }

  @Post("updateTask")
  updateTask(@Body() data: UpdateTaskDto, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("updateTask", { ...data, actorId: req.user }));
  }

  @Post("deleteTask")
  deleteTask(@Body() data: DeleteTaskDto, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("deleteTask", { ...data, actorId: req.user }));
  }

  @Get("getAllTaskByProjectId")
  getAllTaskByProjectId(@Query("projectId") projectId: string, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("getAllTaskByProjectId", { projectId, actorId: req.user } as GetAllTaskByProjectId & { actorId: string }));
  }

  @Post("createComment")
  createComment(@Body() data: CreateCommentDto, @Req() req: IAuthReq) {
    return firstValueFrom(this.taskClient.send("createComment", { ...data, actorId: req.user }));
  }
}

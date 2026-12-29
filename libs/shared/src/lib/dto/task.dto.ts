import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
  IsArray,
  IsDateString,
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
} from "class-validator";
import {
  EPriority,
  EStatus,
  IAssignTask,
  ICreateComment,
  ICreateTask,
  IDeleteTask,

  IGetAllTaskByProjectId,
  IUpdateTask,
} from "../interface/task.interface";

export class CreateTaskDto implements ICreateTask {
  @ApiProperty({ example: "Organize lectures." })
  @IsDefined({ message: "Task title  is required." })
  @IsString({ message: "Task title  must be string." })
  @IsNotEmpty({ message: "Task title  cannot be empty." })
  taskTitle!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Project ID is required." })
  @IsUUID("4", { message: "Project ID must be a valid UUID." })
  projectId!: string;

  @ApiProperty({ example: ["task-id-1", "task-id-2"] })
  @IsOptional()
  @IsArray({ message: "Dependencies must be an array." })
  @IsString({ each: true, message: "Each dependency must be a string." })
  dependencies!: string[];

  @ApiProperty({ example: "Organize lectures." })
  @IsDefined({ message: "Description is required." })
  @IsString({ message: "Description must be a string." })
  @IsNotEmpty({ message: "Description cannot be empty." })
  description!: string;

  @ApiProperty({
    example: "2026-12-25T10:00:00.000Z",
    description: "Task due date and time",
  })
  @IsDefined({ message: "Due date is required." })
  @IsDateString(
    {},
    {
      message: "Due date must be a valid ISO date string.",
    },
  )
  dueDate!: string;

  @ApiPropertyOptional({ enum: EPriority, example: EPriority.MEDIUM })
  @IsOptional()
  @IsEnum(EPriority, { message: "Invalid task priority." })
  priority?: EPriority;

  @ApiPropertyOptional({ enum: EStatus, example: EStatus.PROGRESS })
  @IsOptional()
  @IsEnum(EStatus, { message: "Invalid task status." })
  status?: EStatus;
}

export class AssignTaskDto implements IAssignTask {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Task ID is required." })
  @IsUUID("4", { message: "Task ID must be a valid UUID." })
  taskId!: string;

  @ApiProperty({ example: ["user-uuid-1", "user-uuid-2"] })
  @IsDefined({ message: "Members ID is required." })
  @IsArray({ message: "Members ID must be an array." })
  @IsString({ each: true, message: "Each member ID must be a string." })
  membersId!: string[];
}

export class UpdateTaskDto implements IUpdateTask {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Task ID is required." })
  @IsUUID("4", { message: "Task ID must be a valid UUID." })
  taskId!: string;

  @ApiProperty({ example: "Organize lectures." })
  @IsDefined({ message: "Task title is required." })
  @IsString({ message: "Task title must be a string." })
  @IsNotEmpty({ message: "Task title cannot be empty." })
  taskTitle!: string;

  @ApiProperty({ example: "Organize lectures." })
  @IsDefined({ message: "Description is required." })
  @IsString({ message: "Description must be a string." })
  @IsNotEmpty({ message: "Description cannot be empty." })
  description!: string;

  @ApiProperty({ enum: EStatus, example: EStatus.PROGRESS })
  @IsDefined({ message: "Status is required." })
  @IsEnum(EStatus, { message: "Invalid task status." })
  status!: EStatus;

  @ApiProperty({ enum: EPriority, example: EPriority.HIGH })
  @IsDefined({ message: "Priority is required." })
  @IsEnum(EPriority, { message: "Invalid task priority." })
  priority!: EPriority;

  @ApiProperty({ example: "2026-12-25T10:00:00.000Z" })
  @IsDefined({ message: "Due date is required." })
  @IsDateString({}, { message: "Due date must be a valid ISO date string." })
  dueDate!: string;
}

export class DeleteTaskDto implements IDeleteTask {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Task ID is required." })
  @IsUUID("4", { message: "Task ID must be a valid UUID." })
  taskId!: string;
}

export class GetAllTaskByProjectId implements IGetAllTaskByProjectId{

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Project ID is required." })
  @IsUUID("4", { message: "Project ID must be a valid UUID." })
  projectId!: string;
}


export class CreateCommentDto implements ICreateComment{
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsDefined({ message: "Task ID is required." })
  @IsUUID("4", { message: "Task ID must be a valid UUID." })
  taskId!: string;

  @ApiProperty({ example: "Organize lectures properly." })
  @IsDefined({ message: "Comment is required." })
  @IsString({ message: "Comment must be a string." })
  @IsNotEmpty({ message: "Comment cannot be empty." })
  comment!: string;

  @ApiProperty({ example: "John Doe." })
  @IsDefined({ message: "Commenter name  is required." })
  @IsString({ message: "Commenter name  must be a string." })
  @IsNotEmpty({ message: "Commenter name  cannot be empty." })
  from!: string;
}





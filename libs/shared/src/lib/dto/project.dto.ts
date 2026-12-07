import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { ICreateProject, IGetAllProjectByOrganization, IGetProjectById, IGetProjectMembers, IUpdateProject, Priority, Status } from "../interface/project.interface";
import { Type } from "class-transformer";
import {
  IsDate,
  IsDateString,
  IsDefined,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  ValidateNested,
} from "class-validator";
class Organization {
  @ApiProperty({ example: "Sutra" })
  @IsDefined({ message: "Organization name  is required." })
  @IsString({ message: "Organization name  must be string." })
  @IsNotEmpty({ message: "Organization name  cannot be empty." })
  organizationName!: string;

  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Value must be uuid." })
  @IsDefined({ message: "Organization Id  is required" })
  @IsNotEmpty({ message: "Organization Id  cannot be empty." })
  organizationId!: string;
}

export class CreateProjectDto implements ICreateProject {
  @ApiProperty({ example: "Gothalo Ai" })
  @IsDefined({ message: "Project name  is required." })
  @IsString({ message: "Project name  must be string." })
  @IsNotEmpty({ message: "Project name  cannot be empty." })
  projectName!: string;


@ApiProperty({ enum: Status, example: Status.ACTIVE })
@IsDefined({ message: "Status is required." })
@IsEnum(Status, { message: "Invalid project status." })
status!: Status;

@ApiProperty({ enum: Priority, example: Priority.MEDIUM })
@IsDefined({ message: "Priority is required." })
@IsEnum(Priority, { message: "Invalid project priority." })
priority!: Priority;


  @ApiProperty({
    example: "2027-02-15T00:00:00.000Z",
    type: Date,
  })
  @IsDefined({ message: "Deadline is required." })
  @Type(() => Date)
@IsDateString({}, { message: "Deadline must be a valid date." })

  deadLine!: Date;

  @ApiProperty({ example: "Gothalo Ai is the multi agent .." })
  @IsDefined({ message: "Project description  is required." })
  @IsString({ message: "Project description  must be string." })
  @IsNotEmpty({ message: "Project description  cannot be empty." })
  description!: string;

  @ApiProperty({ type: Organization })
  @IsDefined()
  @ValidateNested()
  @Type(() => Organization)
  organization!: Organization;
}

export class GetProjectByIdDto implements IGetProjectById{
   @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Project Id must be uuid." })
  @IsDefined({ message: "Project Id  is required" })
  @IsNotEmpty({ message: "Project Id  cannot be empty." })
  projectId!: string;
}

export class GetAllProjectByOrganizationDto implements IGetAllProjectByOrganization{
   @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Organization Id must be uuid." })
  @IsDefined({ message: "Organization Id  is required" })
  @IsNotEmpty({ message: "Organization Id  cannot be empty." })
  organizationId!: string;
}


export class UpdateProjectDto implements IUpdateProject{
 @ApiProperty({ example: "uuid-project-id" })
@IsDefined({ message: "Project ID is required." })
@IsUUID("4", { message: "Project ID must be a valid UUID." })
projectId!: string;

@ApiPropertyOptional({ example: "Gothalo AI" })
@IsOptional()
@IsString({ message: "Project name must be a string." })
@IsNotEmpty({ message: "Project name cannot be empty." })
projectName?: string;

@ApiPropertyOptional({ enum: Priority, example: Priority.MEDIUM })
@IsOptional()
@IsEnum(Priority, { message: "Invalid project priority." })
priority?: Priority;

@ApiPropertyOptional({ enum: Status, example: Status.ACTIVE })
@IsOptional()
@IsEnum(Status, { message: "Invalid project status." })
status?: Status;

@ApiPropertyOptional({ example: "2027-02-15T00:00:00.000Z", type: String, format: "date-time" })
@IsOptional()
@IsDateString({}, { message: "Deadline must be a valid date." })
deadLine?: Date;

@ApiPropertyOptional({ example: "AI-powered team management platform." })
@IsOptional()
@IsString({ message: "Description must be a string." })
@IsNotEmpty({ message: "Description cannot be empty." })
description?: string;

}


export class GetProjectMembersDto implements IGetProjectMembers{
  @ApiProperty({ example: "uuid-project-id" })
@IsDefined({ message: "Project ID is required." })
@IsUUID("4", { message: "Project ID must be a valid UUID." })
  projectId!: string;
}






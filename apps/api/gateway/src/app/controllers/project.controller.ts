import { Body, Controller, Get, Inject, Param, Post } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateProjectDto, GetAllProjectByOrganizationDto, GetProjectByIdDto, UpdateProjectDto } from '@nexus/shared';
import { firstValueFrom } from 'rxjs';

@ApiTags("project")
@Controller("project")
export class ProjectController {
  constructor(@Inject("PROJECT_SERVICE") private readonly projectClient:ClientProxy) {}

  @ApiOperation({ summary: "Create a new project" })
@ApiBody({ type: CreateProjectDto })
@ApiResponse({ status: 201, description: "Project created successfully." })
@ApiResponse({ status: 400, description: "Invalid project data." })
@ApiResponse({ status: 500, description: "Internal server error." })
  @Post("createProject")
  createProject(
    @Body() data:CreateProjectDto
  ) {
    return firstValueFrom(
      this.projectClient.send("createProject", data),
    );
  }



@ApiOperation({ summary: "Get project by ID" })
@ApiParam({ name: "projectId", description: "Project UUID" })
@ApiResponse({ status: 200, description: "Project found successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
  @Get("getProjectById")
  getProjectById(
    @Param() data:GetProjectByIdDto
  ) {
    return firstValueFrom(
      this.projectClient.send("getProjectById", data),
    );
  }



@ApiOperation({ summary: "Get all projects belonging to an organization" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Projects retrieved successfully." })
@ApiResponse({ status: 404, description: "Projects not found." })
  @Get("getAllProjectByOrganization")
  getAllProjectByOrganization(
    @Param() data:GetAllProjectByOrganizationDto
  ) {
    return firstValueFrom(
      this.projectClient.send("getAllProjectByOrganization", data),
    );
  }


  @ApiOperation({ summary: "Update an existing project" })
@ApiBody({ type: UpdateProjectDto })
@ApiResponse({ status: 200, description: "Project updated successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
@ApiResponse({ status: 503, description: "Service unavailable." })
  @Post("updateProject")
  updateProject(
    @Body() data:UpdateProjectDto
  ) {
    return firstValueFrom(
      this.projectClient.send("updateProject", data),
    );
  }



  @ApiOperation({ summary: "Get all members of a project" })
@ApiParam({ name: "projectId", description: "Project UUID" })
@ApiResponse({ status: 200, description: "Project members retrieved successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
@ApiResponse({ status: 503, description: "Service unavailable." })
  @Get("getProjectMembers")
  getProjectMembers(
    @Param() data:UpdateProjectDto
  ) {
    return firstValueFrom(
      this.projectClient.send("getProjectMembers", data),
    );
  }




}


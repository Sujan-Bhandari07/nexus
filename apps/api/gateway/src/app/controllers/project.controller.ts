import { Body, Controller, Get, Inject, Post, Query, Req, UseGuards } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CreateProjectDto, GetAllProjectByOrganizationDto, GetProjectByIdDto, UpdateProjectDto } from '@nexus/shared';
import { firstValueFrom } from 'rxjs';
import { AuthGuard, IAuthReq } from '../guards/auth.guard';

@ApiTags("project")
@UseGuards(AuthGuard)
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
    @Body() data:CreateProjectDto,
    @Req() req:IAuthReq,
  ) {
    return firstValueFrom(
      this.projectClient.send("createProject", { ...data, actorId: req.user }),
    );
  }



@ApiOperation({ summary: "Get project by ID" })
@ApiParam({ name: "projectId", description: "Project UUID" })
@ApiResponse({ status: 200, description: "Project found successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
  @Get("getProjectById")
  getProjectById(
    @Query("projectId") projectId:string,
    @Req() req:IAuthReq,
  ) {
    return firstValueFrom(
      this.projectClient.send("getProjectById", { projectId, actorId: req.user } as GetProjectByIdDto),
    );
  }



@ApiOperation({ summary: "Get all projects belonging to an organization" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Projects retrieved successfully." })
@ApiResponse({ status: 404, description: "Projects not found." })
  @Get("getAllProjectByOrganization")
  getAllProjectByOrganization(
    @Query("organizationId") organizationId:string,
    @Req() req:IAuthReq,
  ) {
    return firstValueFrom(
      this.projectClient.send("getAllProjectByOrganization", { organizationId, actorId: req.user } as GetAllProjectByOrganizationDto),
    );
  }


  @ApiOperation({ summary: "Update an existing project" })
@ApiBody({ type: UpdateProjectDto })
@ApiResponse({ status: 200, description: "Project updated successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
@ApiResponse({ status: 503, description: "Service unavailable." })
  @Post("updateProject")
  updateProject(
    @Body() data:UpdateProjectDto,
    @Req() req:IAuthReq,
  ) {
    return firstValueFrom(
      this.projectClient.send("updateProject", { ...data, actorId: req.user }),
    );
  }



  @ApiOperation({ summary: "Get all members of a project" })
@ApiParam({ name: "projectId", description: "Project UUID" })
@ApiResponse({ status: 200, description: "Project members retrieved successfully." })
@ApiResponse({ status: 404, description: "Project not found." })
@ApiResponse({ status: 503, description: "Service unavailable." })
  @Get("getProjectMembers")
  getProjectMembers(
    @Query("projectId") projectId:string,
    @Req() req:IAuthReq,
  ) {
    return firstValueFrom(
      this.projectClient.send("getProjectMembers", { projectId, actorId: req.user }),
    );
  }




}


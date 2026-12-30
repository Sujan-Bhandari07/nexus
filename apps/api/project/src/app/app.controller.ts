import { Controller } from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import { CreateProjectDto, GetAllProjectByOrganizationDto, GetProjectByIdDto, GetProjectMembersDto, UpdateProjectDto } from '@nexus/shared';
import { AppService } from './app.service';

@Controller()
export class AppController {
  constructor(private readonly projectService: AppService) {}


  @MessagePattern("createProject")
   createProject(data:CreateProjectDto){
    return this.projectService.createProject(data)

  }

   @MessagePattern("getProjectById")
   getProjectById(data:GetProjectByIdDto){
    return this.projectService.getProjectById(data)

  }

  @MessagePattern("project.admin.count")
  platformProjectCount(data: { actorId: string }) {
    return this.projectService.getPlatformProjectCount(data.actorId);
  }

   @MessagePattern("getAllProjectByOrganization")
   getAllProjectByOrganization(
    data: GetAllProjectByOrganizationDto & { actorId: string },
  ) {
    return this.projectService.getAllProjectByOrganization(data)

  }

   @MessagePattern("updateProject")
   updateProject(data:UpdateProjectDto){
    return this.projectService.updateProject(data)

  }
  

  @MessagePattern("getProjectMembers")
  getProjectMembers(data:GetProjectMembersDto & { actorId: string }){
    return this.projectService.getProjectMembers(data)

  }
  @MessagePattern("deleteProject")
  deleteProject(data: { projectId: string; actorId: string }) {
    return this.projectService.deleteProject(data);
  }

  @MessagePattern("addProjectMember")
  addProjectMember(data: { projectId: string; actorId: string; memberId: string; role?: string }) {
    return this.projectService.addProjectMember(data);
  }

  @MessagePattern("addProjectMembers")
  addProjectMembers(data: { projectId: string; actorId: string; members: Array<{ memberId: string; role?: string }> }) {
    return this.projectService.addProjectMembers(data);
  }

  @MessagePattern("updateProjectMemberRole")
  updateProjectMemberRole(data: { projectId: string; actorId: string; memberId: string; role: string }) {
    return this.projectService.updateProjectMemberRole(data);
  }

  @MessagePattern("removeProjectMember")
  removeProjectMember(data: { projectId: string; actorId: string; memberId: string }) {
    return this.projectService.removeProjectMember(data);
  }
  






 
}

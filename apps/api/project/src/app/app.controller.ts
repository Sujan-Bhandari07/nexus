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

   @MessagePattern("getAllProjectByOrganization")
   getAllProjectByOrganization(data:GetAllProjectByOrganizationDto){
    return this.projectService.getAllProjectByOrganization(data)

  }

   @MessagePattern("updateProject")
   updateProject(data:UpdateProjectDto){
    return this.projectService.updateProject(data)

  }
  

  @MessagePattern("getProjectMembers")
   getProjectMembers(data:GetProjectMembersDto){
    return this.projectService.getProjectMembers(data)

  }
  






 
}

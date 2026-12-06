import {
  Inject,
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from "@nestjs/common";
import {
  ICreateProject,
  IGetAllProjectByOrganization,
  IGetProjectById,
  IGetProjectMembers,
  IUpdateProject,
  success,
} from "@nexus/shared";
import { PrismaService } from "./prisma/prisma.service";
import { ClientProxy } from "@nestjs/microservices";
import { firstValueFrom } from "rxjs";

@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService,
    @Inject("AUTH_SERVICE") private readonly authClient:ClientProxy 
  ) {}

  async createProject(data: ICreateProject) {
    const { projectName, description, deadLine, organization } = data;
    const newProject = await this.prisma.project.create({
      data: {
        projectName,
        description,
        deadLine,
        organization,
      },
    });
    if (!newProject) {
      throw new InternalServerErrorException("Something went wrong.");
    }
    return success("Project created successfully");
  }

  async getAllProjectByOrganization(data: IGetAllProjectByOrganization) {
    const projectsOfOrganization = await this.prisma.project.findMany({
      where: {
        organization: {
          path: ["organizationId"],
          equals: data.organizationId,
        },
      },
    });

    if (!projectsOfOrganization) {
      throw new NotFoundException("Projects not found");
    }

    return success("Projects found.", projectsOfOrganization);
  }

  async getProjectById(data: IGetProjectById) {
    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });

    if (!project) {
      throw new NotFoundException("Project not found");
    }

    return success("Project found .", project);
  }

  async updateProject(data: IUpdateProject) {
    const project = await this.prisma.project.findUnique({
      where: {
        id: data.projectId,
      },
    });
    if (!project) {
      throw new NotFoundException("Project not found.");
    }
    const updatedPayload: Record<string, string | Date> = {};
    if (data.projectName) {
      updatedPayload.projectName = data.projectName;
    }
    if (data.deadLine) {
      updatedPayload.deadLine = data.deadLine;
    }
    if (data.description) {
      updatedPayload.description = data.description;
    }

    if (data.status) {
      updatedPayload.status = data.status;
    }

    if (data.priority) {
      updatedPayload.priority = data.priority;
    }

    const updatedProject = await this.prisma.project.update({
      where: {
        id: data.projectId,
      },
      data: updatedPayload,
    });
    if (!updatedPayload) {
      throw new ServiceUnavailableException("Pls try again.");
    }
    return success("Project updated successfully.", updatedProject);
  }

  async getProjectMembers(data:IGetProjectMembers){
const project = await this.prisma.project.findUnique({
  where:{
    id:data.projectId
  },
  select:{
    members:true
  }
})
if(!project){
  throw new NotFoundException("Project not found.")
}
if(project.members.length<1){
  return success("No members.",[])
}
const members = firstValueFrom(this.authClient.send("get_members_project",{
  membersIds:project.members
}))
if(!members){
  throw new ServiceUnavailableException("Pls try again.")
}

return success("Members of a project.",members)


  }
}

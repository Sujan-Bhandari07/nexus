import { ConflictException, Injectable, InternalServerErrorException, NotFoundException } from "@nestjs/common";
import { PrismaService } from "./prisma/prisma.service";
import { ICreateOrganization, IDeleteOrganizationById, IGetOrganizationById, ISuspendOrganizationById, success } from "@nexus/shared";
import {MediaClient} from "@nexus/medias"


@Injectable()
export class AppService {
  constructor(private readonly prisma: PrismaService,
    private readonly media:MediaClient
  ) {}

  async createOrganization(data: ICreateOrganization) {
    const {
      logo,
      organizationEmail,
      organizationName,
      description,
      slogan,
      admin,
    } = data;
    const existingOrganizartion = await this.prisma.organization.findUnique({
      where: {
        organizationEmail,
      },
    });
    if (existingOrganizartion) {
      throw new ConflictException(
        "Organization already exist with same email id.Pls provide another email.",
      );
    }
    const logoURl = await this.media.upload(logo,"logo")
    if(!logoURl){
      throw new InternalServerErrorException("Something went wrong with media service.")
    }
    const newOrganization =await this.prisma.organization.create({
      data:{
        organizationEmail,organizationName,admin,description,slogan,logo:logoURl.url
      }
    })
    if(!newOrganization){
      throw new InternalServerErrorException("Couldnot create Organization.Pls try again.")
    }
   return success("Organization created successfully.",newOrganization)


  }

  async getOrganizationById(data:IGetOrganizationById){
    const organization = await this.prisma.organization.findUnique({
      where:{
        id:data.organizationId
      }
    })
    if(!organization){
      throw new  NotFoundException("Organization not found")
    }
    return success("Organization found",organization)

  }

  async getAllOrganization(){
    const organizations = await this.prisma.organization.findMany()
    if(!organizations || organizations.length ===0){
      success("No organization found")
    }
    success("Organizations found.",organizations)
  }

  async toggleSuspendOrganization(data:ISuspendOrganizationById){
    const organization = await this.prisma.organization.update({
      where:{
        id:data.organizationId
      },
      data:{
        isSuspended:data.value
      }
    })
    if(!organization){
      throw new InternalServerErrorException("Something went wrong.")
    }


    return success(data.value ? "Organization suspended successfully.":"Organization unsuspended successfully.",organization)

  }

  async deleteOrganization(data:IDeleteOrganizationById){

    const organization = await this.prisma.organization.update({
      where:{
        id:data.organizationId
      },

      data:{
        isDeleted:true
      }
    })

    if(!organization){
      throw new InternalServerErrorException("Something went wrong.")
    }
    return success("Organization deleted successfully.")

  }


}

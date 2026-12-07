import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Param,
  Post,

  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { DeleteOrganizationByIdDto, GCreateOrganizationDto,SCreateOrganizationDto, GetOrganizationByIdDto, GUpdateOrganizationLogoDto, ToggleSuspendOrganizationByIdDto, UpdateOrganizationAdminDto, UpdateOrganizationDto } from "@nexus/shared";
import { firstValueFrom } from "rxjs";

@ApiTags("organization")
@Controller("organization")
export class OrganizationController {
  constructor(
    @Inject("ORGANIZATION_SERVICE")
    private readonly organizationClient: ClientProxy) {}


    @ApiOperation({ summary: "Create a new organization" })
@ApiConsumes("multipart/form-data")
@ApiBody({ type: SCreateOrganizationDto })
@ApiResponse({ status: 201, description: "Organization created successfully." })
@ApiResponse({ status: 409, description: "Organization already exists." })
@ApiResponse({ status: 500, description: "Media service or server error." })
  @Post("createOrganization")
  @UseInterceptors(
    FileInterceptor("logo", {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) =>
        file.mimetype.startsWith("image/")
          ? cb(null, true)
          : cb(new BadRequestException("Only image files are allowed"), false),
    }),
  )
  createOrganization(
    @Body() data: GCreateOrganizationDto,
    @UploadedFile() file: Express.Multer.File,
  ) {
    const buffer = file.buffer.toString("base64");

    return firstValueFrom(
      this.organizationClient.send("createOrganization", {
        ...data,
        logo: buffer,
      }),
    );
  }

  @ApiOperation({ summary: "Get organization by ID" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Organization found successfully." })
@ApiResponse({ status: 404, description: "Organization not found." })
  @Get("getOrganizationById")
  getOrganizationById(@Param() data: GetOrganizationByIdDto) {
    return firstValueFrom(
      this.organizationClient.send("getOrganizationById", data),
    );
  }
@ApiOperation({ summary: "Get all organizations" })
@ApiResponse({ status: 200, description: "Organizations retrieved successfully." })
@ApiResponse({ status: 404, description: "No organizations found." })
  @Get("getAllOrganization")
  getAllOrganization() {
    return firstValueFrom(
      this.organizationClient.send("getAllOrganization", {}),
    );
  }


  @ApiOperation({ summary: "Suspend or unsuspend an organization" })
@ApiBody({ type: ToggleSuspendOrganizationByIdDto })
@ApiResponse({ status: 200, description: "Organization suspension status updated." })
@ApiResponse({ status: 404, description: "Organization not found." })
   @Post("toggleSuspendOrganization")
  toggleSuspendOrganization(
    @Body() data:ToggleSuspendOrganizationByIdDto
  ) {
    return firstValueFrom(
      this.organizationClient.send("toggleSuspendOrganization", data),
    );
  }


  @ApiOperation({ summary: "Soft delete an organization" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Organization deleted successfully." })
@ApiResponse({ status: 404, description: "Organization not found." })
   @Post("deleteOrganization")
  deleteOrganization(
    @Param() data:DeleteOrganizationByIdDto
  ) {
    return firstValueFrom(
      this.organizationClient.send("deleteOrganization", data),
    );
  }



   @Post("updateOrganization")
  updateOrganization(
    @Body() data:UpdateOrganizationDto
  ) {
    return firstValueFrom(
      this.organizationClient.send("updateOrganization", data),
    );
  }


   @Post("updateOrganizationLogo")
    @UseInterceptors(
    FileInterceptor("logo", {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) =>
        file.mimetype.startsWith("image/")
          ? cb(null, true)
          : cb(new BadRequestException("Only image files are allowed"), false),
    }),
  )

  updateOrganizationLogo(
    @Param("organizationId") data:GUpdateOrganizationLogoDto,
    @UploadedFile() file:Express.Multer.File
  ) {
      const buffer =  file.buffer.toString("base64")

    return firstValueFrom(
      this.organizationClient.send("updateOrganizationLogo", {...data,logo:buffer}),
    );
  }

   @Post("updateAdmin")
  updateAdmin(
    @Body() data:UpdateOrganizationAdminDto
  ) {
    return firstValueFrom(
      this.organizationClient.send("updateAdmin", data),
    );
  }






  
}

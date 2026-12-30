import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Query,
  Post,
  UsePipes,
  ValidationPipe,
  ServiceUnavailableException,

  UploadedFile,
  UseInterceptors,
} from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { FileInterceptor } from "@nestjs/platform-express";
import { ApiBody, ApiConsumes, ApiOperation, ApiParam, ApiResponse, ApiTags } from "@nestjs/swagger";
import { DeleteOrganizationByIdDto, GCreateOrganizationDto,SCreateOrganizationDto, GetOrganizationByIdDto, GUpdateOrganizationLogoDto, RespondInvitationDto, ToggleSuspendOrganizationByIdDto, UpdateOrganizationAdminDto, UpdateOrganizationDto } from "@nexus/shared";
import { firstValueFrom, TimeoutError, timeout } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";
import { Req, UseGuards } from "@nestjs/common";
import { SuperAdminGuard } from "../guards/super-admin.guard";

@ApiTags("organization")
@UseGuards(AuthGuard)
@Controller("organization")
export class OrganizationController {
  constructor(
    @Inject("ORGANIZATION_SERVICE")
    private readonly organizationClient: ClientProxy,
    @Inject("AUTH_SERVICE")
    private readonly authClient: ClientProxy,
  ) {}

  @Post("invitations")
  createInvitation(@Req() req: IAuthReq, @Body() body: { organizationId: string; email: string; role?: string }) {
    return firstValueFrom(this.organizationClient.send("createInvitation", { ...body, actorId: req.user }));
  }

  @Get("invitations")
  listInvitations(@Req() req: IAuthReq, @Query("organizationId") organizationId: string) {
    return firstValueFrom(this.organizationClient.send("listInvitations", { organizationId, actorId: req.user }));
  }

  @Get("invitations/validate")
  validateInvitation(@Query("token") token: string) {
    return firstValueFrom(this.organizationClient.send("validateInvitation", { token }));
  }

  @Post("invitations/accept")
  async acceptInvitation(@Req() req: IAuthReq, @Body("token") token: string) {
    const profileResponse = await firstValueFrom(this.authClient.send("getProfile", { id: req.user }));
    const actorEmail = profileResponse?.data?.email;
    if (typeof actorEmail !== "string" || !actorEmail.trim()) {
      throw new BadRequestException("The authenticated user email is unavailable.");
    }
    return firstValueFrom(this.organizationClient.send("acceptInvitation", {
      token,
      actorId: req.user,
      actorEmail: actorEmail.trim().toLowerCase(),
    }));
  }

  @Post("invitations/respond")
  @UsePipes(new ValidationPipe({ transform: true, whitelist: true }))
  async respondInvitation(@Req() req: IAuthReq, @Body() body: RespondInvitationDto) {
    const profileResponse = await firstValueFrom(this.authClient.send("getProfile", { id: req.user }));
    const actorEmail = profileResponse?.data?.email;
    if (typeof actorEmail !== "string" || !actorEmail.trim()) {
      throw new BadRequestException("The authenticated user email is unavailable.");
    }
    return firstValueFrom(this.organizationClient.send("respondInvitation", {
      invitationId: body.invitationId,
      status: body.status,
      actorId: req.user,
      actorEmail: actorEmail.trim().toLowerCase(),
    }));
  }

  @Post("invitations/reject")
  async rejectInvitation(@Req() req: IAuthReq, @Body("token") token: string) {
    const profileResponse = await firstValueFrom(this.authClient.send("getProfile", { id: req.user }));
    const actorEmail = profileResponse?.data?.email;
    if (typeof actorEmail !== "string" || !actorEmail.trim()) {
      throw new BadRequestException("The authenticated user email is unavailable.");
    }
    return firstValueFrom(this.organizationClient.send("rejectInvitation", {
      token,
      actorId: req.user,
      actorEmail: actorEmail.trim().toLowerCase(),
    }));
  }

  @Post("invitations/:invitationId/cancel")
  cancelInvitation(@Req() req: IAuthReq, @Query("invitationId") invitationId: string) {
    return firstValueFrom(this.organizationClient.send("cancelInvitation", { invitationId, actorId: req.user }));
  }

  @Post("invitations/:invitationId/resend")
  resendInvitation(@Req() req: IAuthReq, @Query("invitationId") invitationId: string) {
    return firstValueFrom(this.organizationClient.send("resendInvitation", { invitationId, actorId: req.user }));
  }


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
    @Req() req: IAuthReq,
  ) {
    if (!file) {
      throw new BadRequestException("Organization logo is required.");
    }
    const buffer = file.buffer.toString("base64");

    return firstValueFrom(
      this.organizationClient.send("createOrganization", {
        ...data,
        admin: req.user,
        logo: buffer,
        actorId: req.user,
      }).pipe(timeout({ first: 55_000 })),
    ).catch((error: unknown) => {
      if (error instanceof TimeoutError) {
        throw new ServiceUnavailableException(
          "Organization creation is taking longer than expected. Retry using the same organization email.",
        );
      }
      throw error;
    });
  }

  @ApiOperation({ summary: "Get organization by ID" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Organization found successfully." })
@ApiResponse({ status: 404, description: "Organization not found." })
  @Get("getOrganizationById")
  getOrganizationById(
    @Query("organizationId") organizationId: string,
    @Req() req: IAuthReq,
  ) {
    return firstValueFrom(
      this.organizationClient.send("getOrganizationById", {
        organizationId,
        actorId: req.user,
      } as GetOrganizationByIdDto & { actorId: string }),
    );
  }
@ApiOperation({ summary: "Get all organizations" })
@ApiResponse({ status: 200, description: "Organizations retrieved successfully." })
@ApiResponse({ status: 404, description: "No organizations found." })
  @Get("getAllOrganization")
async getAllOrganization(@Req() req: IAuthReq) {
  const profile = await firstValueFrom(
    this.authClient.send("getProfile", { id: req.user }),
  );
    return firstValueFrom(
    this.organizationClient.send("getAllOrganization", {
      actorId: req.user,
      isSuperAdmin: profile?.data?.platformRole === "SUPER_ADMIN",
    }),
    );
  }


  @ApiOperation({ summary: "Suspend or unsuspend an organization" })
@ApiBody({ type: ToggleSuspendOrganizationByIdDto })
@ApiResponse({ status: 200, description: "Organization suspension status updated." })
@ApiResponse({ status: 404, description: "Organization not found." })
   @Post("toggleSuspendOrganization")
   @UseGuards(SuperAdminGuard)
  toggleSuspendOrganization(
    @Body() data:ToggleSuspendOrganizationByIdDto,
    @Req() req: IAuthReq,
  ) {
    return firstValueFrom(
      this.organizationClient.send("toggleSuspendOrganization", { ...data, actorId: req.user }),
    );
  }


  @ApiOperation({ summary: "Soft delete an organization" })
@ApiParam({ name: "organizationId", description: "Organization UUID" })
@ApiResponse({ status: 200, description: "Organization deleted successfully." })
@ApiResponse({ status: 404, description: "Organization not found." })
   @Post("deleteOrganization")
  deleteOrganization(
    @Query("organizationId") organizationId: string,
    @Req() req: IAuthReq,
  ) {
    return firstValueFrom(
      this.organizationClient.send("deleteOrganization", {
        organizationId,
        actorId: req.user,
      } as DeleteOrganizationByIdDto & { actorId: string }),
    );
  }



   @Post("updateOrganization")
  updateOrganization(
    @Body() data: UpdateOrganizationDto,
    @Req() req: IAuthReq,
  ) {
    return firstValueFrom(
      this.organizationClient.send("updateOrganization", {
        ...data,
        actorId: req.user,
      }),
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
    @Query("organizationId") organizationId: string,
    @UploadedFile() file: Express.Multer.File,
    @Req() req: IAuthReq,
  ) {
      const buffer = file.buffer.toString("base64");

    return firstValueFrom(
      this.organizationClient.send("updateOrganizationLogo", {
        organizationId,
        logo: buffer,
        actorId: req.user,
      } as GUpdateOrganizationLogoDto & { actorId: string }),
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

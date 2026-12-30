import { Controller } from "@nestjs/common";
import { AppService } from "./app.service";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { DeleteOrganizationByIdDto, GetOrganizationByIdDto, SCreateOrganizationDto, SUpdateOrganizationLogoDto, ToggleSuspendOrganizationByIdDto, UpdateOrganizationAdminDto, UpdateOrganizationDto } from "@nexus/shared";
import { InvitationResponseStatus } from "@nexus/shared";

@Controller()
export class AppController {
  constructor(private readonly organizationService: AppService) {}

  @MessagePattern("createOrganization")
  createOrganization(@Payload() data: SCreateOrganizationDto) {
    return this.organizationService.createOrganization(data);
  }

 @MessagePattern("getOrganizationById")
  getOrganizationById(
    @Payload() data: GetOrganizationByIdDto & { actorId: string },
  ) {
    return this.organizationService.getOrganizationById(data);
  }


   @MessagePattern("getAllOrganization")
  getAllOrganization(
    @Payload() data: { actorId: string; isSuperAdmin?: boolean },
  ) {
    return this.organizationService.getAllOrganization(
      data.actorId,
      data.isSuperAdmin,
    );
  }

  @MessagePattern("organization.admin.overview")
  platformOverview(@Payload() data: { actorId: string }) {
    return this.organizationService.getPlatformOverview(data.actorId);
  }

  @MessagePattern("organization.admin.list")
  platformOrganizations(@Payload() data: { actorId: string; query?: string; status?: string; page?: number; limit?: number }) {
    return this.organizationService.getPlatformOrganizations(data);
  }

   @MessagePattern("toggleSuspendOrganization")
  toggleSuspendOrganization(@Payload() data: ToggleSuspendOrganizationByIdDto & { actorId: string }) {
    return this.organizationService.toggleSuspendOrganization(data);
  }

   @MessagePattern("deleteOrganization")
  deleteOrganization(
    @Payload() data: DeleteOrganizationByIdDto & { actorId: string },
  ) {
    return this.organizationService.deleteOrganization(data);
  }
   @MessagePattern("updateOrganization")
  updateOrganization(
    @Payload() data: UpdateOrganizationDto & { actorId: string },
  ) {
    return this.organizationService.updateOrganization(data);
  }
   @MessagePattern("updateAdmin")
  updateAdmin(@Payload() data: UpdateOrganizationAdminDto) {
    return this.organizationService.updateAdmin(data);
  }

   @MessagePattern("updateOrganizationLogo")
  updateOrganizationLogo(
    @Payload() data: SUpdateOrganizationLogoDto & { actorId: string },
  ) {
    return this.organizationService.updateOrganizationLogo(data);
  }

   @MessagePattern("createInvitation")
   createInvitation(@Payload() data: { organizationId: string; email: string; actorId: string; role?: string }) {
     return this.organizationService.createInvitation(data);
   }

   @MessagePattern("listInvitations")
   listInvitations(@Payload() data: { organizationId: string; actorId: string }) {
     return this.organizationService.listInvitations(data);
   }

   @MessagePattern("validateInvitation")
   validateInvitation(@Payload() data: { token: string }) {
     return this.organizationService.validateInvitation(data.token);
   }

   @MessagePattern("acceptInvitation")
   acceptInvitation(@Payload() data: { token: string; actorId: string; actorEmail?: string }) {
     return this.organizationService.acceptInvitation(data);
   }

   @MessagePattern("rejectInvitation")
   rejectInvitation(@Payload() data: { token: string; actorId: string; actorEmail?: string }) {
     return this.organizationService.rejectInvitation(data);
   }

   @MessagePattern("respondInvitation")
   respondInvitation(@Payload() data: { invitationId: string; status: InvitationResponseStatus; actorId: string; actorEmail: string }) {
     return this.organizationService.respondInvitation(data);
   }

   @MessagePattern("cancelInvitation")
   cancelInvitation(@Payload() data: { invitationId: string; actorId: string }) {
     return this.organizationService.cancelInvitation(data);
   }

   @MessagePattern("resendInvitation")
   resendInvitation(@Payload() data: { invitationId: string; actorId: string }) {
     return this.organizationService.resendInvitation(data);
   }

   @MessagePattern("getActiveSubscriptionPlans")
   getActiveSubscriptionPlans() {
     return this.organizationService.getActiveSubscriptionPlans();
   }

   @MessagePattern("getOrganizationSubscription")
   getOrganizationSubscription(
     @Payload() data: { organizationId: string; actorId: string },
   ) {
     return this.organizationService.getOrganizationSubscription(data);
   }

   @MessagePattern("getSubscriptionCheckoutPlan")
   getSubscriptionCheckoutPlan(
     @Payload() data: { organizationId: string; planId: string; actorId: string },
   ) {
     return this.organizationService.getSubscriptionCheckoutPlan(data);
   }

   @MessagePattern("activateOrganizationSubscription")
   activateOrganizationSubscription(
     @Payload() data: {
       organizationId: string;
       planId: string;
       transactionUUID: string;
       actorId: string;
     },
   ) {
     return this.organizationService.activateOrganizationSubscription(data);
   }

}

import { Controller } from "@nestjs/common";
import { AppService } from "./app.service";
import { MessagePattern, Payload } from "@nestjs/microservices";
import { DeleteOrganizationByIdDto, GetOrganizationByIdDto, SCreateOrganizationDto, SUpdateOrganizationLogoDto, ToggleSuspendOrganizationByIdDto, UpdateOrganizationAdminDto, UpdateOrganizationDto } from "@nexus/shared";

@Controller()
export class AppController {
  constructor(private readonly organizationService: AppService) {}

  @MessagePattern("createOrganization")
  createOrganization(@Payload() data: SCreateOrganizationDto) {
    return this.organizationService.createOrganization(data);
  }

 @MessagePattern("getOrganizationById")
  getOrganizationById(@Payload() data: GetOrganizationByIdDto) {
    return this.organizationService.getOrganizationById(data);
  }


   @MessagePattern("getAllOrganization")
  getAllOrganization() {
    return this.organizationService.getAllOrganization();
  }

   @MessagePattern("toggleSuspendOrganization")
  toggleSuspendOrganization(@Payload() data: ToggleSuspendOrganizationByIdDto) {
    return this.organizationService.toggleSuspendOrganization(data);
  }

   @MessagePattern("deleteOrganization")
  deleteOrganization(@Payload() data: DeleteOrganizationByIdDto) {
    return this.organizationService.deleteOrganization(data);
  }
   @MessagePattern("updateOrganization")
  updateOrganization(@Payload() data: UpdateOrganizationDto) {
    return this.organizationService.updateOrganization(data);
  }
   @MessagePattern("updateAdmin")
  updateAdmin(@Payload() data: UpdateOrganizationAdminDto) {
    return this.organizationService.updateAdmin(data);
  }

   @MessagePattern("updateOrganizationLogo")
  updateOrganizationLogo(@Payload() data: SUpdateOrganizationLogoDto) {
    return this.organizationService.updateOrganizationLogo(data);
  }


}

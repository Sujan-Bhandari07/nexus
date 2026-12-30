import { Controller } from '@nestjs/common';
import { AppService } from './app.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GetMembersDto, GetProfileDto, GoogleLoginDto, ManualLoginDto, ManualSignupDto, UpdateProfileDto } from '@nexus/shared';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

@MessagePattern("loginWithGoogle")
  async loginWithGoogle(
    @Payload() data:GoogleLoginDto
  ){
    return this.appService.loginWithGoogle(data)

  }

  @MessagePattern("manualLogin")
  async manualLogin(
    @Payload() data:ManualLoginDto
  ){
    return this.appService.manualLogin(data)

  }

  @MessagePattern("superAdminLogin")
  superAdminLogin(@Payload() data: ManualLoginDto) {
    return this.appService.superAdminLogin(data);
  }

   @MessagePattern("manualSignUp")
  async manualSignUp(
    @Payload() data:ManualSignupDto
  ){
    return this.appService.manualSignUp(data)
  

  }

     @MessagePattern("getProfile")
  async getProfile(
    @Payload() data:GetProfileDto
  ){
    return this.appService.getProfile(data)
  

  }

    @MessagePattern("updateProfile")
  async updateProfile(
    @Payload() data:UpdateProfileDto
  ){
    return this.appService.updateProfile(data)
  

  }

  @MessagePattern("get_members_project")
  async getMembersOfProject(
    @Payload() data:GetMembersDto
  ){
    return this.appService.getMembers(data)

  }

  @MessagePattern("auth.admin.users")
  adminUsers(@Payload() data: { actorId: string; query?: string; role?: string; page?: number; limit?: number }) {
    return this.appService.adminUsers(data);
  }

  @MessagePattern("auth.admin.stats")
  adminStats(@Payload() data: { actorId: string }) {
    return this.appService.adminStats(data.actorId);
  }

  @MessagePattern("searchUsers")
  searchUsers(@Payload() data: { query: string; limit?: number }) {
    return this.appService.searchUsers(data);
  }




 
}

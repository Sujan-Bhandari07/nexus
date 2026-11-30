import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GetProfileDto, GoogleLoginDto, ManualLoginDto, ManualSignupDto, UpdateProfileDto } from '@nexus/shared';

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




 
}

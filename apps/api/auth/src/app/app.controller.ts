import { Controller, Get } from '@nestjs/common';
import { AppService } from './app.service';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { GoogleLoginDto } from '@nexus/shared';

@Controller()
export class AppController {
  constructor(private readonly appService: AppService) {}

@MessagePattern("loginWithGoogle")
  async loginWithGoogle(
    @Payload() data:GoogleLoginDto
  ){
    return this.appService.loginWithGoogle(data)

  }

 
}

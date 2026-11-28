import { Body, Controller, Get, Inject, Post, Res } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { ApiBody, ApiCreatedResponse, ApiInternalServerErrorResponse, ApiOkResponse, ApiOperation, ApiTags } from "@nestjs/swagger";
import{Response} from "express"
import { firstValueFrom } from "rxjs";
import {GoogleLoginDto} from "@nexus/shared"

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  @Post("loginWithGoogle")
  @ApiOperation({summary:"Login with google"})
  @ApiOkResponse({summary:"Login sucessfull ."})
  @ApiInternalServerErrorResponse({summary:"Something went wrong."})
  @ApiBody({type:GoogleLoginDto})
 async loginWithGoogle(@Body() data: GoogleLoginDto,
@Res({passthrough:true} ) res:Response
) {
    const response= await firstValueFrom(this.authClient.send("loginWithGoogle",data))
    res.cookie("token",response.token)
    return{
        success:true,
        message:"Login successfull",
        data:response.payload
    }
  }
}

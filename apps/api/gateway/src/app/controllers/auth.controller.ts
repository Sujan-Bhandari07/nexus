import { Body, Controller, Inject, Post, Res } from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import {
  ApiBody,
  ApiConflictResponse,
  ApiInternalServerErrorResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from "@nestjs/swagger";
import { GoogleLoginDto, ManualLoginDto, ManualSignupDto } from "@nexus/shared";
import { Response } from "express";
import { firstValueFrom } from "rxjs";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  @Post("loginWithGoogle")
  @ApiOperation({ description: "Login with google" })
  @ApiOkResponse({ description: "Login sucessfull ." })
  @ApiInternalServerErrorResponse({ description: "Something went wrong." })
  @ApiBody({ type: GoogleLoginDto })
  async loginWithGoogle(
    @Body() data: GoogleLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("loginWithGoogle", data),
    );
    res.cookie("token", response.token);
    return {
      success: true,
      message: "Login successfull",
      data: response.payload,
    };
  }

  @Post("manualLogin")
  @ApiOperation({ description: "Manual login with email and password." })
  @ApiOkResponse({ description: "Login successfull ." })
  @ApiNotFoundResponse({ description: "User not found." })
  @ApiConflictResponse({ description: "Invalid credentials." })
  @ApiBody({ type: ManualLoginDto })
  async manualLogin(
    @Body() data: ManualLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("manualLogin", data),
    );
    res.cookie("token", response.token);
    return {
      success: true,
      message: "Login successfull",
      data: response.payload,
    };
  }

  @Post("manualSignUp")
  @ApiOperation({
    description: "Manual Signup with email,fullName and password.",
  })
  @ApiOkResponse({ description: "Signup successfull ." })
  @ApiConflictResponse({ description: "User already exist." })
  @ApiInternalServerErrorResponse({
    description: "Error with cloudinary and user creation.",
  })
  @ApiBody({ type: ManualSignupDto })
  async manualSignUp(
    @Body() data: ManualSignupDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("manualSignUp", data),
    );
    res.cookie("token", response.token);
    return {
      success: true,
      message: "SignUp successfull",
      data: response.payload,
    };
  }

  @Post("logout")
  
  @ApiOperation({
    description: "Logout from Nexus.",
    summary:"Logout."
  })
  @ApiOkResponse({ description: "Logout successfull ." })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie("token");
    return {
      success: true,
      message: "Logout successfull",
    };
  }
}

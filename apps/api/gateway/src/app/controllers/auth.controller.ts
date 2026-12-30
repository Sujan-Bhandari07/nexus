import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Inject,
  Post,
  Req,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from "@nestjs/common";
import { ClientProxy } from "@nestjs/microservices";
import { FileInterceptor } from "@nestjs/platform-express";
import {
  ApiBody,
  ApiCookieAuth,
  ApiOkResponse,
  ApiOperation,
  ApiResponse,
  ApiTags
} from "@nestjs/swagger";
import {
  GoogleLoginDto,
  GUpdateProfileDto,
  ManualLoginDto,
  ManualSignupDto,
  UpdateProfileDto,
} from "@nexus/shared";
import { Response } from "express";
import { firstValueFrom } from "rxjs";
import { AuthGuard, IAuthReq } from "../guards/auth.guard";
import { SuperAdminGuard } from "../guards/super-admin.guard";

const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject("AUTH_SERVICE") private readonly authClient: ClientProxy,
  ) {}

  @Post("super-admin/login")
  async superAdminLogin(@Body() data: ManualLoginDto, @Res({ passthrough: true }) res: Response) {
    const response = await firstValueFrom(this.authClient.send("superAdminLogin", data));
    res.cookie("token", response.token, authCookieOptions);
    return { success: true, message: "Super Admin login successful.", data: response.payload };
  }

  @Get("super-admin/me")
  @UseGuards(AuthGuard, SuperAdminGuard)
  async superAdminProfile(@Req() req: IAuthReq) {
    return firstValueFrom(this.authClient.send("getProfile", { id: req.user }));
  }

  @Post("loginWithGoogle")
  @ApiOperation({
    summary: "Login with Google",
    description:
      "Authenticates a user using a Firebase Google ID token. Creates a new account if the user does not already exist and returns an access token with user details.",
  })
  @ApiBody({ type: GoogleLoginDto })
  @ApiResponse({
    status: 201,
    description: "Google authentication successful.",
  })
  @ApiResponse({
    status: 401,
    description: "Invalid or expired Firebase token.",
  })
  async loginWithGoogle(
    @Body() data: GoogleLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("loginWithGoogle", data),
    );
    res.cookie("token", response.token, authCookieOptions);
    return {
      success: true,
      message: "Login successfull",
      data: response.payload,
    };
  }

  @Post("manualLogin")
  @ApiOperation({
    summary: "Login with email and password",
    description:
      "Authenticates an existing user using their registered email address and password.",
  })
  @ApiBody({ type: ManualLoginDto })
  @ApiResponse({
    status: 201,
    description: "Login successful. Returns JWT token and user profile.",
  })
  @ApiResponse({
    status: 404,
    description: "User not found.",
  })
  @ApiResponse({
    status: 409,
    description: "Invalid login credentials.",
  })
  async manualLogin(
    @Body() data: ManualLoginDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("manualLogin", data),
    );
    res.cookie("token", response.token, authCookieOptions);
    return {
      success: true,
      message: "Login successfull",
      data: response.payload,
    };
  }

  @Post("manualSignUp")
  @ApiOperation({
    summary: "Register a new user",
    description:
      "Creates a new user account using full name, email and password. Hashes the password, uploads a default profile picture and returns a JWT token.",
  })
  @ApiBody({ type: ManualSignupDto })
  @ApiResponse({
    status: 201,
    description: "User registered successfully.",
  })
  @ApiResponse({
    status: 409,
    description: "An account with this email already exists.",
  })
  @ApiResponse({
    status: 500,
    description: "User registration or media upload failed.",
  })
  async manualSignUp(
    @Body() data: ManualSignupDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    const response = await firstValueFrom(
      this.authClient.send("manualSignUp", data),
    );
    res.cookie("token", response.token, authCookieOptions);
    return {
      success: true,
      message: "SignUp successfull",
      data: response.payload,
    };
  }

  @Post("logout")
  @ApiOperation({
    description: "Logout from Nexus.",
    summary: "Logout.",
  })
  @ApiOkResponse({ description: "Logout successfull ." })
  async logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie("token", authCookieOptions);
    return {
      success: true,
      message: "Logout successfull",
    };
  }

  @Get("getProfile")
  @ApiCookieAuth()
  @ApiOperation({
    summary: "Get user profile",
    description:
      "Retrieves a user's profile information using their unique user ID. The password field is excluded from the response.",
  })
  @UseGuards(AuthGuard)
  async getProfile(@Req() req: IAuthReq) {
    return firstValueFrom(this.authClient.send("getProfile", { id: req.user }));
  }

  @Post("updateProfile")
  @ApiOperation({
    summary: "Update user profile",
    description:
      "Updates the user's full name, password or profile picture. Only the provided fields are updated. The password is hashed before storage and excluded from the response.",
  })
  @ApiBody({ type: UpdateProfileDto })
  @ApiResponse({
    status: 200,
    description: "User profile updated successfully.",
  })
  @ApiResponse({
    status: 404,
    description: "User not found.",
  })
  @ApiResponse({
    status: 500,
    description: "Media service failed to upload the profile picture.",
  })
  @ApiCookieAuth()
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FileInterceptor("profilePic", {
      limits: { fileSize: 5 * 1024 * 1024 },
      fileFilter: (_req, file, cb) =>
        file.mimetype.startsWith("image/")
          ? cb(null, true)
          : cb(new BadRequestException("Only image files are allowed"), false),
    }),
  )
  async updateProfile(
    @Body() data: GUpdateProfileDto,
    @UploadedFile() file: Express.Multer.File | undefined,
    @Req() req: IAuthReq,
  ) {
    const pp = file?.buffer.toString("base64");

    return firstValueFrom(
      this.authClient.send("updateProfile", {
        ...data,
        id: req.user,
        ...(file && { profilePic: pp }),
      }),
    );
  }
}

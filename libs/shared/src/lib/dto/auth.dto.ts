import {
  IsArray,
  IsDefined,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsStrongPassword,
  MinLength,
} from "class-validator";
import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { IGetMembers, IGetProfile, IGoogleLogin, IManualLogin, IManualSignUp } from "../interface/auth.interface";
class GoogleLoginDto implements IGoogleLogin {
  @ApiProperty({ example: "sbjdbskjhdk-sbdjsb0-sj" })
  @IsString({ message: "Firebase token must be string." })
  @IsDefined({ message: "Firebase token is required" })
  @IsNotEmpty({ message: "Firebase token cannot be empty." })
  firebaseToken!: string;
}
class ManualSignupDto implements IManualSignUp {
  @ApiProperty({ example: "John Doe" })
  @IsString({ message: "Fullname must be string." })
  @IsDefined({ message: "Fullname is required" })
  @IsNotEmpty({ message: "Fullname cannot be empty." })
  fullName!: string;

  @ApiProperty({ example: "johndoe@gmail.com" })
  @IsString({ message: "Email must be string." })
  @IsEmail({}, { message: "Pls enter valid email." })
  @IsDefined({ message: "Email is required" })
  @IsNotEmpty({ message: "Email cannot be empty." })
  email!: string;

  @ApiProperty({ example: "JoahjGg#2" })
  @IsString({ message: "Password must be string." })
  @IsDefined({ message: "Password is required" })
  @IsNotEmpty({ message: "Password cannot be empty." })
  @MinLength(6, {
    message: "Password must be atleast 6 character.",
  })
  @IsStrongPassword({
    minUppercase: 2,
    minLowercase: 2,
    minLength: 6,
    minSymbols: 1,
    minNumbers: 1,
  })
  password!: string;
}

class ManualLoginDto implements IManualLogin {
  @ApiProperty({ example: "johndoe@gmail.com" })
  @IsString({ message: "Email must be string." })
  @IsEmail({}, { message: "Pls enter valid email." })
  @IsDefined({ message: "Email is required" })
  @IsNotEmpty({ message: "Email cannot be empty." })
  email!: string;

  @ApiProperty({ example: "JoahjGg#2" })
  @IsString({ message: "Password must be string." })
  @IsDefined({ message: "Password is required" })
  @IsNotEmpty({ message: "Password cannot be empty." })
  @MinLength(6, {
    message: "Password must be atleast 6 character.",
  })
  @IsStrongPassword({
    minUppercase: 2,
    minLowercase: 2,
    minLength: 6,
    minSymbols: 1,
    minNumbers: 1,
  })
  password!: string;
}

class GetProfileDto implements IGetProfile {
  @ApiProperty({ example: "shahj-snjbs-ssnj" })
  @IsString({ message: "ID must be string." })
  @IsDefined({ message: "ID is required" })
  @IsNotEmpty({ message: "ID cannot be empty." })
  id!: string;
}

class UpdateProfileDto {

  @IsString({ message: "ID must be string." })
  @IsDefined({ message: "ID is required" })
  @IsNotEmpty({ message: "ID cannot be empty." })
  id!: string;


  @IsString({ message: "Fullname must be string." })
  @IsOptional({ message: "Updating Fullname is optional." })
  @IsNotEmpty({ message: "Fullname cannot be empty." })
  fullName?: string;


  @IsOptional({ message: "Updating Profile Pic is optional." })
  @IsString({ message: "Profile Pic must be string." })
  @IsNotEmpty({ message: "Profile Pic cannot be empty." })
  profilePic?: string;


  @IsOptional()
  @IsString({ message: "Password must be string." })
  @IsNotEmpty({ message: "Password cannot be empty." })
  @MinLength(6, {
    message: "Password must be atleast 6 character.",
  })
  @IsStrongPassword({
    minUppercase: 2,
    minLowercase: 2,
    minLength: 6,
    minSymbols: 1,
    minNumbers: 1,
  })
  password?: string;
}
class GUpdateProfileDto {
    @ApiProperty({ example: "shahj-snjbs-ssnj" })
  @IsString({ message: "ID must be string." })
  @IsDefined({ message: "ID is required" })
  @IsNotEmpty({ message: "ID cannot be empty." })
  id!: string;

  @ApiPropertyOptional({ example: "John Doe" })
  @IsString({ message: "Fullname must be string." })
  @IsOptional({ message: "Updating Fullname is optional." })
  @IsNotEmpty({ message: "Fullname cannot be empty." })
  fullName?: string;


  @ApiPropertyOptional({ example: "JoahjGg#2" })
  @IsOptional()
  @IsString({ message: "Password must be string." })
  @IsNotEmpty({ message: "Password cannot be empty." })
  @MinLength(6, {
    message: "Password must be atleast 6 character.",
  })
  @IsStrongPassword({
    minUppercase: 2,
    minLowercase: 2,
    minLength: 6,
    minSymbols: 1,
    minNumbers: 1,
  })
  password?: string;
}

class GetMembersDto implements IGetMembers{

@ApiProperty({
  example: ["uuid-user-1", "uuid-user-2"],
  type: [String],
})
@IsDefined({ message: "Member IDs are required." })
@IsArray({ message: "Member IDs must be an array." })
@IsString({ each: true, message: "Each member ID must be a string." })
membersIds!: string[];
}

export {
  GoogleLoginDto,
  GetMembersDto,
  ManualLoginDto,
  ManualSignupDto,
  GetProfileDto,
  UpdateProfileDto,
  GUpdateProfileDto
};

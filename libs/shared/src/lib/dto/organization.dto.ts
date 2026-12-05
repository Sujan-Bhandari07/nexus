import { ApiProperty } from "@nestjs/swagger";
import {
  IsBoolean,
  IsDefined,
  IsEmail,
  IsNotEmpty,
  IsString,
  IsUUID,
  MaxLength,
} from "class-validator";
import {
  ICreateOrganization,
  IDeleteOrganizationById,
  IGetOrganizationById,
  ISuspendOrganizationById,
} from "../interface/organization.interface";

class GCreateOrganizationDto {
  @ApiProperty({ example: "Sutra.." })
  @IsString({ message: "Organization name  must be string." })
  @IsDefined({ message: "Organization name  is required" })
  @IsNotEmpty({ message: "Organization name  cannot be empty." })
  @MaxLength(70, { message: "Pls provide shorter organization name." })
  organizationName!: string;

  @ApiProperty({ example: "organization1@email.com" })
  @IsEmail({}, { message: "Pls provide valid email." })
  @IsDefined({ message: "Organization email  is required" })
  @IsNotEmpty({ message: "Organization email  cannot be empty." })
  organizationEmail!: string;

  @ApiProperty({ example: "John Doe" })
  @IsString({ message: "Admin  must be string." })
  @IsDefined({ message: "Admin  is required" })
  @IsNotEmpty({ message: "Admin  cannot be empty." })
  admin!: string;

  @ApiProperty({ example: "Sutra is ....." })
  @IsString({ message: "Description  must be string." })
  @IsDefined({ message: "Description  is required" })
  @IsNotEmpty({ message: "Description  cannot be empty." })
  description!: string;

  @ApiProperty({ example: "Sutra the best AI ." })
  @IsString({ message: "Slogan  must be string." })
  @IsDefined({ message: "Slogan  is required" })
  @IsNotEmpty({ message: "Slogan  cannot be empty." })
  @MaxLength(80, { message: "Pls provide the shorter slogan ." })
  slogan!: string;
}

class SCreateOrganizationDto
  extends GCreateOrganizationDto
  implements ICreateOrganization
{
  @ApiProperty({ example: "logo.png" })
  @IsString({ message: "Organization logo  must be string." })
  @IsDefined({ message: "Organization logo  is required" })
  @IsNotEmpty({ message: "Organization logo  cannot be empty." })
  logo!: string;
}
class GetOrganizationByIdDto implements IGetOrganizationById {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Value must be uuid." })
  @IsDefined({ message: "Organization Id  is required" })
  @IsNotEmpty({ message: "Organization Id  cannot be empty." })
  organizationId!: string;
}

class DeleteOrganizationByIdDto implements IDeleteOrganizationById {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Value must be uuid." })
  @IsDefined({ message: "Organization Id  is required" })
  @IsNotEmpty({ message: "Organization Id  cannot be empty." })
  organizationId!: string;
}

class SuspendOrganizationByIdDto implements ISuspendOrganizationById {
  @ApiProperty({ example: "550e8400-e29b-41d4-a716-446655440000" })
  @IsUUID("4", { message: "Organization Id  must be uuid." })
  @IsDefined({ message: "Organization Id  is required" })
  @IsNotEmpty({ message: "Organization Id  cannot be empty." })
  organizationId!: string;

  @ApiProperty({ example: "true or false" })
  @IsBoolean({ message: "Value must be boolean." })
  @IsDefined({ message: "Value is required" })
  @IsNotEmpty({ message: "Value cannot be empty." })
  value!: boolean;
}

export {
  GCreateOrganizationDto,
  SuspendOrganizationByIdDto,
  SCreateOrganizationDto,
  GetOrganizationByIdDto,
  DeleteOrganizationByIdDto
};

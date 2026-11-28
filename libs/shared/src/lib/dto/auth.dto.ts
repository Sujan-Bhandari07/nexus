import { IsDefined, IsNotEmpty, IsString } from "class-validator";
import { ApiProperty } from "@nestjs/swagger";
class GoogleLoginDto {
  @ApiProperty({ example: "sbjdbskjhdk-sbdjsb0-sj" })
  @IsString({ message: "Firebase token must be string." })
  @IsDefined({ message: "Firebase token is required" })
  @IsNotEmpty({ message: "Firebase token cannot be empty." })
  firebaseToken!: string;
}

export { GoogleLoginDto };

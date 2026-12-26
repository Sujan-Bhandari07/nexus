import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import {
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    IsUUID
} from "class-validator";
import { ICreatePayment, IVerifyPayment, PStatus } from "../interface/payment.interface";

export class CreatePaymentDto implements ICreatePayment {
  @ApiProperty({
    description: "ID of the user sending the money",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  senderID!: string;

  @ApiProperty({
    description: "ID of the user receiving the money",
    example: "550e8400-e29b-41d4-a716-446655440001",
  })
  @IsUUID()
  receiverID!: string;

  @ApiProperty({
    description: "Amount to be transferred",
    example: "1500",

  })
  @IsString()
   @IsNotEmpty()
  amount!: string;

  @ApiPropertyOptional({
    description: "Current transaction status",
    enum: PStatus,
    example: PStatus.PENDING,
  })
  @IsOptional()
  @IsEnum(PStatus)
  status?: PStatus;

  @ApiProperty({
    description: "Unique identifier of the transaction",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  @IsNotEmpty()
  transactionUUID!: string;

  @ApiProperty({
    description: "Product code associated with the transaction",
    example: "PROD-1001",
  })
  @IsString()
  @IsNotEmpty()
  productCode!: string;
}

export class VerifyPaymentDto implements IVerifyPayment {

     @ApiProperty({
    description: "Unique identifier of the transaction",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  @IsNotEmpty()
  transactionId!: string;


  @ApiProperty({
    description: "Unique identifier of the transaction",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  @IsNotEmpty()
  transactionUUID!: string;

  @ApiProperty({
    description: "Product code associated with the transaction",
    example: "PROD-1001",
  })
  @IsString()
  @IsNotEmpty()
  productCode!: string;

  @ApiProperty({
    description: "Amount to be transferred",
    example: "1500",
  })
  @IsNotEmpty()
  @IsString()
  amount!: string;
}

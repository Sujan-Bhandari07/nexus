import { ApiProperty } from "@nestjs/swagger";
import {
  IsNotEmpty,
  IsString,
  IsUUID,
} from "class-validator";
import { ICreatePayment, IVerifyPayment } from "../interface/payment.interface";

export class CreatePaymentDto implements ICreatePayment {
  @ApiProperty({
    description: "ID of the user sending the money",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  senderID!: string;

  @ApiProperty({
    description: "Price sourced from the selected active plan",
    example: "1500",
  })
  @IsString()
  @IsNotEmpty()
  amount!: string;

  @ApiProperty({
    description: "Frontend-generated UUID v4 for this payment attempt",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  @IsNotEmpty()
  transactionUUID!: string;

  @ApiProperty({
    description: "Organization purchasing the plan",
  })
  @IsString()
  @IsNotEmpty()
  organizationId!: string;

  @ApiProperty({ description: "Selected active subscription plan" })
  @IsString()
  @IsNotEmpty()
  planId!: string;

  @ApiProperty({ description: "Frontend success return URL" })
  @IsString()
  @IsNotEmpty()
  successUrl!: string;

  @ApiProperty({ description: "Frontend failure return URL" })
  @IsString()
  @IsNotEmpty()
  failureUrl!: string;
}

export class VerifyPaymentDto implements IVerifyPayment {
  @ApiProperty({
    description: "Transaction identifier returned from the server-generated checkout",
    example: "550e8400-e29b-41d4-a716-446655440000",
  })
  @IsUUID()
  @IsNotEmpty()
  transactionUUID!: string;

  @ApiProperty({ description: "Authenticated user ID supplied by the gateway" })
  @IsString()
  @IsNotEmpty()
  actorId!: string;
}

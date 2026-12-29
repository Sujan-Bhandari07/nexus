import { ApiProperty } from "@nestjs/swagger";
import { IsIn, IsUUID } from "class-validator";
import { InvitationResponseStatus, InvitationStatus } from "../interface/invitation.interface";

export class RespondInvitationDto {
  @ApiProperty({ description: "Invitation record UUID" })
  @IsUUID()
  invitationId!: string;

  @ApiProperty({ enum: [InvitationStatus.ACCEPTED, InvitationStatus.REJECTED] })
  @IsIn([InvitationStatus.ACCEPTED, InvitationStatus.REJECTED])
  status!: InvitationResponseStatus;
}

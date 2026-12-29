export enum InvitationStatus {
  PENDING = "PENDING",
  ACCEPTED = "ACCEPTED",
  REJECTED = "REJECTED",
  CANCELLED = "CANCELLED",
  EXPIRED = "EXPIRED",
}

export type InvitationResponseStatus = InvitationStatus.ACCEPTED | InvitationStatus.REJECTED;

export enum PStatus{
    PENDING="PENDING",
    FAILED="FAILED",
    SUCCESS="SUCCESS"

}

export interface ICreatePayment {
  senderID: string;
  amount: string;
  /** UUID v4 generated once by the frontend for a single payment attempt. */
  transactionUUID: string;
  organizationId: string;
  planId: string;
  successUrl: string;
  failureUrl: string;
}

export interface IVerifyPayment {
  transactionUUID: string;
  actorId: string;
}

export interface ISubscriptionPlan {
  id: string;
  name: string;
  seatLimit: number;
  priceAmount: string;
  intervalDays: number;
  active: boolean;
}

export interface IOrganizationSubscription {
  id: string;
  organizationId: string;
  planId: string;
  status: string;
  currentPeriodEnd: string;
  plan: ISubscriptionPlan;
}

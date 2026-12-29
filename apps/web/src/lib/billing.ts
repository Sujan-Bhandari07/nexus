import { graphqlRequest, unwrapGraphQL } from "./graphql";

export interface SubscriptionPlan {
  id: string;
  name: string;
  seatLimit: number;
  priceAmount: string;
  intervalDays: number;
  active: boolean;
}

export interface OrganizationSubscription {
  id: string;
  organizationId: string;
  planId: string;
  status?: string | null;
  currentPeriodEnd?: string | null;
  plan?: SubscriptionPlan | null;
}

export interface PaymentRecord {
  id: string;
  amount: string;
  transactionUUID: string;
  productCode: string;
  organizationId: string | null;
  planId: string | null;
  status: "PENDING" | "SUCCESS" | "FAILED";
  createdAt: string;
}

export interface PaymentCheckout {
  paymentId: string;
  transactionUUID: string;
  amount: string;
  productCode: string;
  paymentUrl: string;
  fields: Record<string, string>;
}

export interface PaymentVerification {
  payment: PaymentRecord;
  subscription?: OrganizationSubscription;
}

export function fetchSubscriptionPlans() {
  return graphqlRequest<{ subscriptionPlans: unknown }>("query SubscriptionPlans { subscriptionPlans }")
    .then((result) => unwrapGraphQL<SubscriptionPlan[]>(result.subscriptionPlans));
}

export function fetchOrganizationSubscription(organizationId: string) {
  return graphqlRequest<{ organizationSubscription: unknown }>(
    `query OrganizationSubscription($organizationId: ID!) {
      organizationSubscription(organizationId: $organizationId) {
        id organizationId planId status currentPeriodEnd
        plan { id name seatLimit priceAmount intervalDays active }
      }
    }`,
    { organizationId },
  ).then((result) => {
    const subscription = result.organizationSubscription;
    if (subscription === null) return null;
    if (!subscription || typeof subscription !== "object") {
      throw new Error("The subscription response is invalid.");
    }
    const typedSubscription = subscription as OrganizationSubscription;
    if (typedSubscription.organizationId !== organizationId) {
      throw new Error("Subscription information did not match the selected organization.");
    }
    if (typedSubscription.plan && typedSubscription.plan.id !== typedSubscription.planId) {
      return { ...typedSubscription, plan: null };
    }
    return typedSubscription;
  });
}

export function fetchPaymentHistory(organizationId: string) {
  return graphqlRequest<{ paymentHistory: unknown }>(
    "query PaymentHistory($organizationId: ID!) { paymentHistory(organizationId: $organizationId) }",
    { organizationId },
  ).then((result) => unwrapGraphQL<PaymentRecord[]>(result.paymentHistory));
}

export function createPaymentCheckout(organizationId: string, planId: string) {
  const transactionUUID = globalThis.crypto.randomUUID();
  return graphqlRequest<{ initiatePayment: unknown }>(
    "mutation InitiatePayment($input: JSON!) { initiatePayment(input: $input) }",
    { input: { organizationId, planId, transactionUUID } },
  ).then((result) => unwrapGraphQL<PaymentCheckout>(result.initiatePayment));
}

export function verifyPayment(transactionUUID: string) {
  return graphqlRequest<{ verifyPayment: unknown }>(
    "mutation VerifyPayment($transactionUUID: String!) { verifyPayment(transactionUUID: $transactionUUID) }",
    { transactionUUID },
  ).then((result) => unwrapGraphQL<PaymentVerification>(result.verifyPayment));
}

"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useOrganizationContext } from "../../../../components/organization-context";
import { fetchPaymentHistory, fetchSubscriptionPlans } from "../../../../lib/billing";
import { getApiErrorMessage } from "../../../../lib/api";
import { BillingHistorySkeleton } from "../../../../components/skeletons";

export default function BillingHistoryPage() {
  const { selectedOrganization } = useOrganizationContext();
  const organizationId = selectedOrganization?.id;
  const payments = useQuery({
    queryKey: ["payment-history", organizationId],
    enabled: Boolean(organizationId),
    queryFn: () => {
      if (!organizationId) throw new Error("Select an organization to view payment history.");
      return fetchPaymentHistory(organizationId);
    },
  });
  const plans = useQuery({
    queryKey: ["subscription-plans"],
    queryFn: fetchSubscriptionPlans,
  });
  const planNames = new Map((plans.data ?? []).map((plan) => [plan.id, plan.name]));

  return (
    <>
      <div className="page-heading">
        <div><h1>Payment history</h1><p>eSewa transactions for {selectedOrganization?.organizationName ?? "your organization"}.</p></div>
        <Link className="button button-secondary" href="/billing">Back to billing</Link>
      </div>
      {!selectedOrganization && <div className="empty"><div><strong>Select an organization</strong>Choose a workspace to view its payment history.</div></div>}
      {payments.isLoading && <BillingHistorySkeleton rows={4} />}
      {payments.isError && <p className="form-error" role="alert">{getApiErrorMessage(payments.error, "Payment history could not be loaded.")}</p>}
      {!payments.isLoading && !payments.isError && payments.data?.length === 0 && (
        <div className="empty"><div><strong>No payments yet</strong>Completed and pending eSewa transactions will appear here.</div></div>
      )}
      {payments.data?.length ? (
        <section className="panel billing-history">
          {payments.data.map((payment) => (
            <article className="billing-history-row" key={payment.id}>
              <div>
                <strong>{payment.planId ? planNames.get(payment.planId) ?? "Subscription plan" : "Payment"}</strong>
                <span>{new Date(payment.createdAt).toLocaleString()} · Ref {payment.transactionUUID}</span>
              </div>
              <strong>NPR {payment.amount}</strong>
              <span className={`badge ${payment.status === "SUCCESS" ? "green" : payment.status === "FAILED" ? "red" : "yellow"}`}>
                {payment.status}
              </span>
            </article>
          ))}
        </section>
      ) : null}
      {plans.isError && <p className="muted-copy">{getApiErrorMessage(plans.error, "Plan names could not be loaded.")}</p>}
    </>
  );
}

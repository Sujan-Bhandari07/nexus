"use client";

import Link from "next/link";
import { FormEvent, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import { useOrganizationContext } from "../../../../components/organization-context";
import { createPaymentCheckout, fetchSubscriptionPlans, type PaymentCheckout } from "../../../../lib/billing";
import { getApiErrorMessage } from "../../../../lib/api";
import { fetchCurrentProfile } from "../../../../lib/tasks";
import { Skeleton, TextSkeleton } from "../../../../components/skeletons";

export default function BillingPlansPage() {
  const { selectedOrganization } = useOrganizationContext();
  const [checkout, setCheckout] = useState<PaymentCheckout | null>(null);
  const [checkingOutPlanId, setCheckingOutPlanId] = useState("");
  const [checkoutError, setCheckoutError] = useState("");
  const plans = useQuery({ queryKey: ["subscription-plans"], queryFn: fetchSubscriptionPlans });
  const profile = useQuery({ queryKey: ["profile"], queryFn: fetchCurrentProfile });
  const isOrganizationAdmin = Boolean(
    selectedOrganization && profile.data?.id === selectedOrganization.admin,
  );

  async function beginCheckout(event: FormEvent<HTMLFormElement>, planId: string) {
    event.preventDefault();
    if (!selectedOrganization || !isOrganizationAdmin || checkingOutPlanId) return;
    setCheckingOutPlanId(planId);
    setCheckout(null);
    setCheckoutError("");
    try {
      const result = await createPaymentCheckout(selectedOrganization.id, planId);
      if (!result.paymentUrl || !result.fields.signature || !result.transactionUUID) {
        throw new Error("The payment service returned an incomplete eSewa checkout.");
      }
      setCheckout(result);
    } catch (error: unknown) {
      const message = getApiErrorMessage(error, "Unable to prepare eSewa checkout.");
      setCheckoutError(message);
      toast.error(message);
    } finally {
      setCheckingOutPlanId("");
    }
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Plans</h1><p>Choose a subscription for {selectedOrganization?.organizationName ?? "your organization"}.</p></div>
        <Link className="button button-secondary" href="/billing">Back to billing</Link>
      </div>

      {profile.isError && <p className="form-error" role="alert">{getApiErrorMessage(profile.error, "Your profile could not be loaded.")}</p>}
      {!isOrganizationAdmin && selectedOrganization && (
        <p className="muted-copy">Only the organization administrator can start a subscription checkout.</p>
      )}
      {!selectedOrganization && <div className="empty"><div><strong>Select an organization</strong>Choose a workspace before purchasing a subscription.</div></div>}
      {plans.isLoading && <div className="plan-grid" role="status" aria-label="Loading subscription plans">{[0, 1, 2].map((index) => <div className="panel plan-card billing-plan-card" key={index}><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-value" /><TextSkeleton lines={3} /><Skeleton className="skeleton-action" /></div>)}</div>}
      {plans.isError && <p className="form-error" role="alert">{getApiErrorMessage(plans.error, "Subscription plans could not be loaded.")}</p>}
      {!plans.isLoading && !plans.isError && plans.data?.length === 0 && (
        <div className="empty"><div><strong>No active plans</strong>There are no subscription plans available right now.</div></div>
      )}

      {plans.data?.length ? (
        <div className="plan-grid">
          {plans.data.map((plan) => {
            const amount = Number(plan.priceAmount);
            const payable = Number.isFinite(amount) && amount > 0;
            return (
              <article className="panel plan-card billing-plan-card" key={plan.id}>
                <h3>{plan.name}</h3>
                <strong>
                  {payable
                    ? new Intl.NumberFormat("en-NP", { style: "currency", currency: "NPR", maximumFractionDigits: 2 }).format(amount)
                    : plan.priceAmount === "0" ? "Free" : "Price unavailable"}
                </strong>
                <ul>
                  <li>Up to {plan.seatLimit} organization members</li>
                  <li>Subscription period: {plan.intervalDays} days</li>
                </ul>
                <form className="billing-plan-action" onSubmit={(event) => beginCheckout(event, plan.id)}>
                  <button
                    className="button button-primary"
                    disabled={!payable || !selectedOrganization || !isOrganizationAdmin || Boolean(checkingOutPlanId)}
                    type="submit"
                  >
                    {checkingOutPlanId === plan.id
                      ? "Preparing checkout..."
                      : payable ? "Pay with eSewa" : "Online checkout unavailable"}
                  </button>
                </form>
              </article>
            );
          })}
        </div>
      ) : null}

      {checkoutError && <p className="form-error billing-checkout-error" role="alert">{checkoutError}</p>}
      {checkout && (
        <section className="panel billing-checkout">
          <div className="panel-header"><h2>Checkout ready</h2><span className="badge yellow">Pending payment</span></div>
          <p>Continue to eSewa to pay NPR {checkout.amount}. Your subscription activates after eSewa confirms payment.</p>
          <form action={checkout.paymentUrl} method="post">
            {Object.entries(checkout.fields).map(([name, value]) => (
              <input key={name} name={name} type="hidden" value={value} />
            ))}
            <button className="button button-primary" type="submit">Continue to eSewa</button>
          </form>
        </section>
      )}
    </>
  );
}

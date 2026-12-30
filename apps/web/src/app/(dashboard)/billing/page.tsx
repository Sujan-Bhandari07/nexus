"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useOrganizationContext } from "../../../components/organization-context";
import { fetchOrganizationSubscription } from "../../../lib/billing";
import { getApiErrorMessage } from "../../../lib/api";
import { Skeleton } from "../../../components/skeletons";

export default function BillingPage() {
  const { selectedOrganization } = useOrganizationContext();
  const organizationId = selectedOrganization?.id;
  const subscription = useQuery({
    queryKey: ["subscription", organizationId],
    enabled: Boolean(organizationId),
    queryFn: () => {
      if (!organizationId) throw new Error("Select an organization to view its subscription.");
      return fetchOrganizationSubscription(organizationId);
    },
  });
  const subscriptionData = subscription.data ?? null;
  const plan = subscriptionData?.plan ?? null;
  const organizationMemberIds = selectedOrganization && Array.isArray(selectedOrganization.members)
    ? [selectedOrganization.admin, ...selectedOrganization.members].filter((memberId): memberId is string => typeof memberId === "string" && memberId.length > 0)
    : null;
  const seatCount = organizationMemberIds ? new Set(organizationMemberIds).size : null;
  const seatLimit =
    typeof plan?.seatLimit === "number" &&
    Number.isFinite(plan.seatLimit) &&
    plan.seatLimit >= 0
      ? plan.seatLimit
      : null;
  const renewalDate = subscriptionData?.currentPeriodEnd
    ? new Date(subscriptionData.currentPeriodEnd)
    : null;
  const hasValidRenewalDate = renewalDate && Number.isFinite(renewalDate.getTime());
  const daysUntilRenewal = hasValidRenewalDate
    ? Math.max(0, Math.ceil((renewalDate.getTime() - Date.now()) / 86_400_000))
    : null;
  const priceAmount = plan ? Number(plan.priceAmount) : Number.NaN;
  const planPrice =
    Number.isFinite(priceAmount) && priceAmount >= 0
      ? priceAmount === 0
        ? "Free"
        : new Intl.NumberFormat("en-NP", {
            style: "currency",
            currency: "NPR",
            maximumFractionDigits: 2,
          }).format(priceAmount)
      : null;

  return (
    <>
      <div className="page-heading">
        <div><h1>Billing</h1><p>Subscription and payment management for {selectedOrganization?.organizationName ?? "your workspace"}.</p></div>
        <Link className="button button-primary" href="/billing/plans">View plans</Link>
      </div>
      <div className="billing-grid">
        <section className="panel">
          <div className="panel-header">
            <h2>Current subscription</h2>
            <span className={`badge ${subscriptionData?.status === "ACTIVE" ? "green" : ""}`}>
              {subscriptionData?.status || (subscriptionData ? "Status unavailable" : "No subscription")}
            </span>
          </div>
          {!selectedOrganization ? (
            <div className="empty"><div><strong>Select an organization</strong>Choose a workspace to view its subscription.</div></div>
          ) : subscription.isLoading ? (
            <div className="billing-summary" role="status" aria-label="Loading subscription"><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-value" /><Skeleton className="skeleton-caption" /></div>
          ) : subscription.isError ? (
            <p className="form-error" role="alert">{getApiErrorMessage(subscription.error, "Subscription could not be loaded.")}</p>
          ) : !subscriptionData ? (
            <div className="empty"><div><strong>No active subscription</strong>Choose a plan to activate billing for this organization.</div></div>
          ) : (
            <div className="billing-summary">
              <strong>{plan?.name ?? "Plan information unavailable"}</strong>
              {plan && <span>{planPrice ?? "Price unavailable"} · {plan.intervalDays} day billing period</span>}
              <span>
                {daysUntilRenewal !== null && hasValidRenewalDate
                  ? renewalDate.getTime() > Date.now()
                    ? `Renews in ${daysUntilRenewal} days · through ${renewalDate.toLocaleDateString()}`
                    : `Billing period ended ${renewalDate.toLocaleDateString()}`
                  : "Renewal date unavailable."}
              </span>
              {!plan && <span role="status">This subscription has no available plan details. View plans or contact your organization administrator.</span>}
            </div>
          )}
        </section>
        <section className="panel">
          <div className="panel-header"><h2>Seat usage</h2></div>
          <div className="billing-summary">
            {!selectedOrganization ? (
              <span>Select an organization to view seat usage.</span>
            ) : (
              <>
                <strong>
                  {seatCount === null ? "Member count unavailable" : `${seatCount} members`}
                  {seatLimit !== null && ` / ${seatLimit} seats`}
                </strong>
                {subscription.isLoading ? (
                  <span className="billing-seat-skeleton" role="status" aria-label="Loading seat limit"><Skeleton className="skeleton-heading" /><Skeleton className="skeleton-caption" /></span>
                ) : subscription.isError ? (
                  <span>Seat availability cannot be shown until subscription details load.</span>
                ) : !subscriptionData ? (
                  <span>A subscription is required to show the included seat limit.</span>
                ) : seatLimit === null ? (
                  <span>The plan seat limit is unavailable.</span>
                ) : seatCount === null ? (
                  <span>Seat availability cannot be calculated because member data is unavailable.</span>
                ) : (
                  <span>{seatCount > seatLimit
                    ? `${seatCount - seatLimit} members over the current plan limit.`
                    : `${seatLimit - seatCount} seats available on the current plan.`}</span>
                )}
              </>
            )}
          </div>
        </section>
      </div>
      <section className="panel billing-history-link">
        <div className="panel-header"><h2>Payments</h2><Link href="/billing/history">View payment history</Link></div>
        <p className="muted-copy">Review verified eSewa payments for this organization.</p>
      </section>
    </>
  );
}

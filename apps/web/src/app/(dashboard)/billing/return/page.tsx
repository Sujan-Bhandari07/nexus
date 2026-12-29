"use client";

import Link from "next/link";
import { Suspense } from "react";
import { useQuery } from "@tanstack/react-query";
import { useSearchParams } from "next/navigation";
import { verifyPayment } from "../../../../lib/billing";
import { getApiErrorMessage } from "../../../../lib/api";

export default function BillingReturnPage() {
  return (
    <Suspense fallback={<div className="empty">Checking eSewa payment...</div>}>
      <BillingReturnContent />
    </Suspense>
  );
}

function BillingReturnContent() {
  const searchParams = useSearchParams();
  const transactionUUID = searchParams.get("transactionUUID") ?? "";
  const verification = useQuery({
    queryKey: ["payment-verification", transactionUUID],
    queryFn: () => verifyPayment(transactionUUID),
    enabled: Boolean(transactionUUID),
    retry: false,
    refetchOnWindowFocus: false,
  });
  const paymentStatus = verification.data?.payment.status;

  return (
    <section className="panel billing-return">
      <div className="panel-header"><h1>eSewa payment</h1></div>
      {!transactionUUID ? (
        <p className="form-error" role="alert">The payment return did not include a transaction reference.</p>
      ) : verification.isLoading ? (
        <div className="empty">Verifying the payment with eSewa...</div>
      ) : verification.isError ? (
        <>
          <p className="form-error" role="alert">{getApiErrorMessage(verification.error, "Payment verification failed.")}</p>
          <button className="button button-secondary" onClick={() => void verification.refetch()} type="button">Try verification again</button>
        </>
      ) : paymentStatus === "SUCCESS" ? (
        <div className="billing-result-success">
          <strong>Payment verified and subscription activated.</strong>
          <p>Your organization subscription is active. The payment reference is {transactionUUID}.</p>
        </div>
      ) : paymentStatus === "FAILED" ? (
        <div className="billing-result-failure">
          <strong>Payment was not completed.</strong>
          <p>The transaction remains recorded for your organization and its status is {paymentStatus ?? "pending"}.</p>
        </div>
      ) : (
        <div className="billing-result-pending">
          <strong>Payment confirmation is pending.</strong>
          <p>eSewa has not confirmed this payment yet. You can check again shortly.</p>
          <button className="button button-secondary" onClick={() => void verification.refetch()} type="button">Check again</button>
        </div>
      )}
      <Link className="button button-secondary billing-return-link" href="/billing">Return to billing</Link>
    </section>
  );
}

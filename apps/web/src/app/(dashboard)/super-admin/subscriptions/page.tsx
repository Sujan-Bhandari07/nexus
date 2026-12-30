"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api, getApiErrorMessage } from "../../../../lib/api";
import { TableSkeleton } from "../../../../components/skeletons";
type Subscription = { id: string; organizationId: string; organization: { organizationName: string }; status: string; currentPeriodEnd: string; plan: { name: string; priceAmount: string } };
type Result = { organization: { totalSubscriptions: number; activeSubscriptions: number; expiredSubscriptions: number; subscriptions: Subscription[]; planDistribution: Array<{ planName: string; count: number }> } };
export default function SubscriptionsPage() {
  const [plan, setPlan] = useState("");
  const query = useQuery({ queryKey: ["admin-subscriptions"], queryFn: async () => (await api.get<Result>("/super-admin/overview")).data });
  const subscriptions = (query.data?.organization.subscriptions ?? []).filter((item) => !plan || item.plan.name === plan);
  const plans = Array.from(new Set((query.data?.organization.subscriptions ?? []).map((item) => item.plan.name)));
  return <><div className="page-heading"><div><h1>Subscriptions</h1><p>Plan status, renewal dates, and subscription distribution.</p></div></div>{query.isPending ? <section className="panel"><TableSkeleton rows={6} columns={5} /></section> : query.isError ? <div className="panel"><p className="form-error">{getApiErrorMessage(query.error, "Could not load subscriptions.")}</p><button className="button" onClick={() => void query.refetch()}>Retry</button></div> : query.data ? <><div className="stats-grid"><Stat title="All subscriptions" value={query.data.organization.totalSubscriptions} /><Stat title="Active" value={query.data.organization.activeSubscriptions} /><Stat title="Expired" value={query.data.organization.expiredSubscriptions} /></div><section className="panel"><div className="panel-header"><h2>Recent subscriptions</h2><select className="select" value={plan} onChange={(event) => setPlan(event.target.value)}><option value="">All plans</option>{plans.map((name) => <option key={name}>{name}</option>)}</select></div>{subscriptions.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Organization</th><th>Plan</th><th>Status</th><th>Renewal</th><th>Plan value</th></tr></thead><tbody>{subscriptions.map((item) => <tr key={item.id}><td>{item.organization.organizationName}</td><td>{item.plan.name}</td><td>{item.status}</td><td>{new Date(item.currentPeriodEnd).toLocaleDateString()}</td><td>{money(Number(item.plan.priceAmount))}</td></tr>)}</tbody></table></div> : <div className="empty">No matching subscriptions.</div>}</section></> : null}</>;
}
function Stat({ title, value }: { title: string; value: number }) { return <article className="card stat-card"><header><span>{title}</span></header><strong>{value}</strong><footer>Subscription service data</footer></article>; }
function money(value: number) { return new Intl.NumberFormat(undefined, { style: "currency", currency: "NPR", maximumFractionDigits: 0 }).format(value || 0); }

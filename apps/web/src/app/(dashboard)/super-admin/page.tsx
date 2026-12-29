"use client";

import { useQuery } from "@tanstack/react-query";
import { graphqlRequest, unwrapGraphQL } from "../../../lib/graphql";

export default function SuperAdminPage() {
  const organizations = useQuery({
    queryKey:["super-admin-organizations"],
    queryFn: async () => {
      const result = await graphqlRequest<{ organizations: unknown }>("query Organizations { organizations }");
      return unwrapGraphQL<unknown[]>(result.organizations) ?? [];
    },
  });
  return (
    <><div className="page-heading"><div><h1>Platform overview</h1><p>Authorized super-admin workspace information.</p></div></div>
      <div className="stats-grid"><Stat title="Organizations" value={String(organizations.data?.length ?? 0)} /><Stat title="Users" value="—" /><Stat title="Subscriptions" value="—" /><Stat title="Revenue" value="—" /></div>
      <section className="panel"><div className="panel-header"><h2>Platform organizations</h2></div>{organizations.data?.length ? <div className="table-wrap"><table className="table"><thead><tr><th>Organization</th><th>Access</th></tr></thead><tbody>{organizations.data.map((organization, index) => <tr key={index}><td>{(organization as { organizationName?: string }).organizationName || "Organization"}</td><td><span className="badge">Authorized</span></td></tr>)}</tbody></table></div> : <div className="empty"><div><strong>No organizations loaded</strong>Platform-wide endpoints may require super-admin credentials.</div></div>}</section>
    </>
  );
}
function Stat({ title, value }: { title:string; value:string }) { return <article className="card stat-card"><header><span>{title}</span></header><strong>{value}</strong><footer>Backend source</footer></article>; }

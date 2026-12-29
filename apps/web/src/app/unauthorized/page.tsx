import Link from "next/link";

export default function UnauthorizedPage() {
  return <main style={{ minHeight:"100vh", display:"grid", placeItems:"center", padding:20 }}><div className="card" style={{ maxWidth:480, padding:28, textAlign:"center" }}><h1 style={{ margin:"0 0 8px" }}>Access denied</h1><p style={{ color:"var(--muted)" }}>You do not have permission to view this resource.</p><Link className="button" href="/dashboard">Return to dashboard</Link></div></main>;
}

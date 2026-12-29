export default function AccountSettingsPage() {
  return (
    <><div className="page-heading"><div><h1>Account</h1><p>Account security and session information.</p></div></div><section className="card settings-panel" style={{ padding:18 }}><div className="setting-row"><div><strong>Password</strong><span>Password reset API is not implemented in the current backend.</span></div><button className="button" disabled>Unavailable</button></div><div className="setting-row"><div><strong>Session</strong><span>Authentication uses the Nexus HTTP cookie.</span></div></div></section></>
  );
}

export default function NotificationSettingsPage() {
  return (
    <><div className="page-heading"><div><h1>Notification settings</h1><p>Backend notification preference endpoints are not currently available.</p></div></div><section className="card settings-panel" style={{ padding:18 }}><div className="setting-row"><div><strong>Email notifications</strong><span>Pending backend preference implementation.</span></div><button className="button" disabled>Unavailable</button></div><div className="setting-row"><div><strong>In-app notifications</strong><span>Delivered through the notification API.</span></div><span className="badge green">Enabled</span></div></section></>
  );
}

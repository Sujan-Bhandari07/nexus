"use client";

import Link from "next/link";

export default function SettingsPage() {
  return (
    <>
      <div className="page-heading"><div><h1>Settings</h1><p>Manage your account and workspace preferences.</p></div></div>
      <div className="settings-layout">
        <nav className="card settings-nav" aria-label="Settings">
          <Link className="active" href="/settings">Profile</Link>
          <Link href="/settings/account">Account</Link>
          <Link href="/settings/notifications">Notifications</Link>
          <Link href="/settings/appearance">Appearance</Link>
        </nav>
        <section className="card settings-panel" style={{ padding:18 }}>
          <div className="setting-row"><div><strong>Profile information</strong><span>Update full name and profile picture from your account settings.</span></div><Link className="button" href="/settings/profile">Edit profile</Link></div>
          <div className="setting-row"><div><strong>Notification preferences</strong><span>No backend preference API is currently implemented.</span></div><Link className="button" href="/settings/notifications">Configure</Link></div>
          <div className="setting-row"><div><strong>Appearance</strong><span>Nexus uses a restrained dark interface.</span></div><Link className="button" href="/settings/appearance">Appearance</Link></div>
        </section>
      </div>
    </>
  );
}

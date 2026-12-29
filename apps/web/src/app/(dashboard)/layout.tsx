import { AppShell } from "../../components/app-shell";
import { OrganizationProvider } from "../../components/organization-context";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <OrganizationProvider>
      <AppShell>{children}</AppShell>
    </OrganizationProvider>
  );
}

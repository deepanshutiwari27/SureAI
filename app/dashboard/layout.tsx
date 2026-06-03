import { AppShell } from "@/components/app/app-shell";
import { getUsageSummary, requireAppUser } from "@/lib/app-data";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const user = await requireAppUser();
  const usage = await getUsageSummary(user.id);

  return (
    <AppShell user={user} usage={usage} flush>
      {children}
    </AppShell>
  );
}

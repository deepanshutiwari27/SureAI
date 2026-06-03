import { DashboardClient } from "@/components/app/dashboard-client";
import { getUsageSummary, requireAppUser } from "@/lib/app-data";
import { isSupabaseConfigured, modelProviders, workModes } from "@/lib/config";
import { isLocalPreviewEnabled } from "@/lib/config";
import { getApiKeyConfigMap } from "@/lib/model-api";

export default async function DashboardPage() {
  const user = await requireAppUser();
  const usage = await getUsageSummary(user.id);
  const apiKeysConfig = getApiKeyConfigMap();

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {!isSupabaseConfigured() && isLocalPreviewEnabled() ? (
        <div className="shrink-0 border-b border-amber-200/80 bg-amber-50 px-4 py-1.5 text-center text-xs text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          Development preview — configure Supabase for real auth and persistence
        </div>
      ) : null}
      <DashboardClient
        providers={modelProviders}
        modes={workModes}
        plan={usage.plan}
        usage={usage}
        apiKeysConfig={apiKeysConfig}
      />
    </div>
  );
}


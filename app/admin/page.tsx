import { redirect } from "next/navigation";
import { AppShell } from "@/components/app/app-shell";
import { getAppUser } from "@/lib/app-data";
import { getAdminEmails, isAdminEmail, isRazorpayConfigured, isSupabaseConfigured, modelProviders, workModes } from "@/lib/config";
import { getApiKeyConfigMap } from "@/lib/model-api";

export default async function AdminPage() {
  const user = await getAppUser();
  if (!user) redirect("/login");
  if (!isAdminEmail(user.email)) redirect("/dashboard");

  return (
    <AppShell user={user}>
      <div className="grid gap-6">
        <div>
          <h1 className="text-4xl font-black">Admin</h1>
          <p className="mt-2 font-mono text-muted dark:text-zinc-500">Manage production configuration and predefined product surfaces.</p>
        </div>

        <section className="grid gap-4 lg:grid-cols-5">
          <StatusCard label="Supabase" ready={isSupabaseConfigured()} />
          <StatusCard label="OpenAI" ready={getApiKeyConfigMap().openai} />
          <StatusCard label="Google" ready={getApiKeyConfigMap().google} />
          <StatusCard label="Razorpay" ready={isRazorpayConfigured()} />
          <StatusCard label="Admin allowlist" ready={getAdminEmails().length > 0} />
        </section>

        <section className="rounded-lg border-2 border-line bg-white p-5 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
          <h2 className="text-lg font-black">Predefined modes</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {workModes.map((mode) => (
              <article className="rounded-lg border-2 border-line bg-canvas p-4 dark:border-night-line dark:bg-night" key={mode.id}>
                <div className="flex items-center justify-between gap-3">
                  <strong>{mode.name}</strong>
                  <span className="rounded-full border-2 border-line bg-white px-2 py-1 text-xs font-black text-muted dark:border-night-line dark:bg-night-panel dark:text-zinc-400">{mode.freeAccess ? "Free access" : "Pro"}</span>
                </div>
                <p className="mt-2 text-sm leading-6 text-muted dark:text-zinc-400">{mode.goal}</p>
                <p className="mt-3 text-xs text-muted dark:text-zinc-500">{mode.agentStrategy}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-lg border-2 border-line bg-white p-5 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
          <h2 className="text-lg font-black">Provider/model catalog</h2>
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {modelProviders.map((provider) => (
              <article className="rounded-lg border-2 border-line bg-canvas p-4 dark:border-night-line dark:bg-night" key={provider.id}>
                <div className="flex items-center justify-between gap-3">
                  <strong>{provider.name}</strong>
                  <span className="rounded-full border-2 border-line bg-white px-2 py-1 text-xs font-black text-muted dark:border-night-line dark:bg-night-panel dark:text-zinc-400">{provider.status}</span>
                </div>
                <p className="mt-2 text-sm text-muted dark:text-zinc-400">{provider.plan}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {provider.models.map((model) => (
                    <span className="rounded-md border-2 border-line bg-white px-2 py-1 text-xs dark:border-night-line dark:bg-night-panel" key={model}>
                      {model}
                    </span>
                  ))}
                </div>
              </article>
            ))}
          </div>
        </section>

        <section className="rounded-lg border-2 border-line bg-white p-5 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
          <h2 className="text-lg font-black">genericAgent GitHub repo</h2>
          <p className="mt-2 text-sm leading-6 text-muted dark:text-zinc-400">
            Configure `GITHUB_TOKEN`, `GENERIC_AGENT_REPO_OWNER`, `GENERIC_AGENT_REPO_NAME`, and
            `GENERIC_AGENT_DEFAULT_BRANCH`. The status endpoint is available at `/api/generic-agent/status`.
          </p>
        </section>
      </div>
    </AppShell>
  );
}

function StatusCard({ label, ready }: { label: string; ready: boolean }) {
  return (
    <article className="rounded-lg border-2 border-line bg-white p-5 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
      <span className="text-sm text-muted dark:text-zinc-500">{label}</span>
      <strong className="mt-2 block text-2xl font-black">{ready ? "Configured" : "Missing"}</strong>
    </article>
  );
}

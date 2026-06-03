import { UsageMeter } from "@/components/app/usage-meter";
import { getUsageSummary, requireAppUser } from "@/lib/app-data";

export default async function UsagePage() {
  const user = await requireAppUser();
  const usage = await getUsageSummary(user.id);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-4xl font-black">Usage</h1>
        <p className="mt-2 font-mono text-muted dark:text-zinc-500">Daily limits for Free and Pro are shown here.</p>
      </div>
      <UsageMeter usage={usage} />
      <section className="grid gap-4 md:grid-cols-2">
        <article className="rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
          <h2 className="text-2xl font-black">Free</h2>
          <p className="mt-3 font-mono text-base text-muted dark:text-zinc-400">One run per day, regardless of token size.</p>
        </article>
        <article className="rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
          <h2 className="text-2xl font-black">Pro</h2>
          <p className="mt-3 font-mono text-base text-muted dark:text-zinc-400">830 credits per day with a $0.83 daily budget.</p>
        </article>
      </section>
    </div>
  );
}

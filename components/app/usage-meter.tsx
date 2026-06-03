import type { UsageSummary } from "@/lib/types";

export function UsageMeter({ usage }: { usage: UsageSummary }) {
  const isFree = usage.plan === "free";
  const used = isFree ? usage.runsToday : usage.creditsToday;
  const totalCredits = usage.proDailyCredits + usage.creditBalance;
  const remainingCredits = Math.max(0, totalCredits - usage.creditsToday);
  const percent = isFree ? 0 : totalCredits === 0 ? 0 : Math.min(100, Math.round((used / totalCredits) * 100));

  return (
    <section className="rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="text-2xl font-black">Subscription usage</h2>
          <p className="mt-2 font-mono text-base text-muted dark:text-zinc-400">
            {isFree ? "Free plan allows one run per day." : "Pro fair use is based on daily credits plus purchased credits."}
          </p>
        </div>
        <span className="rounded-full border-2 border-line bg-canvas px-4 py-2 text-base font-black capitalize text-ink dark:border-night-line dark:bg-night dark:text-zinc-100">{usage.plan}</span>
      </div>
      <div className="mt-6 h-4 rounded-full border-2 border-line bg-canvas dark:border-night-line dark:bg-white/10">
        <div className="h-full rounded-full bg-forest transition-all duration-500" style={{ width: `${percent}%` }} />
      </div>
      <div className="mt-4 space-y-3 text-base text-muted dark:text-zinc-400">
        <div className="flex justify-between">
          <span>{isFree ? `${usage.runsToday} run used` : `${usage.creditsToday.toLocaleString()} credits used`}</span>
          <span>{isFree ? `${usage.freeRunLimit} run/day` : `${totalCredits.toLocaleString()} credits total`}</span>
        </div>
        {!isFree ? (
          <div className="flex justify-between">
            <span>Purchased credits</span>
            <span>{usage.creditBalance.toLocaleString()}</span>
          </div>
        ) : null}
        {!isFree ? (
          <div className="flex justify-between">
            <span>Remaining credits</span>
            <span>{remainingCredits.toLocaleString()}</span>
          </div>
        ) : null}
      </div>
    </section>
  );
}

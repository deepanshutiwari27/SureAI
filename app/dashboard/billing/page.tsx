import Link from "next/link";
import { pricingPlans, isRazorpayConfigured, isRazorpayCreditsConfigured } from "@/lib/config";
import { getUsageSummary, requireAppUser } from "@/lib/app-data";

export default async function BillingPage() {
  const user = await requireAppUser();
  const usage = await getUsageSummary(user.id);

  return (
    <div className="grid gap-6">
      <div>
        <h1 className="text-3xl font-semibold">Subscription</h1>
        <p className="mt-2 text-muted dark:text-zinc-500">Current plan: <span className="font-medium capitalize text-ink dark:text-zinc-100">{usage.plan}</span></p>
      </div>

      {!isRazorpayConfigured() ? (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-base text-amber-900 dark:border-amber-500/20 dark:bg-amber-500/10 dark:text-amber-200">
          Add Razorpay keys and Pro plan ID to `.env.local` before checkout can run.
        </div>
      ) : null}

      <section className="grid gap-4 xl:grid-cols-2">
        {usage.plan === "pro" ? (
          <article className="rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
            <div>
              <h2 className="text-2xl font-black">Purchased credits</h2>
              <p className="mt-3 text-base text-muted dark:text-zinc-400">
                {usage.creditBalance.toLocaleString()} credits available to supplement your daily Pro allowance.
              </p>
            </div>
            <form action="/api/razorpay/credits" method="post" className="mt-6">
              <button
                className="w-full rounded-full border-2 border-line bg-forest px-5 py-3.5 text-base font-black text-white shadow-panel hover:bg-moss disabled:opacity-40 dark:border-night-line"
                disabled={!isRazorpayCreditsConfigured()}
                type="submit"
              >
                Buy credits
              </button>
            </form>
            {!isRazorpayCreditsConfigured() ? (
              <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">
                Configure `RAZORPAY_CREDIT_AMOUNT_PAISE` to enable credit top-ups.
              </p>
            ) : null}
          </article>
        ) : (
          <article className="rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
            <div>
              <h2 className="text-2xl font-black">Buy credits</h2>
              <p className="mt-3 text-base text-muted dark:text-zinc-400">
                Upgrade to Pro first to buy credits and use them alongside your daily allowance.
              </p>
            </div>
          </article>
        )}
      </section>

      <section className="grid gap-4 xl:grid-cols-3">
        {pricingPlans.map((plan) => (
          <article className="flex min-h-[340px] flex-col rounded-3xl border-2 border-line bg-white p-7 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none" key={plan.id}>
            <h2 className="text-2xl font-black">{plan.name}</h2>
            <p className="mt-3 font-mono text-base leading-7 text-muted dark:text-zinc-400">{plan.description}</p>
            <strong className="mt-5 text-4xl">{plan.price}</strong>
            <ul className="mt-5 grid gap-2 text-base text-muted dark:text-zinc-400">
              {plan.features.map((feature) => (
                <li key={feature}>{feature}</li>
              ))}
            </ul>
            {plan.id === "pro" ? (
              <form action="/api/razorpay/checkout" method="post" className="mt-auto">
                <button
                  className="w-full rounded-full border-2 border-line bg-forest px-5 py-3.5 text-base font-black text-white shadow-panel hover:bg-moss disabled:opacity-40 dark:border-night-line"
                  disabled={!isRazorpayConfigured()}
                  type="submit"
                >
                  Upgrade to Pro
                </button>
              </form>
            ) : (
              <Link className="mt-auto rounded-full border-2 border-line bg-white px-5 py-3.5 text-center text-base font-black shadow-panel hover:-translate-y-0.5 dark:border-night-line dark:bg-night dark:text-zinc-100" href={plan.id === "custom" ? "mailto:team@sureai.example" : "/dashboard"}>
                {plan.cta}
              </Link>
            )}
          </article>
        ))}
      </section>
    </div>
  );
}

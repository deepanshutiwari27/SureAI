import Link from "next/link";
import { ArrowRight, Check, Gauge, GitBranch, ShieldCheck, Sparkles, Zap } from "lucide-react";
import { pricingPlans } from "@/lib/config";

const features = [
  {
    icon: Gauge,
    title: "Score every run",
    body: "See plan status, credits, token estimates, and the exact model path behind each answer."
  },
  {
    icon: GitBranch,
    title: "Route with genericAgent",
    body: "Send compact task context through one shared agent layer instead of repeating the same setup forever."
  },
  {
    icon: ShieldCheck,
    title: "Keep keys server-side",
    body: "Provider credentials stay behind your routes while users get a clean workspace."
  }
];

const leaderboard = [
  ["True", "gpt-4o-mini", "1 run"],
  ["Research", "gpt-5.5", "Pro"],
  ["Deep Work", "o4-mini", "Pro"],
  ["Fast", "gpt-4o-mini", "Free"]
];

export default function MarketingPage() {
  return (
    <main className="min-h-screen overflow-hidden bg-canvas text-ink">
      <header className="mx-auto flex max-w-6xl items-center justify-between px-5 py-5">
        <Link href="/" className="flex items-center gap-3">
          <span className="grid h-12 w-12 place-items-center rounded-lg border-2 border-line bg-white text-xl font-black shadow-panel">
            S
          </span>
          <span className="text-xl font-black">SureAI</span>
        </Link>
        <nav className="flex items-center gap-3">
          <Link className="rounded-full border-2 border-line bg-white px-5 py-3 text-sm font-black shadow-panel hover:-translate-y-0.5" href="#pricing">
            Pricing
          </Link>
          <Link className="hidden rounded-full border-2 border-line bg-white px-5 py-3 text-sm font-black shadow-panel hover:-translate-y-0.5 sm:inline-flex" href="/login">
            Log in
          </Link>
          <Link className="sticker-button rounded-full px-5 py-3 text-sm font-black" href="/signup">
            Sign up
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 text-center lg:pb-20">
        <p className="mx-auto mb-7 inline-flex items-center gap-2 rounded-full border-2 border-line bg-white px-4 py-2 font-mono text-xs font-bold shadow-panel">
          <Sparkles className="h-4 w-4 text-forest" />
          AI model ops without the office chair energy
        </p>
        <h1 className="brand-display mx-auto max-w-5xl text-6xl leading-none sm:text-7xl lg:text-8xl">
          Run AI like you mean it
        </h1>
        <p className="mx-auto mt-8 max-w-2xl font-mono text-lg leading-9">
          Turn SureAI into the bright, opinionated dashboard for model subscriptions, modes, credits, and run history.
        </p>
        <div className="mt-9 flex flex-wrap justify-center gap-4">
          <Link className="sticker-button inline-flex items-center gap-2 rounded-full px-7 py-4 text-base font-black" href="/signup">
            Start free
            <ArrowRight className="h-5 w-5" />
          </Link>
          <Link className="rounded-full border-2 border-line bg-white px-7 py-4 font-black shadow-panel hover:-translate-y-0.5" href="/login">
            Open dashboard
          </Link>
        </div>
        <p className="mt-5 font-mono text-xs text-muted">Demo login is available in development.</p>

        <div className="mt-16 grid gap-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
          <div className="-rotate-2 rounded-lg border-2 border-line bg-white p-3 shadow-panel-lg">
            <div className="overflow-hidden rounded-md border-2 border-line bg-[#111] text-left text-white">
              <div className="flex items-center gap-2 border-b-2 border-white/20 bg-[#24201e] px-4 py-3 font-mono text-xs">
                <span className="h-3 w-3 rounded-full bg-forest" />
                <span className="h-3 w-3 rounded-full bg-[#ffd966]" />
                <span className="h-3 w-3 rounded-full bg-[#6adf79]" />
                <span className="ml-auto">SureAI / True Mode</span>
              </div>
              <div className="grid gap-4 p-5 font-mono text-sm leading-7">
                <p className="rounded border border-white/15 bg-white/10 p-3">
                  Give the shortest complete answer, grounded in evidence.
                </p>
                <div className="grid grid-cols-3 gap-3 text-center">
                  <Metric label="raw" value="12.4k" />
                  <Metric label="optimized" value="5.5k" />
                  <Metric label="saved" value="55%" />
                </div>
              </div>
            </div>
          </div>

          <div className="rotate-1 rounded-lg border-2 border-line bg-white p-5 text-left shadow-panel-lg">
            <div className="mb-5 flex items-center justify-between">
              <h2 className="text-2xl font-black">Mode board</h2>
              <span className="rounded-full border-2 border-line bg-canvas px-3 py-1 font-mono text-xs font-bold">LIVE</span>
            </div>
            <div className="grid gap-3">
              {leaderboard.map(([mode, model, access], index) => (
                <div className="grid grid-cols-[2rem_1fr_auto] items-center gap-3 rounded-md border-2 border-line bg-canvas p-3 font-mono text-sm" key={mode}>
                  <span className="font-black">{index + 1}</span>
                  <div>
                    <strong className="block font-sans text-base">{mode}</strong>
                    <span className="text-muted">{model}</span>
                  </div>
                  <span className="rounded-full border-2 border-line bg-white px-3 py-1 text-xs font-bold">{access}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="border-y-2 border-line bg-white py-16">
        <div className="mx-auto grid max-w-6xl gap-5 px-5 md:grid-cols-3">
          {features.map((feature) => (
            <article className="rounded-lg border-2 border-line bg-canvas p-6 shadow-panel" key={feature.title}>
              <feature.icon className="h-8 w-8 text-forest" />
              <h2 className="mt-5 text-2xl font-black">{feature.title}</h2>
              <p className="mt-3 font-mono text-sm leading-7 text-muted">{feature.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="pricing" className="mx-auto max-w-6xl px-5 py-16">
        <div className="mb-9 text-center">
          <p className="font-mono text-sm font-bold text-muted">Simple plans. Loud buttons.</p>
          <h2 className="mt-2 text-5xl font-black">Pricing</h2>
        </div>
        <div className="grid gap-5 md:grid-cols-3">
          {pricingPlans.map((plan) => (
            <article className="flex min-h-[330px] flex-col rounded-lg border-2 border-line bg-white p-6 shadow-panel" key={plan.id}>
              <h3 className="text-2xl font-black">{plan.name}</h3>
              <p className="mt-3 font-mono text-sm leading-7 text-muted">{plan.description}</p>
              <strong className="mt-5 block text-4xl">{plan.price}</strong>
              <ul className="mt-6 grid gap-3 text-sm">
                {plan.features.map((feature) => (
                  <li className="flex gap-2" key={feature}>
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-forest" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>
              <Link
                className="mt-auto inline-flex justify-center rounded-full border-2 border-line bg-forest px-4 py-3 font-black text-white shadow-panel hover:-translate-y-0.5"
                href={plan.id === "custom" ? "mailto:team@sureai.example" : "/signup"}
              >
                {plan.cta}
              </Link>
            </article>
          ))}
        </div>
      </section>

      <footer className="border-t-2 border-line bg-white px-5 py-8">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 font-mono text-sm">
          <strong className="font-sans text-lg">SureAI</strong>
          <span>Supabase, Razorpay, modes, credits, and history in one place.</span>
          <Zap className="h-5 w-5 text-forest" />
        </div>
      </footer>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-white/15 bg-white/10 p-3">
      <strong className="block text-lg text-white">{value}</strong>
      <span className="text-[10px] uppercase text-zinc-400">{label}</span>
    </div>
  );
}

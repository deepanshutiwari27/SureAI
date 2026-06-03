"use client";

import { useEffect, useRef, useMemo, useState } from "react";
import {
  ChevronDown,
  Loader2,
  Lock,
  PanelRight,
  Send,
  Sparkles,
  Trash2,
  User,
  X
} from "lucide-react";
import { MarkdownContent } from "@/components/app/markdown-content";
import { getDefaultModelForMode, getModelPricing, dollarsToCr } from "@/lib/config";
import type { ModelProvider, PlanId, UsageSummary, WorkMode } from "@/lib/types";

type DashboardClientProps = {
  providers: ModelProvider[];
  modes: WorkMode[];
  plan: PlanId;
  usage: UsageSummary;
  apiKeysConfig?: Record<string, boolean>;
};

type MessageMetric = {
  roughTokens: number;
  optimizedTokens: number;
  savedTokens: number;
  savingsPercent: number;
  simulated: boolean;
  costDollars: number;
  costCredits: number;
};

type Message = {
  id: string;
  role: "user" | "assistant";
  content: string;
  modeId?: string;
  providerId?: string;
  modelName?: string;
  metrics?: MessageMetric;
  timestamp: Date;
};

const defaultApiKeysConfig = {
  openai: false,
  google: false
};

export function DashboardClient({
  providers,
  modes,
  plan,
  usage,
  apiKeysConfig = defaultApiKeysConfig
}: DashboardClientProps) {
  const initialModeId = modes[0]?.id || "true";
  const [modeId, setModeId] = useState(initialModeId);
  const [providerId, setProviderId] = useState(providers[0]?.id || "openai");
  const provider = providers.find((p) => p.id === providerId) || providers[0];
  const [modelName, setModelName] = useState(() =>
    getDefaultModelForMode(initialModeId, provider?.models ?? [])
  );
  const [task, setTask] = useState("");
  const [context, setContext] = useState("");
  const [showContext, setShowContext] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [usageState, setUsageState] = useState<UsageSummary>(usage);

  const [messages, setMessages] = useState<Message[]>([
    {
      id: "welcome",
      role: "assistant",
      content:
        "Ask anything. Choose **mode** and **model** in the sidebar (or panel on mobile), then type below.",
      timestamp: new Date()
    }
  ]);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const mode = useMemo(() => modes.find((m) => m.id === modeId) || modes[0], [modeId, modes]);
  const allowed = usageState.plan !== "free" || mode?.freeAccess;
  const isKeyConfigured = apiKeysConfig[providerId as keyof typeof apiKeysConfig] ?? false;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  function handleModeChange(nextModeId: string) {
    setModeId(nextModeId);
    setModelName(getDefaultModelForMode(nextModeId, provider?.models ?? []));
  }

  function handleProviderChange(nextProviderId: string) {
    const nextProvider = providers.find((p) => p.id === nextProviderId) || providers[0];
    setProviderId(nextProvider?.id || nextProviderId);
    setModelName(getDefaultModelForMode(modeId, nextProvider?.models ?? []));
  }

  function handleClearHistory() {
    setMessages([
      {
        id: "welcome",
        role: "assistant",
        content: "Conversation cleared. Pick a mode and model, then send a message.",
        timestamp: new Date()
      }
    ]);
    setError("");
  }

  async function executeRun(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!task.trim()) return;
    if (!allowed) {
      setError(`${mode?.name} mode requires Pro subscription.`);
      return;
    }

    const userMsgId = `user-${Date.now()}`;
    const assistantMsgId = `assistant-${Date.now()}`;
    const userPrompt = task;
    const userContext = context;

    setMessages((prev) => [
      ...prev,
      {
        id: userMsgId,
        role: "user",
        content: userPrompt,
        modeId,
        providerId,
        modelName,
        timestamp: new Date()
      }
    ]);

    setTask("");
    setLoading(true);
    setError("");

    try {
      const response = await fetch("/api/runs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modeId,
          providerId,
          modelName,
          userTask: userPrompt,
          context: userContext
        })
      });

      const payload = await response.json();
      const payloadError = payload?.error as string | undefined;
      const text = typeof payload?.text === "string" ? payload.text : "";
      const contextCompressed = payload?.contextCompressed === true;
      const compressedContext =
        contextCompressed && typeof payload?.compressedContext === "string"
          ? payload.compressedContext
          : "";

      if (!response.ok || payloadError || !text) {
        const message = payloadError || "Run execution failed.";
        setError(message);
        setMessages((prev) => [
          ...prev,
          {
            id: assistantMsgId,
            role: "assistant",
            content: `**Error:** ${message}`,
            timestamp: new Date()
          }
        ]);
        return;
      }

      if (compressedContext) {
        setContext(compressedContext);
        setShowContext(true);
      }

      setMessages((prev) => [
        ...(contextCompressed
          ? [
              {
                id: `context-compressed-${Date.now()}`,
                role: "assistant" as const,
                content:
                  "Context exceeded 128k tokens, so True mode compressed it and started a fresh chat with the compressed context.",
                timestamp: new Date()
              },
              {
                id: userMsgId,
                role: "user" as const,
                content: userPrompt,
                modeId,
                providerId,
                modelName,
                timestamp: new Date()
              }
            ]
          : prev),
        {
          id: assistantMsgId,
          role: "assistant",
          content: text,
          modeId,
          providerId,
          modelName,
          metrics: {
            roughTokens: payload.roughTokens,
            optimizedTokens: payload.optimizedTokens,
            savedTokens: payload.savedTokens,
            savingsPercent: payload.savingsPercent,
            simulated: payload.simulated,
            costDollars: payload.costDollars ?? 0,
            costCredits: payload.costCredits ?? 0
          },
          timestamp: new Date()
        }
      ]);

      setUsageState((prev) => {
        const isFree = prev.plan === "free";
        const runCostDollars = payload.costDollars ?? 0;
        const newDollars = prev.dollarsToday + runCostDollars;
        return {
          ...prev,
          runsToday: isFree ? prev.runsToday + 1 : prev.runsToday,
          tokensToday: isFree ? prev.tokensToday : prev.tokensToday + payload.optimizedTokens,
          dollarsToday: newDollars,
          creditsToday: dollarsToCr(newDollars),
          creditBalance: payload.creditBalance ?? prev.creditBalance
        };
      });
    } catch {
      setError("Failed to call API route.");
      setMessages((prev) => [
        ...prev,
        {
          id: assistantMsgId,
          role: "assistant",
          content: "**Network error:** Could not reach the server.",
          timestamp: new Date()
        }
      ]);
    } finally {
      setLoading(false);
    }
  }

  const isFree = usageState.plan === "free";
  const totalCredits = usageState.proDailyCredits + usageState.creditBalance;
  const limitValue = isFree ? usageState.freeRunLimit : totalCredits;
  const currentUsed = isFree ? usageState.runsToday : usageState.creditsToday;
  const usagePercentage = Math.min(100, Math.round((currentUsed / (limitValue || 1)) * 100));

  const sidebar = (
    <SettingsSidebar
      modes={modes}
      modeId={modeId}
      onModeChange={handleModeChange}
      mode={mode}
      plan={plan}
      provider={provider}
      providers={providers}
      providerId={providerId}
      onProviderChange={handleProviderChange}
      modelName={modelName}
      setModelName={setModelName}
      allowed={allowed}
      isKeyConfigured={isKeyConfigured}
      showContext={showContext}
      setShowContext={setShowContext}
      usageState={usageState}
      usagePercentage={usagePercentage}
      totalCredits={totalCredits}
      onClear={handleClearHistory}
      onClose={() => setSidebarOpen(false)}
      showClose={sidebarOpen}
    />
  );

  return (
    <div className="relative flex min-h-0 flex-1 bg-canvas/70 dark:bg-night">
      {/* ── Chat (primary) ── */}
      <section className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center justify-between gap-4 border-b-2 border-line bg-white/95 px-5 py-4 shadow-sm dark:border-night-line dark:bg-night-panel/95">
          <div className="min-w-0">
            <h1 className="text-2xl font-black leading-tight text-zinc-900 dark:text-zinc-100">Chat</h1>
            <p className="mt-1 truncate font-mono text-sm text-zinc-500">
              {mode?.name} · {modelName}
              {!isKeyConfigured ? " · simulated" : ""}
            </p>
          </div>
          <button
            type="button"
            className="inline-flex items-center gap-2 rounded-full border-2 border-line bg-white px-4 py-2 text-sm font-black text-zinc-700 shadow-panel hover:-translate-y-0.5 lg:hidden dark:border-night-line dark:bg-night dark:text-zinc-300"
            onClick={() => setSidebarOpen(true)}
          >
            <PanelRight className="h-4 w-4" />
            Settings
          </button>
        </header>

        <div className="flex-1 overflow-y-auto px-4 py-6 md:px-8">
          <div className="mx-auto max-w-4xl space-y-6">
            {messages.map((message) => (
              <ChatMessage key={message.id} message={message} />
            ))}
            {loading ? (
              <div className="flex items-center gap-2 text-base text-zinc-500">
                <Loader2 className="h-4 w-4 animate-spin text-forest" />
                Thinking…
              </div>
            ) : null}
            <div ref={messagesEndRef} />
          </div>
        </div>

        {error ? (
          <div className="mx-5 mb-3 rounded-2xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-900/50 dark:bg-red-950/30 dark:text-red-300">
            {error}
          </div>
        ) : null}

        <footer className="shrink-0 border-t-2 border-line bg-canvas px-4 py-4 dark:border-night-line dark:bg-night">
          <form onSubmit={executeRun} className="mx-auto max-w-4xl">
            {showContext ? (
              <textarea
                className="mb-3 min-h-[72px] w-full resize-none rounded-2xl border-2 border-line bg-white px-4 py-3 font-mono text-sm outline-none focus:border-forest dark:border-night-line dark:bg-night-panel dark:text-zinc-100"
                value={context}
                onChange={(e) => setContext(e.target.value)}
                placeholder="Optional context (saved with this run)"
              />
            ) : null}
            <div className="flex items-end gap-3 rounded-[1.5rem] border-2 border-line bg-white py-3 pl-5 pr-3 shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none">
              <textarea
                className="max-h-44 min-h-[32px] flex-1 resize-none bg-transparent py-1.5 text-lg leading-relaxed outline-none placeholder:text-zinc-400 dark:text-zinc-100"
                value={task}
                onChange={(e) => setTask(e.target.value)}
                placeholder="Message…"
                required
                disabled={loading}
                rows={1}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    e.currentTarget.form?.requestSubmit();
                  }
                }}
              />
              <button
                type="submit"
                disabled={!allowed || loading || !task.trim()}
                className="mb-0.5 inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-line bg-forest text-white hover:bg-moss disabled:opacity-40 dark:border-night-line"
                aria-label="Send"
              >
                {loading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Send className="h-5 w-5" />}
              </button>
            </div>
          </form>
        </footer>
      </section>

      {/* ── Desktop sidebar ── */}
      <aside className="hidden w-[320px] shrink-0 flex-col border-l-2 border-line bg-white dark:border-night-line dark:bg-night-panel lg:flex">
        {sidebar}
      </aside>

      {/* ── Mobile sidebar overlay ── */}
      {sidebarOpen ? (
        <>
          <button
            type="button"
            className="fixed inset-0 z-40 bg-black/40 lg:hidden"
            aria-label="Close settings"
            onClick={() => setSidebarOpen(false)}
          />
          <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(340px,90vw)] flex-col border-l-2 border-line bg-white shadow-panel-lg dark:border-night-line dark:bg-night-panel lg:hidden">
            {sidebar}
          </aside>
        </>
      ) : null}
    </div>
  );
}

function SettingsSidebar({
  modes,
  modeId,
  onModeChange,
  mode,
  plan,
  provider,
  providers,
  providerId,
  onProviderChange,
  modelName,
  setModelName,
  allowed,
  isKeyConfigured,
  showContext,
  setShowContext,
  usageState,
  usagePercentage,
  totalCredits,
  onClear,
  onClose,
  showClose
}: {
  modes: WorkMode[];
  modeId: string;
  onModeChange: (id: string) => void;
  mode?: WorkMode;
  plan: PlanId;
  provider?: ModelProvider;
  providers: ModelProvider[];
  providerId: string;
  onProviderChange: (id: string) => void;
  modelName: string;
  setModelName: (name: string) => void;
  allowed: boolean;
  isKeyConfigured: boolean;
  showContext: boolean;
  setShowContext: (v: boolean) => void;
  usageState: UsageSummary;
  usagePercentage: number;
  totalCredits: number;
  onClear: () => void;
  onClose?: () => void;
  showClose?: boolean;
}) {
  return (
    <div className="flex h-full flex-col overflow-y-auto">
      <div className="flex items-center justify-between border-b-2 border-line px-5 py-4 dark:border-night-line">
        <span className="font-mono text-sm font-black uppercase text-zinc-500">Settings</span>
        {showClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-full border-2 border-transparent p-2 text-zinc-500 hover:border-line hover:bg-canvas dark:hover:border-night-line dark:hover:bg-night"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        ) : null}
      </div>

      <ToggleSection title="Mode" defaultOpen>
        <select
          value={modeId}
          onChange={(e) => onModeChange(e.target.value)}
          className="w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-base dark:border-night-line dark:bg-night dark:text-zinc-100"
        >
          {modes.map((m) => (
            <option key={m.id} value={m.id} disabled={plan === "free" && !m.freeAccess}>
              {m.name}
              {plan === "free" && !m.freeAccess ? " (Pro)" : ""}
            </option>
          ))}
        </select>
        {mode ? (
          <>
            <p className="mt-3 text-sm leading-relaxed text-zinc-500">{mode.goal}</p>
            <p className="mt-2 text-xs text-zinc-400">
              Default model: <span className="font-mono text-forest">{mode.defaultModel}</span>
            </p>
          </>
        ) : null}
        {!allowed ? (
          <p className="mt-3 text-sm text-amber-700 dark:text-amber-300">Upgrade to Pro for this mode.</p>
        ) : null}
      </ToggleSection>

      <ToggleSection title="Model" defaultOpen>
        <select
          value={providerId}
          onChange={(e) => onProviderChange(e.target.value)}
          className="w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-base dark:border-night-line dark:bg-night dark:text-zinc-100"
        >
          {providers.map((p) => (
            <option key={p.id} value={p.id}>
              {p.name}
            </option>
          ))}
        </select>
        <select
          value={modelName}
          onChange={(e) => setModelName(e.target.value)}
          className="w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-base dark:border-night-line dark:bg-night dark:text-zinc-100"
        >
          {provider?.models.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
        <p className="mt-3 text-sm text-zinc-500">
          {provider?.name} · {isKeyConfigured ? "live API" : "simulated"}
        </p>
        <ModelPricingCard modelName={modelName} />
      </ToggleSection>

      <ToggleSection title="Session" defaultOpen={false}>
        <button
          type="button"
          onClick={() => setShowContext(!showContext)}
          className="w-full rounded-2xl border-2 border-line bg-white px-4 py-3 text-left text-base font-bold hover:bg-canvas dark:border-night-line dark:bg-night dark:hover:bg-night-panel"
        >
          {showContext ? "Hide context field" : "Attach context"}
        </button>
        <button
          type="button"
          onClick={onClear}
          className="mt-3 flex w-full items-center gap-2 rounded-2xl border-2 border-line bg-white px-4 py-3 text-base font-bold text-zinc-600 hover:bg-canvas dark:border-night-line dark:bg-night dark:text-zinc-300 dark:hover:bg-night-panel"
        >
          <Trash2 className="h-4 w-4" />
          Clear chat
        </button>
      </ToggleSection>

      <ToggleSection title="Usage" defaultOpen={false}>
        <div className="space-y-2">
          <div className="flex justify-between text-sm">
            <span className="capitalize text-zinc-500">{usageState.plan} plan</span>
            <span className="font-medium text-forest">{usagePercentage}%</span>
          </div>
          <div className="h-3 overflow-hidden rounded-full border-2 border-line bg-canvas dark:border-night-line dark:bg-night">
            <div className="h-full rounded-full bg-forest transition-all" style={{ width: `${usagePercentage}%` }} />
          </div>
          {usageState.plan === "free" ? (
            <p className="text-sm text-zinc-500">
              {usageState.runsToday} / {usageState.freeRunLimit} runs today
            </p>
          ) : (
            <div className="space-y-1">
              <p className="text-sm text-zinc-500">
                {usageState.creditsToday.toLocaleString()} / {totalCredits.toLocaleString()} credits used
              </p>
              <p className="text-sm text-zinc-500">
                Purchased credits: {usageState.creditBalance.toLocaleString()}
              </p>
              <p className="text-xs text-zinc-400">
                ${usageState.dollarsToday.toFixed(4)} / ${usageState.proDailyBudget.toFixed(2)} spent
              </p>
            </div>
          )}
        </div>
      </ToggleSection>

      <p className="mt-auto border-t-2 border-line px-5 py-4 font-mono text-xs text-zinc-400 dark:border-night-line">
        Runs are saved to History.
      </p>
    </div>
  );
}

function ToggleSection({
  title,
  defaultOpen = false,
  children
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="border-b-2 border-line dark:border-night-line">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between px-5 py-4 text-left text-base font-black text-zinc-800 hover:bg-canvas dark:text-zinc-200 dark:hover:bg-night"
        aria-expanded={open}
      >
        {title}
        <ChevronDown className={`h-5 w-5 text-zinc-400 transition-transform ${open ? "rotate-180" : ""}`} />
      </button>
      {open ? <div className="space-y-3 px-5 pb-5">{children}</div> : null}
    </div>
  );
}

function ChatMessage({ message }: { message: Message }) {
  const isUser = message.role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
      <div
        className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-line text-white dark:border-night-line ${
          isUser ? "bg-zinc-800 dark:bg-zinc-200 dark:text-zinc-900" : "bg-forest"
        }`}
      >
        {isUser ? <User className="h-5 w-5" /> : <Sparkles className="h-5 w-5" />}
      </div>
      <div
        className={`min-w-0 max-w-[85%] rounded-3xl border-2 px-5 py-4 text-base shadow-sm ${
          isUser
            ? "border-line bg-canvas text-zinc-900 dark:border-night-line dark:bg-night dark:text-zinc-100"
            : "border-line bg-white text-zinc-800 dark:border-night-line dark:bg-zinc-900/80 dark:text-zinc-200"
        }`}
      >
        {isUser ? (
          <>
            {message.modeId ? (
              <p className="mb-2 font-mono text-xs text-zinc-400">
                {message.modeId} · {message.modelName}
              </p>
            ) : null}
            <p className="whitespace-pre-wrap leading-relaxed">{message.content}</p>
          </>
        ) : (
          <div className="prose-custom leading-relaxed">
            <MarkdownContent text={message.content} />
          </div>
        )}
        {message.metrics ? (
          <details className="mt-3 border-t-2 border-line pt-3 dark:border-night-line">
            <summary className="cursor-pointer text-xs text-zinc-500">
              {message.metrics.costCredits} credits · ${message.metrics.costDollars.toFixed(4)}
              {message.metrics.simulated ? " · simulated" : ""}
            </summary>
            <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
              <span>Credits: {message.metrics.costCredits.toLocaleString()}</span>
              <span>Cost: ${message.metrics.costDollars.toFixed(4)}</span>
              <span>Tokens: {message.metrics.optimizedTokens.toLocaleString()}</span>
              <span>Saved: {message.metrics.savingsPercent}%</span>
            </div>
          </details>
        ) : null}
      </div>
    </div>
  );
}

function ModelPricingCard({ modelName }: { modelName: string }) {
  const pricing = getModelPricing(modelName);

  return (
    <div className="mt-4 rounded-2xl border-2 border-line bg-canvas p-4 dark:border-night-line dark:bg-night">
      <p className="mb-3 font-mono text-xs font-black uppercase text-zinc-400">
        Cost per 1M tokens
      </p>
      <div className="grid grid-cols-2 gap-x-3 gap-y-2 text-sm">
        <span className="text-zinc-500">Input</span>
        <span className="text-right font-mono font-medium text-zinc-700 dark:text-zinc-300">
          ${pricing.inputPer1M.toFixed(2)}
        </span>
        <span className="text-zinc-500">Output</span>
        <span className="text-right font-mono font-medium text-zinc-700 dark:text-zinc-300">
          ${pricing.outputPer1M.toFixed(2)}
        </span>
      </div>
      <p className="mt-3 text-xs text-zinc-400">
        Rates include 50% safety margin
      </p>
    </div>
  );
}

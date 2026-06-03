"use client";

import { useState } from "react";
import { ChevronDown, Sparkles, User } from "lucide-react";
import { MarkdownContent } from "@/components/app/markdown-content";
import type { RunHistory } from "@/lib/types";

type RunHistoryListProps = {
  runs: RunHistory[];
};

export function RunHistoryList({ runs }: RunHistoryListProps) {
  const [expandedId, setExpandedId] = useState<string | null>(runs[0]?.id ?? null);

  if (!runs.length) {
    return (
      <div className="rounded-3xl border-2 border-line bg-white px-8 py-14 text-center font-mono text-lg text-muted shadow-panel dark:border-night-line dark:bg-night-panel dark:text-zinc-500 dark:shadow-none">
        No saved conversations yet. Run a task from the dashboard to build your history.
      </div>
    );
  }

  return (
    <div className="grid gap-4">
      {runs.map((run) => {
        const expanded = expandedId === run.id;
        const savingsPercent =
          run.raw_tokens > 0 ? Math.round((run.saved_tokens / run.raw_tokens) * 100) : 0;

        return (
          <article
            key={run.id}
            className="overflow-hidden rounded-3xl border-2 border-line bg-white shadow-panel dark:border-night-line dark:bg-night-panel dark:shadow-none"
          >
            <button
              type="button"
              className="flex w-full items-center justify-between gap-5 px-6 py-5 text-left hover:bg-canvas/80 dark:hover:bg-white/5"
              onClick={() => setExpandedId(expanded ? null : run.id)}
            >
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2 text-sm text-muted dark:text-zinc-500">
                  <span>{new Date(run.created_at).toLocaleString()}</span>
                  <span>·</span>
                  <span className="capitalize">{run.mode_id}</span>
                  <span>·</span>
                  <span>
                    {run.provider_id} / {run.model_name}
                  </span>
                  {run.simulated ? (
                    <span className="rounded-full bg-amber-100 px-2 py-0.5 text-amber-900 dark:bg-amber-500/15 dark:text-amber-200">
                      simulated
                    </span>
                  ) : null}
                </div>
                <p className="mt-2 truncate text-lg font-black text-ink dark:text-zinc-100">
                  {run.user_task || "(empty prompt)"}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-3 text-sm text-muted dark:text-zinc-500">
                <span>{run.optimized_tokens.toLocaleString()} tok</span>
                <span className="text-forest">{savingsPercent}% saved</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${expanded ? "rotate-180" : ""}`}
                />
              </div>
            </button>

            {expanded ? (
              <div className="border-t border-line px-6 py-6 dark:border-night-line">
                <div className="grid gap-5">
                  <ChatBubble
                    role="user"
                    label={`${run.mode_id} · ${run.model_name}`}
                    content={run.user_task}
                  />
                  {run.context ? (
                    <div className="rounded-2xl border-2 border-dashed border-line bg-canvas p-5 dark:border-night-line dark:bg-night">
                      <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-muted dark:text-zinc-500">
                        Attached context
                      </p>
                      <pre className="max-h-48 overflow-auto whitespace-pre-wrap font-mono text-sm text-zinc-700 dark:text-zinc-300">
                        {run.context}
                      </pre>
                    </div>
                  ) : null}
                  <ChatBubble role="assistant" content={run.assistant_text} markdown />
                  <div className="flex flex-wrap gap-4 text-sm text-muted dark:text-zinc-500">
                    <span>Raw: {run.raw_tokens.toLocaleString()}</span>
                    <span>Optimized: {run.optimized_tokens.toLocaleString()}</span>
                    <span>Saved: {run.saved_tokens.toLocaleString()}</span>
                    <span className="capitalize">Status: {run.status}</span>
                  </div>
                </div>
              </div>
            ) : null}
          </article>
        );
      })}
    </div>
  );
}

function ChatBubble({
  role,
  label,
  content,
  markdown = false
}: {
  role: "user" | "assistant";
  label?: string;
  content: string;
  markdown?: boolean;
}) {
  const isUser = role === "user";

  return (
    <div className={`flex gap-3 ${isUser ? "justify-end" : "justify-start"}`}>
      {!isUser ? (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-forest text-white dark:border-night-line">
          <Sparkles className="h-5 w-5" />
        </div>
      ) : null}
      <div
        className={`max-w-[90%] rounded-3xl border-2 p-5 text-base ${
          isUser
            ? "border-line bg-canvas dark:border-night-line dark:bg-night"
            : "border-line bg-white dark:border-night-line dark:bg-zinc-900"
        }`}
      >
        {label ? (
          <p className="mb-2 font-mono text-xs text-zinc-400">{label}</p>
        ) : null}
        {markdown ? (
          <div className="prose-custom">
            <MarkdownContent text={content} />
          </div>
        ) : (
          <p className="whitespace-pre-wrap leading-relaxed">{content}</p>
        )}
      </div>
      {isUser ? (
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border-2 border-line bg-zinc-900 text-white dark:border-night-line dark:bg-zinc-100 dark:text-zinc-950">
          <User className="h-5 w-5" />
        </div>
      ) : null}
    </div>
  );
}

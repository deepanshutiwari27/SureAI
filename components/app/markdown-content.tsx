"use client";

import { useState } from "react";
import { Check, ChevronDown, Copy } from "lucide-react";

export function MarkdownContent({ text }: { text: string }) {
  if (!text) return null;

  const parts = text.split(/(```[\s\S]*?```)/g);

  return (
    <>
      {parts.map((part, index) => {
        if (part.startsWith("```")) {
          const match = part.match(/```(\w*)\n([\s\S]*?)```/);
          const language = match ? match[1] : "code";
          const code = match ? match[2] : part.slice(3, -3);
          return <CodeBlock key={index} code={code.trim()} language={language} />;
        }

        const lines = part.split("\n");
        return (
          <div key={index} className="space-y-2.5">
            {lines.map((line, lineIdx) => {
              const trimmed = line.trim();
              if (!trimmed) return <div key={lineIdx} className="h-1.5" />;

              if (trimmed.startsWith("- ") || trimmed.startsWith("* ")) {
                return (
                  <ul key={lineIdx} className="list-disc pl-5 text-zinc-700 dark:text-zinc-300">
                    <li>{parseInlineMarkdown(trimmed.substring(2))}</li>
                  </ul>
                );
              }

              if (/^\d+\.\s/.test(trimmed)) {
                const match = trimmed.match(/^(\d+)\.\s(.*)/);
                const num = match ? match[1] : "1";
                const content = match ? match[2] : trimmed;
                return (
                  <ol
                    key={lineIdx}
                    className="list-decimal pl-5 text-zinc-700 dark:text-zinc-300"
                    start={parseInt(num)}
                  >
                    <li>{parseInlineMarkdown(content)}</li>
                  </ol>
                );
              }

              if (trimmed.startsWith("### ")) {
                return (
                  <h3
                    key={lineIdx}
                    className="text-sm font-bold mt-4 mb-1.5 text-zinc-900 dark:text-zinc-100 flex items-center gap-1.5"
                  >
                    <ChevronDown className="h-3 w-3 text-forest shrink-0" />
                    {parseInlineMarkdown(trimmed.substring(4))}
                  </h3>
                );
              }

              if (trimmed.startsWith("#### ")) {
                return (
                  <h4 key={lineIdx} className="text-xs font-bold mt-3 mb-1 text-zinc-800 dark:text-zinc-200">
                    {parseInlineMarkdown(trimmed.substring(5))}
                  </h4>
                );
              }

              return (
                <p key={lineIdx} className="leading-relaxed text-zinc-700 dark:text-zinc-300">
                  {parseInlineMarkdown(line)}
                </p>
              );
            })}
          </div>
        );
      })}
    </>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    await navigator.clipboard.writeText(code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  return (
    <div className="my-3 overflow-hidden rounded-xl border border-zinc-200 bg-zinc-950 dark:border-zinc-800">
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-900 px-3 py-1.5">
        <span className="text-[10px] font-mono uppercase tracking-wider text-zinc-500">{language || "code"}</span>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[10px] text-zinc-400 hover:text-zinc-200"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3" />
              <span>Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy</span>
            </>
          )}
        </button>
      </div>
      <pre className="p-4 overflow-x-auto text-xs leading-relaxed font-mono text-zinc-100">
        <code>{code}</code>
      </pre>
    </div>
  );
}

function parseInlineMarkdown(text: string) {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`)/g);
  return parts.map((part, index) => {
    if (part.startsWith("**") && part.endsWith("**")) {
      return (
        <strong key={index} className="font-bold text-zinc-950 dark:text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`")) {
      return (
        <code
          key={index}
          className="bg-zinc-100 border border-zinc-200/50 px-1 py-0.5 rounded text-[11px] font-mono text-zinc-800 dark:bg-zinc-800 dark:border-zinc-700 dark:text-zinc-200"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return part;
  });
}

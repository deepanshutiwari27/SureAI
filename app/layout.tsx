import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SureAI",
  description: "Unified model subscription dashboard with predefined modes, usage, billing, and genericAgent routing."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="font-sans antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `
              try {
                const stored = localStorage.getItem("sureai-theme");
                const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
                if (stored === "dark" || (!stored && prefersDark)) {
                  document.documentElement.classList.add("dark");
                }
              } catch {}
            `
          }}
        />
        {children}
      </body>
    </html>
  );
}

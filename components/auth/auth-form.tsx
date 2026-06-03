"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { demoLogin } from "@/lib/demo";
import { createClient } from "@/lib/supabase/browser";

type AuthFormProps = {
  mode: "login" | "signup";
  supabaseReady: boolean;
  localPreviewEnabled: boolean;
  demoLoginEnabled: boolean;
};

export function AuthForm({
  mode,
  supabaseReady,
  localPreviewEnabled,
  demoLoginEnabled
}: AuthFormProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  async function signInWithDemo() {
    const response = await fetch("/api/auth/demo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password })
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
      setMessage(payload.error || "Demo login failed.");
      return false;
    }

    router.push("/dashboard");
    router.refresh();
    return true;
  }

  async function handlePasswordAuth(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setMessage("");

    try {
      const isDemoAttempt =
        demoLoginEnabled &&
        mode === "login" &&
        email.trim().toLowerCase() === demoLogin.email.toLowerCase() &&
        password === demoLogin.password;

      if (isDemoAttempt) {
        await signInWithDemo();
        return;
      }

      if (!supabaseReady) {
        if (!localPreviewEnabled) {
          setMessage("Authentication is not configured. Set Supabase environment variables or use demo login.");
          return;
        }

        setMessage(`Use demo login: ${demoLogin.email} / ${demoLogin.password}`);
        return;
      }

      const supabase = createClient();
      const response =
        mode === "login"
          ? await supabase.auth.signInWithPassword({ email, password })
          : await supabase.auth.signUp({
              email,
              password,
              options: {
                emailRedirectTo: `${window.location.origin}/auth/callback`
              }
            });

      if (response.error) {
        setMessage(response.error.message);
        return;
      }

      if (mode === "signup" && !response.data.session) {
        setMessage("Check your email to confirm your account.");
        return;
      }

      router.push("/dashboard");
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoCredentials() {
    setEmail(demoLogin.email);
    setPassword(demoLogin.password);
    setMessage("");
  }

  async function handleGoogleAuth() {
    setLoading(true);
    setMessage("");

    try {
      const supabase = createClient();
      const { error } = await supabase.auth.signInWithOAuth({
        provider: "google",
        options: {
          redirectTo: `${window.location.origin}/auth/callback`
        }
      });

      if (error) setMessage(error.message);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Google login failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen bg-canvas dark:bg-night">
      <div className="hidden w-[280px] shrink-0 border-r-2 border-line bg-sidebar lg:block dark:border-night-line">
        <div className="flex h-full flex-col items-center justify-center px-8">
          <span className="grid h-14 w-14 place-items-center rounded-lg border-2 border-sidebar-border bg-forest text-2xl font-black text-white">S</span>
          <h2 className="mt-4 text-2xl font-black text-white">SureAI</h2>
          <p className="mt-2 text-center font-mono text-sm text-zinc-400">Unified AI model operations</p>
        </div>
      </div>

      <div className="mx-auto flex max-w-md flex-1 flex-col justify-center px-5">
        <Link href="/" className="mb-8 flex items-center gap-3 lg:hidden">
          <span className="grid h-10 w-10 place-items-center rounded-lg border-2 border-line bg-forest font-black text-white shadow-panel">S</span>
          <span className="text-lg font-black">SureAI</span>
        </Link>

        <div className="rounded-lg border-2 border-line bg-white p-6 shadow-panel dark:border-night-line dark:bg-night-panel">
          <h1 className="text-3xl font-black">{mode === "login" ? "Welcome back" : "Create your account"}</h1>
          <p className="mt-2 font-mono text-sm leading-6 text-muted dark:text-zinc-400">
            {mode === "login" ? "Log in to your model dashboard." : "Start with one free run per day."}
          </p>

          {demoLoginEnabled && mode === "login" ? (
            <div className="mt-5 rounded-lg border-2 border-line bg-[#fff1bd] p-4 text-sm text-ink dark:border-night-line dark:bg-night dark:text-zinc-100">
              <p className="font-black">Demo login (testing)</p>
              <p className="mt-1 font-mono text-xs">
                {demoLogin.email}
                <br />
                {demoLogin.password}
              </p>
              <button
                type="button"
                onClick={fillDemoCredentials}
                className="mt-3 rounded-full border-2 border-line bg-white px-3 py-1.5 text-xs font-black text-ink shadow-panel hover:-translate-y-0.5 dark:border-night-line dark:bg-night-panel dark:text-zinc-100"
              >
                Fill demo credentials
              </button>
            </div>
          ) : null}

          {!supabaseReady && !demoLoginEnabled && !localPreviewEnabled ? (
            <div className="mt-5 rounded-lg border-2 border-red-700 bg-red-50 p-4 text-sm text-red-900 dark:border-red-500/40 dark:bg-red-500/10 dark:text-red-200">
              Supabase is required. Configure `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`, or set
              `SUREAI_ENABLE_DEMO_LOGIN=true` for demo access.
            </div>
          ) : null}

          <form className="mt-6 grid gap-4" onSubmit={handlePasswordAuth}>
            <label className="grid gap-2 text-sm font-medium">
              Email
              <input
                className="focus-ring rounded-lg border-2 border-line bg-white px-3 py-3 dark:border-night-line dark:bg-night dark:text-zinc-100"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </label>
            <label className="grid gap-2 text-sm font-medium">
              Password
              <div className="relative">
                <input
                  className="focus-ring w-full rounded-lg border-2 border-line bg-white py-3 pl-3 pr-11 dark:border-night-line dark:bg-night dark:text-zinc-100"
                  type={showPassword ? "text" : "password"}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={8}
                  required
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                />
                <button
                  type="button"
                  className="absolute inset-y-0 right-0 flex items-center rounded-r-lg px-3 text-zinc-500 hover:text-zinc-800 dark:text-zinc-400 dark:hover:text-zinc-200"
                  onClick={() => setShowPassword((visible) => !visible)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </label>
            <button
              className="sticker-button rounded-full px-4 py-3 font-black disabled:cursor-not-allowed disabled:opacity-40"
              disabled={loading}
              type="submit"
            >
              {mode === "login" ? "Log in" : "Sign up"}
            </button>
          </form>

          <button
            className="mt-4 w-full rounded-full border-2 border-line bg-white px-4 py-3 font-black shadow-panel hover:-translate-y-0.5 disabled:cursor-not-allowed disabled:opacity-40 dark:border-night-line dark:bg-night-panel dark:text-zinc-100"
            disabled={!supabaseReady || loading}
            type="button"
            onClick={handleGoogleAuth}
          >
            Continue with Google
          </button>

          {message ? <p className="mt-4 rounded-lg border-2 border-line bg-canvas p-3 text-sm text-muted dark:border-night-line dark:bg-night dark:text-zinc-400">{message}</p> : null}

          <p className="mt-5 text-sm text-muted dark:text-zinc-400">
            {mode === "login" ? "No account yet?" : "Already have an account?"}{" "}
            <Link className="font-medium text-forest hover:text-moss" href={mode === "login" ? "/signup" : "/login"}>
              {mode === "login" ? "Sign up" : "Log in"}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}

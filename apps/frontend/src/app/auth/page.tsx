"use client";

import { Suspense, useEffect, useState, type FormEvent } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { useAuth } from "@/context/AuthContext";
import { ApiError } from "@/lib/api";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import { MatiksLogo } from "@/components/MatiksLogo";

type Mode = "login" | "register";

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { login, register, status: authStatus } = useAuth();

  const [mode, setMode] = useState<Mode>(
    searchParams.get("mode") === "register" ? "register" : "login",
  );
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (authStatus === "authenticated") {
      router.replace("/dashboard");
    }
  }, [authStatus, router]);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setIsSubmitting(true);
    try {
      if (mode === "login") {
        await login(email, password);
      } else {
        await register(email, password);
      }
      router.push("/dashboard");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Something went wrong. Try again.");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 select-none">
      {/* Top Laser Accent */}
      <div className="fixed top-0 inset-x-0 w-full matiks-laser-line opacity-80" />

      {/* Back link */}
      <div className="mb-6 w-full max-w-sm">
        <Link
          href="/"
          className="inline-flex items-center gap-2 font-mono text-xs text-muted hover:text-white transition-colors"
        >
          <span>←</span>
          <span>Back to Arena</span>
        </Link>
      </div>

      {/* Auth Card */}
      <div className="w-full max-w-sm rounded-3xl border border-border bg-surface p-7 sm:p-8 shadow-2xl relative overflow-hidden">
        {/* Top subtle line */}
        <div className="absolute inset-x-0 top-0 h-1 bg-gradient-to-r from-transparent via-accent to-transparent" />

        {/* Brand Logo */}
        <div className="flex flex-col items-center justify-center mb-8">
          <MatiksLogo size="lg" stacked />
          <p className="mt-3 font-mono text-xs text-muted">
            {mode === "login" ? "Enter the Duelist Arena" : "Create your Duelist Account"}
          </p>
        </div>

        {/* Mode Switcher */}
        <div className="mb-6 flex rounded-2xl border border-border bg-surface-2 p-1 font-mono text-xs font-bold">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError(null);
            }}
            className={`flex-1 rounded-xl py-2.5 transition cursor-pointer ${
              mode === "login"
                ? "bg-accent text-black shadow-[0_0_12px_var(--accent-glow)]"
                : "text-muted hover:text-white"
            }`}
          >
            LOG IN
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("register");
              setError(null);
            }}
            className={`flex-1 rounded-xl py-2.5 transition cursor-pointer ${
              mode === "register"
                ? "bg-accent text-black shadow-[0_0_12px_var(--accent-glow)]"
                : "text-muted hover:text-white"
            }`}
          >
            SIGN UP
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="flex flex-col gap-4">
          <Input
            label="Email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="duelist@matiks.com"
          />

          <Input
            label="Password"
            type="password"
            required
            minLength={mode === "register" ? 6 : 1}
            autoComplete={mode === "login" ? "current-password" : "new-password"}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
          />

          {error && (
            <div className="rounded-xl border border-danger/40 bg-danger/10 px-3.5 py-2.5 text-xs font-mono text-danger">
              {error}
            </div>
          )}

          <Button
            type="submit"
            size="lg"
            variant="primary"
            isLoading={isSubmitting}
            className="mt-2 w-full py-3.5 text-sm font-black uppercase tracking-wider"
          >
            {mode === "login" ? "ENTER ARENA ⚡" : "CREATE ACCOUNT ⚡"}
          </Button>
        </form>

        <div className="mt-6 text-center">
          {mode === "login" ? (
            <p className="font-mono text-xs text-muted">
              Don&apos;t have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("register")}
                className="font-bold text-accent hover:underline cursor-pointer"
              >
                Sign up
              </button>
            </p>
          ) : (
            <p className="font-mono text-xs text-muted">
              Already have an account?{" "}
              <button
                type="button"
                onClick={() => setMode("login")}
                className="font-bold text-accent hover:underline cursor-pointer"
              >
                Log in
              </button>
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={null}>
      <AuthForm />
    </Suspense>
  );
}

"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { requestPasswordReset, signIn, signUp, updatePassword } from "@/app/actions/auth";
import PageShell from "@/components/site/PageShell";
import { siteConfig } from "@/config/site";

type AuthMode = "login" | "signup" | "forgot" | "reset";

interface AuthResult {
  ok: boolean;
  error?: string;
  message?: string;
}

const copy: Record<AuthMode, { eyebrow: string; title: string; breadcrumb: string; description: string }> = {
  login: {
    eyebrow: "Welcome back",
    title: "Sign in",
    breadcrumb: "Sign in",
    description: "Access your orders, addresses, and saved pieces."
  },
  signup: {
    eyebrow: "Join the house",
    title: "Create account",
    breadcrumb: "Create account",
    description: "Keep your details and orders in one place."
  },
  forgot: {
    eyebrow: "Account recovery",
    title: "Reset password",
    breadcrumb: "Reset password",
    description: "Enter your email and we will send a secure reset link."
  },
  reset: {
    eyebrow: "Account recovery",
    title: "Choose a new password",
    breadcrumb: "New password",
    description: "Use at least 12 characters. Long passphrases are welcome."
  }
};

export default function AuthForm({ mode }: { mode: AuthMode }) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  const text = copy[mode];

  useEffect(() => {
    if (mode === "reset") {
      setResetToken(new URLSearchParams(window.location.search).get("token") ?? "");
    }
  }, [mode]);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    setMessage(null);

    if (mode === "reset" && password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (mode === "reset" && !resetToken) {
      setError("This reset link is no longer valid");
      return;
    }

    setPending(true);
    try {
      let result: AuthResult;
      if (mode === "login") {
        result = await signIn({ email, password });
      } else if (mode === "signup") {
        result = await signUp({ email, password });
      } else if (mode === "forgot") {
        result = await requestPasswordReset({ email });
      } else {
        result = await updatePassword({ password, token: resetToken });
      }

      if (result.ok) {
        setMessage(result.message ?? null);
        if (mode === "login") {
          router.push(siteConfig.routes.account);
          router.refresh();
        }
      } else {
        setError(result.error ?? "Something went wrong");
      }
    } catch {
      setError("Something went wrong");
    } finally {
      setPending(false);
    }
  };

  return (
    <PageShell eyebrow={text.eyebrow} title={text.title} breadcrumb={text.breadcrumb} description={text.description}>
      <form onSubmit={onSubmit} className="max-w-xl space-y-5 rounded-none border border-[#E3DDD2] bg-[#FAF8F5] p-6 sm:p-8">
        {mode !== "reset" ? (
          <div>
            <label htmlFor="email" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Email
            </label>
            <input
              id="email"
              type="email"
              required
              maxLength={254}
              autoComplete="email"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>
        ) : null}

        {mode === "login" || mode === "signup" || mode === "reset" ? (
          <div>
            <label htmlFor="password" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              {mode === "reset" ? "New password" : "Password"}
            </label>
            <input
              id="password"
              type="password"
              required
              minLength={mode === "login" ? 1 : 12}
              maxLength={200}
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>
        ) : null}

        {mode === "reset" ? (
          <div>
            <label htmlFor="confirm-password" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Confirm new password
            </label>
            <input
              id="confirm-password"
              type="password"
              required
              minLength={12}
              maxLength={200}
              autoComplete="new-password"
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm outline-hidden focus:border-[#201E1C]"
            />
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="font-sans text-xs text-[#7D3B2E]">
            {error}
          </p>
        ) : null}
        {message ? (
          <p role="status" className="font-sans text-xs text-[#3F6B4B]">
            {message}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={pending}
          className="rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] disabled:opacity-60"
        >
          {pending
            ? "Please wait..."
            : mode === "login"
              ? "Sign in"
              : mode === "signup"
                ? "Create account"
                : mode === "forgot"
                  ? "Send reset link"
                  : "Update password"}
        </button>
      </form>

      <div className="mt-6 flex flex-wrap gap-x-6 gap-y-2 font-sans text-[10px] uppercase tracking-[0.16em] text-[#665D50]">
        {mode !== "login" ? (
          <Link href={siteConfig.routes.login} className="underline underline-offset-4">
            Sign in
          </Link>
        ) : null}
        {mode !== "forgot" ? (
          <Link href={siteConfig.routes.forgotPassword} className="underline underline-offset-4">
            Forgot password
          </Link>
        ) : null}
        {mode !== "signup" ? (
          <Link href={siteConfig.routes.signup} className="underline underline-offset-4">
            Create account
          </Link>
        ) : null}
      </div>
    </PageShell>
  );
}

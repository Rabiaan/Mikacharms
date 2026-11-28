"use client";

import { useEffect, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

export default function MfaGate() {
  const router = useRouter();
  const [factorId, setFactorId] = useState<string | null>(null);
  const [secret, setSecret] = useState<string | null>(null);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [unavailable, setUnavailable] = useState(false);

  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setUnavailable(true);
      return;
    }
    let active = true;
    void supabase.auth.mfa.listFactors().then(({ data, error: factorsError }) => {
      if (!active) return;
      if (factorsError) {
        setError("Authenticator factors could not be loaded");
        return;
      }
      const verified = data?.totp?.[0] ?? null;
      if (verified) {
        setFactorId(verified.id);
        return;
      }
      void supabase.auth.mfa
        .enroll({ factorType: "totp", friendlyName: "Admin authenticator" })
        .then(({ data: enrolled, error: enrollError }) => {
          if (!active) return;
          if (enrollError || !enrolled) {
            setError("An authenticator factor could not be enrolled");
            return;
          }
          setFactorId(enrolled.id);
          setSecret(enrolled.totp.secret);
        });
    });
    return () => {
      active = false;
    };
  }, []);

  const onSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);
    const supabase = createClient();
    if (!supabase || !factorId) {
      setError("Authentication is temporarily unavailable");
      return;
    }

    setPending(true);
    try {
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error || !challenge.data) {
        setError("A verification challenge could not be created");
        return;
      }
      const verified = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code
      });
      if (verified.error) {
        setError("That code was not accepted");
        return;
      }
      router.refresh();
    } catch {
      setError("Verification is temporarily unavailable");
    } finally {
      setPending(false);
    }
  };

  return (
    <section className="max-w-xl rounded-none border border-[#D8D0C3] bg-[#FAF8F5] p-6 sm:p-8">
      <h2 className="font-serif text-title uppercase tracking-[0.08em] text-[#201E1C]">Verify with your authenticator</h2>
      <p className="mt-4 font-sans text-xs leading-relaxed text-[#4A443C]">
        Admin access requires a second factor. Add the secret below to an authenticator app, then enter the current
        six-digit code.
      </p>

      {secret ? (
        <div className="mt-5 rounded-none bg-[#E3DDD2] p-4">
          <p className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">Your secret</p>
          <code className="mt-2 block break-all font-mono text-sm text-[#201E1C]">{secret}</code>
        </div>
      ) : null}

      {unavailable ? (
        <p className="mt-5 font-sans text-xs text-[#7D3B2E]">Authentication is temporarily unavailable.</p>
      ) : (
        <form onSubmit={onSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="mfa-code" className="font-sans text-[10px] uppercase tracking-[0.16em] text-[#8A8174]">
              Authenticator code
            </label>
            <input
              id="mfa-code"
              required
              inputMode="numeric"
              pattern="[0-9]{6}"
              minLength={6}
              maxLength={6}
              autoComplete="one-time-code"
              value={code}
              onChange={(event) => setCode(event.target.value)}
              className="mt-2 w-full rounded-none border border-[#D8D0C3] bg-white px-4 py-3 font-sans text-sm tracking-[0.3em] outline-hidden focus:border-[#201E1C]"
            />
          </div>
          {error ? (
            <p role="alert" className="font-sans text-xs text-[#7D3B2E]">
              {error}
            </p>
          ) : null}
          <button
            type="submit"
            disabled={pending || !factorId}
            className="rounded-none bg-[#201E1C] px-6 py-3 font-sans text-[11px] uppercase tracking-[0.18em] text-[#FAF8F5] disabled:opacity-60"
          >
            {pending ? "Verifying..." : "Verify"}
          </button>
        </form>
      )}
    </section>
  );
}

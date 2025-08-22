"use client";

import { useAuthActions } from "@convex-dev/auth/react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function SignUpPage() {
  const { signIn } = useAuthActions();
  const router = useRouter();
  const search = useSearchParams();
  const emailId = useId();
  const passwordId = useId();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      await signIn("password", { email, password, flow: "sign-up" });

      const redirect = search.get("redirectTo") ?? "/";
      router.push(redirect);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to sign up";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  const continueAsGuest = async () => {
    setSubmitting(true);
    setError(null);
    try {
      await signIn("anonymous", { flow: "sign-up" });
      const redirect = search.get("redirectTo") ?? "/";
      router.push(redirect);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to continue as guest";
      setError(message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container mx-auto flex max-w-sm flex-col gap-6 px-4 py-6">
      <div className="text-center">
        <h1 className="font-semibold text-2xl">Create your account</h1>
        <p className="mt-1 text-muted-foreground text-sm">Use an email and password to continue</p>
      </div>

      <form onSubmit={onSubmit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor={emailId}>Email</Label>
          <Input
            id={emailId}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            required
          />
        </div>
        <div className="grid gap-2">
          <Label htmlFor={passwordId}>Password</Label>
          <Input
            id={passwordId}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="••••••••"
            required
          />
        </div>
        {error && <div className="text-destructive text-sm">{error}</div>}
        <Button type="submit" disabled={submitting} className="w-full">
          {submitting ? "Creating account..." : "Sign up"}
        </Button>
        <Button type="button" variant="outline" disabled={submitting} className="w-full" onClick={continueAsGuest}>
          Continue as guest
        </Button>
      </form>

      <p className="text-center text-muted-foreground text-sm">
        Already have an account?{" "}
        <Link href="/auth/sign-in" className="underline">
          Sign in
        </Link>
      </p>
    </div>
  );
}

"use client";
import { useAuthActions } from "@convex-dev/auth/react";
import { api } from "@smart-polling/backend/convex/_generated/api";
import type { Id } from "@smart-polling/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import { Copy, Share2 } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

type LocalAnswerMap = Record<string, string | string[]>; // key: pollQuestionId, value: response string

type params = {
  id: Id<"poll">;
};

export default function ParticipatePage() {
  const { signIn } = useAuthActions();
  const currentUser = useQuery(api.users.current);
  const pollId = useParams<params>().id;
  const poll = useQuery(api.polls.get, pollId ? { pollId } : "skip");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submitResponse = useMutation(api.polls.submitResponse);

  const [answers, setAnswers] = useState<LocalAnswerMap>({});

  useEffect(() => {
    if (currentUser === null) signIn("anonymous");
  }, [currentUser, signIn]);

  const isQuestionVisible = (questionIndex: number): boolean => {
    if (!poll) return false;
    const q = poll.questions[questionIndex];
    if (!q.reliesOn) return true;
    const dependsIndex = poll.questions.findIndex((qq) => qq._id === q.reliesOn?.questionId);
    if (dependsIndex < 0) return true;
    const dependsQ = poll.questions[dependsIndex];
    const dependsAns = answers[dependsQ._id];
    if (!dependsAns) return false;
    if (!isQuestionVisible(dependsIndex)) return false;
    const [op, raw] = (q.reliesOn.condition || "").split(":");
    const value = (raw ?? "").trim();
    if (!op || !value) return true;
    if (op === "equals") return typeof dependsAns === "string" ? dependsAns === value : dependsAns.includes(value);
    if (op === "contains" && typeof dependsAns === "string")
      return dependsAns.toLowerCase().includes(value.toLowerCase());
    return true;
  };

  const handleSingleChange = async (pollQuestionId: Id<"pollQuestion">, value: string) => {
    setAnswers((prev) => ({ ...prev, [pollQuestionId]: value }));
  };

  const handleMultiToggle = async (pollQuestionId: Id<"pollQuestion">, option: string, checked: boolean) => {
    setAnswers((prev) => ({
      ...prev,
      [pollQuestionId]: checked
        ? [...(prev[pollQuestionId] ?? []), option]
        : (prev[pollQuestionId] as string[]).filter((o) => o !== option),
    }));
  };

  const handleTextChange = async (pollQuestionId: Id<"pollQuestion">, value: string) => {
    setAnswers((prev) => ({ ...prev, [pollQuestionId]: value }));
  };

  const handleSubmitAll = async () => {
    if (!poll || poll.questions.length === 0) return;

    setIsSubmitting(true);
    await submitResponse({
      pollId,
      responses: Object.entries(answers).map(([pollQuestionId, response]) => ({
        pollQuestionId: pollQuestionId as Id<"pollQuestion">,
        response,
      })),
    });
    setIsSubmitting(false);
  };

  const handleShare = async () => {
    try {
      const shareUrl = typeof window !== "undefined" ? window.location.href : "";
      const nav: Navigator | undefined = typeof window !== "undefined" ? window.navigator : undefined;
      type NavigatorWithShare = Navigator & { share: (data: ShareData) => Promise<void> };
      const canWebShare = (n: Navigator | undefined): n is NavigatorWithShare => {
        return Boolean(n && typeof (n as Navigator & Partial<{ share: unknown }>).share === "function");
      };
      type NavigatorWithClipboard = Navigator & { clipboard: { writeText: (text: string) => Promise<void> } };
      const hasClipboard = (n: Navigator | undefined): n is NavigatorWithClipboard => {
        const candidate = n as (Navigator & { clipboard?: { writeText?: unknown } }) | undefined;
        return Boolean(candidate && typeof candidate.clipboard?.writeText === "function");
      };
      const shareData = {
        title: poll?.title ?? "Poll",
        text: "Participate in this poll",
        url: shareUrl,
      };

      if (canWebShare(nav)) {
        await nav.share(shareData);
        toast.success("Share sheet opened");
        return;
      }

      if (hasClipboard(nav)) {
        const n = nav as NavigatorWithClipboard;
        await n.clipboard.writeText(shareUrl);
        toast.success("Link copied to clipboard");
        return;
      }

      // Fallback: create a temporary input to copy
      const el = document.createElement("input");
      el.value = shareUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Unable to share the link");
    }
  };

  const handleCopy = async () => {
    try {
      const url = typeof window !== "undefined" ? window.location.href : "";
      const nav: Navigator | undefined = typeof window !== "undefined" ? window.navigator : undefined;
      type NavigatorWithClipboard = Navigator & { clipboard: { writeText: (text: string) => Promise<void> } };
      const hasClipboard = (n: Navigator | undefined): n is NavigatorWithClipboard => {
        const candidate = n as (Navigator & { clipboard?: { writeText?: unknown } }) | undefined;
        return Boolean(candidate && typeof candidate.clipboard?.writeText === "function");
      };
      if (hasClipboard(nav)) {
        await nav.clipboard.writeText(url);
        toast.success("Link copied to clipboard");
        return;
      }
      const el = document.createElement("input");
      el.value = url;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Unable to copy the link");
    }
  };

  if (poll === undefined) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p>Loading…</p>
      </div>
    );
  }
  if (!poll) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p className="text-red-600">Poll not found.</p>
      </div>
    );
  }

  if (!poll.isAnonymousAllowed && (currentUser === null || currentUser?.isAnonymous)) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p>You must be signed in to participate in this poll.</p>
        <Link href="/auth/sign-in">Sign in</Link>
      </div>
    );
  }

  const now = poll.serverNow ?? Date.now();
  const notStarted = typeof poll.startDate === "number" && poll.startDate > now;
  const ended = typeof poll.endDate === "number" && poll.endDate < now;
  const isClosed = notStarted || ended;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="font-semibold text-2xl">{poll.title}</h1>
            <p className="text-muted-foreground">{poll.description}</p>
          </div>
          <div className="flex gap-2">
            <Button type="button" variant="outline" size="sm" onClick={handleShare} aria-label="Share poll">
              <Share2 />
              Share
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={handleCopy} aria-label="Copy poll link">
              <Copy />
              Copy URL
            </Button>
          </div>
        </div>
      </div>

      {isClosed && (
        <div className="mb-4 rounded-md border border-yellow-300 bg-yellow-50 p-3 text-yellow-900 dark:border-yellow-700 dark:bg-yellow-950 dark:text-yellow-200">
          {notStarted ? (
            <p className="text-sm">
              This poll has not started yet
              {typeof poll.startDate === "number" ? ` (starts ${new Date(poll.startDate).toLocaleString()})` : "."}
            </p>
          ) : null}
          {ended ? (
            <p className="text-sm">
              This poll has ended
              {typeof poll.endDate === "number" ? ` (ended ${new Date(poll.endDate).toLocaleString()})` : "."}
            </p>
          ) : null}
        </div>
      )}

      <div className="grid gap-4">
        {poll.questions.map((q, qi) => {
          if (!isQuestionVisible(qi)) return null;
          return (
            <Card key={q._id} className="grid gap-3 p-4">
              <div>
                <h2 className="font-medium text-lg">{q.question}</h2>
              </div>

              {q.type === "single-choice" && (
                <div className="grid gap-2">
                  {q.options.map((opt) => (
                    <label
                      key={`${q._id}-${opt}`}
                      className="flex items-center gap-2"
                      htmlFor={`${q._id}-radio-${opt}`}
                    >
                      <input
                        id={`${q._id}-radio-${opt}`}
                        type="radio"
                        name={`q-${q._id}`}
                        className="size-4"
                        checked={answers[q._id] === opt}
                        onChange={() => handleSingleChange(q._id, opt)}
                        disabled={isClosed}
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === "multiple-choice" && (
                <div className="grid gap-2">
                  {q.options.map((opt) => {
                    const current = answers[q._id] ?? [];
                    const checked = current.includes(opt);
                    return (
                      <label key={`${q._id}-${opt}`} className="flex items-center gap-2" htmlFor={`${q._id}-${opt}`}>
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => handleMultiToggle(q._id, opt, Boolean(v))}
                          id={`${q._id}-${opt}`}
                          disabled={isClosed}
                        />
                        <span>{opt}</span>
                      </label>
                    );
                  })}
                </div>
              )}

              {q.type === "text" && (
                <div className="grid gap-2">
                  <Input
                    aria-label="Your answer"
                    value={answers[q._id] ?? ""}
                    onChange={(e) => handleTextChange(q._id, e.target.value)}
                    placeholder="Type your answer"
                    disabled={isClosed}
                  />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button onClick={handleSubmitAll} disabled={isSubmitting || isClosed}>
          {isSubmitting ? "Submitting..." : "Submit responses"}
        </Button>
        {!(currentUser === null || currentUser?._id !== poll.createdBy) && (
          <Link className="text-sm underline" href={`/polls/${pollId}/results`}>
            View results
          </Link>
        )}
      </div>
    </div>
  );
}

"use client";

import { api } from "@smart-polling/backend/convex/_generated/api";
import type { Id } from "@smart-polling/backend/convex/_generated/dataModel";
import { useQuery } from "convex/react";
import { useParams } from "next/navigation";
import { Card } from "@/components/ui/card";

type params = {
  id: Id<"poll">;
};

export default function ResultsPage() {
  const pollId = useParams<params>().id;
  const currentUser = useQuery(api.users.current);
  const poll = useQuery(api.polls.get, pollId ? { pollId } : "skip");
  const responses = useQuery(api.polls.getResponses, pollId ? { pollId } : "skip");

  if (poll === undefined || responses === undefined || currentUser === undefined) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p>Loading…</p>
      </div>
    );
  }
  if (!poll || !currentUser || currentUser._id !== poll.createdBy) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p className="text-red-600">Poll not found.</p>
      </div>
    );
  }

  const responsesByQuestion = new Map<string, string[]>();
  for (const r of responses) {
    const list = responsesByQuestion.get(r.pollQuestionId) ?? [];
    list.push(r.response as string);
    responsesByQuestion.set(r.pollQuestionId, list);
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6">
        <h1 className="font-semibold text-2xl">{poll.title} – Results</h1>
      </div>

      <div className="grid gap-4">
        {poll.questions.map((q) => {
          const all = responsesByQuestion.get(q._id) ?? [];
          if (q.type === "text") {
            return (
              <Card key={q._id} className="grid gap-3 p-4">
                <h2 className="font-medium text-lg">{q.question}</h2>
                {all.length === 0 ? (
                  <p className="text-muted-foreground text-sm">No responses yet.</p>
                ) : (
                  <ul className="list-inside list-disc">
                    {all.slice(0, 20).map((t, i) => (
                      <li key={`${q._id}-${t}-${i}`}>{t}</li>
                    ))}
                  </ul>
                )}
              </Card>
            );
          }

          // Aggregate for choice questions
          const counts = new Map<string, number>();
          for (const opt of q.options) counts.set(opt, 0);
          for (const r of all) {
            if (q.type === "multiple-choice") {
              const parts = r ? (Array.isArray(r) ? r : [r]) : [];
              for (const p of parts) counts.set(p, (counts.get(p) ?? 0) + 1);
            } else {
              counts.set(r, (counts.get(r) ?? 0) + 1);
            }
          }
          const total = all.length || 1;

          return (
            <Card key={q._id} className="grid gap-3 p-4">
              <h2 className="font-medium text-lg">{q.question}</h2>
              <div className="grid gap-2">
                {q.options.map((opt) => {
                  const value = counts.get(opt) ?? 0;
                  const pct = Math.round((value / total) * 100);
                  return (
                    <div key={`${q._id}-${opt}`} className="grid gap-1">
                      <div className="flex items-center justify-between text-sm">
                        <span>{opt}</span>
                        <span className="text-muted-foreground">
                          {value} ({pct}%)
                        </span>
                      </div>
                      <div className="h-2 w-full rounded bg-muted">
                        <div className="h-2 rounded bg-primary" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

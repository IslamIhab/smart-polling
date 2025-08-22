"use client";
import { api } from "@smart-polling/backend/convex/_generated/api";
import type { Id } from "@smart-polling/backend/convex/_generated/dataModel";
import { useMutation, useQuery } from "convex/react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";

const MULTI_DELIM = "||";

type LocalAnswerMap = Record<string, string>; // key: pollQuestionId, value: response string

export default function ParticipatePage({ params }: { params: { id: string } }) {
  const pollId = params.id as Id<"poll">;
  const poll = useQuery(api.polls.get, pollId ? { pollId } : "skip");
  const respondToQuestion = useMutation(api.polls.respondToQuestion);
  const submitResponse = useMutation(api.polls.submitResponse);

  const [answers, setAnswers] = useState<LocalAnswerMap>({});

  useEffect(() => {
    // Reset local answers when poll changes
    setAnswers({});
  }, [poll?._id]);

  const isQuestionVisible = (questionIndex: number): boolean => {
    if (!poll) return false;
    const q = poll.questions[questionIndex];
    if (!q.reliesOn) return true;
    const dependsIndex = poll.questions.findIndex((qq) => qq._id === q.reliesOn?.questionId);
    if (dependsIndex < 0) return true;
    const dependsQ = poll.questions[dependsIndex];
    const dependsAns = answers[dependsQ._id];
    if (!dependsAns) return false;
    const [op, raw] = (q.reliesOn.condition || "").split(":");
    const value = (raw ?? "").trim();
    if (!op || !value) return true;
    if (op === "equals") return dependsAns === value;
    if (op === "contains") return dependsAns.includes(value);
    return true;
  };

  const handleSingleChange = async (pollQuestionId: Id<"pollQuestion">, value: string) => {
    setAnswers((prev) => ({ ...prev, [pollQuestionId]: value }));
    await respondToQuestion({ pollId, pollQuestionId, response: value });
  };

  const handleMultiToggle = async (pollQuestionId: Id<"pollQuestion">, option: string, checked: boolean) => {
    setAnswers((prev) => {
      const existing = prev[pollQuestionId] ? prev[pollQuestionId].split(MULTI_DELIM) : [];
      const nextArr = checked ? Array.from(new Set([...existing, option])) : existing.filter((o) => o !== option);
      const next = nextArr.join(MULTI_DELIM);
      void respondToQuestion({ pollId, pollQuestionId, response: next });
      return { ...prev, [pollQuestionId]: next };
    });
  };

  const handleTextChange = async (pollQuestionId: Id<"pollQuestion">, value: string) => {
    setAnswers((prev) => ({ ...prev, [pollQuestionId]: value }));
    await respondToQuestion({ pollId, pollQuestionId, response: value });
  };

  const handleSubmitAll = async () => {
    if (!poll || poll.questions.length === 0) return;
    const lastQ = poll.questions[poll.questions.length - 1];
    const lastAns = answers[lastQ._id] ?? "";
    await submitResponse({ pollId, pollQuestionId: lastQ._id, response: lastAns });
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

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <div className="mb-6">
        <h1 className="font-semibold text-2xl">{poll.title}</h1>
        <p className="text-muted-foreground">{poll.description}</p>
      </div>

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
                      />
                      <span>{opt}</span>
                    </label>
                  ))}
                </div>
              )}

              {q.type === "multiple-choice" && (
                <div className="grid gap-2">
                  {q.options.map((opt) => {
                    const current = answers[q._id]?.split(MULTI_DELIM) ?? [];
                    const checked = current.includes(opt);
                    return (
                      <label key={`${q._id}-${opt}`} className="flex items-center gap-2" htmlFor={`${q._id}-${opt}`}>
                        <Checkbox
                          checked={checked}
                          onCheckedChange={(v) => handleMultiToggle(q._id, opt, Boolean(v))}
                          id={`${q._id}-${opt}`}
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
                  />
                </div>
              )}
            </Card>
          );
        })}
      </div>

      <div className="mt-6 flex items-center gap-3">
        <Button onClick={handleSubmitAll}>Submit responses</Button>
        <Link className="text-sm underline" href={`/polls/${pollId}/results`}>
          View results
        </Link>
      </div>
    </div>
  );
}

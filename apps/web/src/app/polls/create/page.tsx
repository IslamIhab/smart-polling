"use client";
import { api } from "@smart-polling/backend/convex/_generated/api";
import { useMutation } from "convex/react";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type QuestionDraft = {
  type: "single-choice" | "multiple-choice" | "text";
  question: string;
  options?: string[];
  reliesOn?: { questionIndex: number; condition: string };
};

export default function CreatePollPage() {
  const createPoll = useMutation(api.polls.create);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<QuestionDraft[]>([{ type: "single-choice", question: "", options: [""] }]);
  const titleId = useId();
  const descriptionId = useId();

  function updateQuestion(index: number, update: Partial<QuestionDraft>) {
    setQuestions((prev) => {
      const next = [...prev];
      next[index] = { ...next[index], ...update };
      return next;
    });
  }

  function addOption(qi: number) {
    setQuestions((prev) => {
      const next = [...prev];
      const opts = next[qi].options ?? [];
      next[qi] = { ...next[qi], options: [...opts, ""] };
      return next;
    });
  }

  function updateOption(qi: number, oi: number, value: string) {
    setQuestions((prev) => {
      const next = [...prev];
      const opts = [...(next[qi].options ?? [])];
      opts[oi] = value;
      next[qi] = { ...next[qi], options: opts };
      return next;
    });
  }

  function addQuestion() {
    setQuestions((prev) => [...prev, { type: "text", question: "" }]);
  }

  function removeQuestion(idx: number) {
    setQuestions((prev) => prev.filter((_, i) => i !== idx));
  }

  async function onSubmit() {
    const sanitized = questions.map((q) => ({
      ...q,
      options: q.type === "text" ? [] : (q.options ?? []).filter((s) => s.trim()),
    }));
    await createPoll({
      title,
      description,
      questions: sanitized,
    });
    setTitle("");
    setDescription("");
    setQuestions([{ type: "single-choice", question: "", options: [""] }]);
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <h1 className="mb-4 font-semibold text-2xl">Create a Poll</h1>
      <div className="grid gap-6">
        <Card className="grid gap-3 p-4">
          <div className="grid gap-2">
            <Label htmlFor={titleId}>Title</Label>
            <Input id={titleId} value={title} onChange={(e) => setTitle(e.target.value)} />
          </div>
          <div className="grid gap-2">
            <Label htmlFor={descriptionId}>Description</Label>
            <Input id={descriptionId} value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </Card>

        <div className="grid gap-4">
          {questions.map((q, qi) => {
            const qId = `${titleId}-q-${qi}`;
            return (
              <Card key={`${q.question}-${qi}`} className="grid gap-4 p-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-medium text-lg">Question {qi + 1}</h2>
                  <Button variant="ghost" onClick={() => removeQuestion(qi)}>
                    Remove
                  </Button>
                </div>

                <div className="grid gap-2">
                  <Label>Type</Label>
                  <div className="flex flex-wrap gap-2">
                    {(["single-choice", "multiple-choice", "text"] as const).map((t) => (
                      <Button
                        key={t}
                        variant={q.type === t ? "default" : "outline"}
                        size="sm"
                        onClick={() => updateQuestion(qi, { type: t })}
                      >
                        {t}
                      </Button>
                    ))}
                  </div>
                </div>

                <div className="grid gap-2">
                  <Label htmlFor={qId}>Question</Label>
                  <Input
                    id={qId}
                    value={q.question}
                    onChange={(e) => updateQuestion(qi, { question: e.target.value })}
                  />
                </div>

                {q.type !== "text" && (
                  <div className="grid gap-3">
                    <Label>Options</Label>
                    <div className="grid gap-2">
                      {(q.options ?? []).map((opt, oi) => (
                        <Input
                          key={`${qId}-opt-${opt || oi}`}
                          value={opt}
                          onChange={(e) => updateOption(qi, oi, e.target.value)}
                          placeholder={`Option ${oi + 1}`}
                        />
                      ))}
                    </div>
                    <div>
                      <Button variant="outline" size="sm" onClick={() => addOption(qi)}>
                        Add option
                      </Button>
                    </div>
                  </div>
                )}

                <div className="grid gap-2">
                  <Label>Show this question only if...</Label>
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <select
                      className="w-full rounded-md border bg-background p-2 sm:w-48"
                      value={q.reliesOn?.questionIndex ?? ""}
                      onChange={(e) =>
                        updateQuestion(qi, {
                          reliesOn:
                            e.target.value === ""
                              ? undefined
                              : {
                                  questionIndex: Number(e.target.value),
                                  condition: q.reliesOn?.condition ?? "",
                                },
                        })
                      }
                    >
                      <option value="">No dependency</option>
                      {questions
                        .map((_, idx) => ({ idx }))
                        .filter(({ idx }) => idx < qi)
                        .map(({ idx }) => (
                          <option key={`${qId}-dep-${idx}`} value={idx}>
                            Question {idx + 1}
                          </option>
                        ))}
                    </select>

                    <Input
                      placeholder="Condition (e.g. equals:Yes, contains:blue)"
                      value={q.reliesOn?.condition ?? ""}
                      onChange={(e) =>
                        updateQuestion(qi, {
                          reliesOn: q.reliesOn ? { ...q.reliesOn, condition: e.target.value } : undefined,
                        })
                      }
                      className="flex-1"
                    />
                  </div>
                  <p className="text-muted-foreground text-xs">
                    Simple logic format: "equals:VALUE" or "contains:VALUE" applied to the selected previous question.
                  </p>
                </div>
              </Card>
            );
          })}

          <div>
            <Button variant="outline" onClick={addQuestion}>
              Add question
            </Button>
          </div>
        </div>

        <div>
          <Button onClick={onSubmit} disabled={!title.trim() || questions.some((q) => !q.question.trim())}>
            Create poll
          </Button>
        </div>
      </div>
    </div>
  );
}

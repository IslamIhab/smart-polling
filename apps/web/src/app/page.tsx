"use client";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export default function Home() {
  const router = useRouter();
  const [joinId, setJoinId] = useState("");
  const joinInputId = useId();

  return (
    <div className="container mx-auto max-w-3xl px-4 py-2">
      <div className="grid gap-6">
        <section className="rounded-lg border p-4">
          <h2 className="mb-2 font-medium">Participate in a poll</h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <label htmlFor={joinInputId} className="text-muted-foreground text-sm">
              Enter poll ID
            </label>
            <Input
              id={joinInputId}
              placeholder="e.g. 1a2b3c4d5e"
              value={joinId}
              onChange={(e) => setJoinId(e.target.value)}
              className="w-full sm:w-64"
            />
            <Button
              onClick={() => {
                if (!joinId.trim()) return;
                router.push(`/polls/${joinId.trim()}`);
              }}
            >
              Join
            </Button>
          </div>
        </section>
      </div>
    </div>
  );
}

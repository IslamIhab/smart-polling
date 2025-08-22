"use client";
import { api } from "@smart-polling/backend/convex/_generated/api";
import { usePaginatedQuery, useQuery } from "convex/react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function MyPollsPage() {
  const currentUser = useQuery(api.users.current);
  const polls = usePaginatedQuery(api.polls.getMyPolls, {}, { initialNumItems: 10 });

  if (currentUser === undefined) {
    return (
      <div className="container mx-auto max-w-3xl px-4 py-6">
        <p>Loading…</p>
      </div>
    );
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <div className="mb-4 flex items-center justify-between">
        <h1 className="font-semibold text-2xl">My Polls</h1>
        <Link href="/polls/create">
          <Button>Create</Button>
        </Link>
      </div>

      <div className="grid gap-4">
        {polls.results.map((p) => (
          <Card key={p._id}>
            <CardHeader>
              <CardTitle>{p.title}</CardTitle>
              {p.description && <CardDescription>{p.description}</CardDescription>}
            </CardHeader>
            <CardContent className="flex flex-wrap gap-2">
              <Link href={`/polls/${p._id}`}>
                <Button>Open</Button>
              </Link>
              <Link href={`/polls/${p._id}/results`}>
                <Button variant="outline">Results</Button>
              </Link>
            </CardContent>
          </Card>
        ))}

        {polls.status === "CanLoadMore" && <Button onClick={() => polls.loadMore(10)}>Load more</Button>}

        {!polls.results.length && <div className="text-muted-foreground">You haven't created any polls yet.</div>}
      </div>
    </div>
  );
}

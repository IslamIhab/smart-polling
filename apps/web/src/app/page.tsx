import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function Home() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-6">
      <Card>
        <CardHeader>
          <CardTitle>Smart Polling Platform</CardTitle>
          <CardDescription>Create conditional polls, participate, and view live results.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex gap-3">
            <Link href="/polls/create">
              <Button>Create a poll</Button>
            </Link>
            <Link href="/explore">
              <Button variant="outline">Explore polls</Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

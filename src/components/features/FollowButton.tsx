"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";

export function FollowButton({
  politicianId,
  initialFollowing,
  isAuthenticated,
  size = "md",
}: {
  politicianId: string;
  initialFollowing: boolean;
  isAuthenticated: boolean;
  size?: "sm" | "md" | "lg";
}) {
  const [following, setFollowing] = useState(initialFollowing);
  const [pending, startTransition] = useTransition();
  const router = useRouter();
  const toast = useToast();

  function onClick() {
    if (!isAuthenticated) {
      router.push(`/logowanie?next=${encodeURIComponent(window.location.pathname)}`);
      return;
    }

    startTransition(async () => {
      const res = await fetch("/api/follow", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ politicianId }),
      });

      if (res.ok) {
        const data = await res.json();
        setFollowing(data.following);
        toast.push(data.following ? "Obserwujesz tego polityka" : "Przestałeś(aś) obserwować");
      }
    });
  }

  return (
    <Button variant="secondary" size={size} onClick={onClick} disabled={pending}>
      {following ? "Obserwujesz" : "Obserwuj"}
    </Button>
  );
}

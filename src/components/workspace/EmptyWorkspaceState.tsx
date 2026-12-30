"use client";

import Link from "next/link";
import { ArrowRight, FolderPlus, Plus } from "lucide-react";
import { Button } from "@/components/ui/button";

interface EmptyWorkspaceStateProps {
  onNewProject?: () => void;
}

export function EmptyWorkspaceState({
  onNewProject,
}: EmptyWorkspaceStateProps) {
  return (
    <div
      data-testid="empty-workspace-state"
      className="mx-auto my-6 sm:my-8 flex max-w-xl flex-col items-center justify-center rounded-[12px] border border-dashed border-border bg-secondary/35 px-4 py-10 sm:px-6 sm:py-14 text-center space-y-4"
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-accent text-primary">
        <FolderPlus className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <h2 className="font-serif text-[clamp(1.25rem,1rem+1vw,1.5rem)] font-semibold text-primary">
          Your workspace is ready.
        </h2>
        <p className="text-sm text-muted-foreground">
          Create your first project to turn client requests into clear project
          briefs.
        </p>
      </div>
      {onNewProject ? (
        <Button type="button" size="lg" className="w-full sm:w-auto" onClick={onNewProject}>
          <Plus className="h-4 w-4" aria-hidden="true" />
          Create your first project
        </Button>
      ) : (
        <Button asChild size="lg" className="w-full sm:w-auto">
          <Link href="/new">
            Create your first project
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </Button>
      )}
    </div>
  );
}

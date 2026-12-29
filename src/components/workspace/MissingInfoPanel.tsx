"use client";

import { HelpCircle, MinusCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { PriorityBadge } from "@/components/workspace/StatusBadge";
import type { MissingInfoItem } from "@/lib/validation/schemas";

interface MissingInfoPanelProps {
  missingItems: MissingInfoItem[];
}

export function MissingInfoPanel({ missingItems }: MissingInfoPanelProps) {
  const notMentioned = missingItems.filter((m) => m.relevance === "not_mentioned");
  const notApplicable = missingItems.filter((m) => m.relevance === "not_applicable");

  return (
    <div className="space-y-4">
      <div className="space-y-2.5">
        <h4 className="text-sm font-semibold text-foreground">
          Not mentioned ({notMentioned.length})
        </h4>
        {notMentioned.length === 0 ? (
          <p className="rounded-[12px] border border-border bg-secondary/40 px-4 py-3 text-sm text-muted-foreground">
            All relevant discovery topics were addressed in the request.
          </p>
        ) : (
          <div className="grid gap-2.5 sm:grid-cols-2">
            {notMentioned.map((item) => (
              <Card key={item.id} className="bg-background">
                <CardContent className="p-3.5 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                      <HelpCircle
                        className="h-3.5 w-3.5 text-missing"
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    {item.priority ? (
                      <PriorityBadge priority={item.priority} />
                    ) : null}
                  </div>
                  <p className="text-xs text-muted-foreground">{item.reason}</p>
                  {item.question ? (
                    <p className="text-xs text-foreground">
                      <strong>Ask:</strong> {item.question}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>

      {notApplicable.length > 0 ? (
        <details className="rounded-[12px] border border-border bg-secondary/40 p-3.5">
          <summary className="flex items-center gap-2 text-xs font-medium text-muted-foreground cursor-pointer">
            <MinusCircle className="h-3.5 w-3.5" aria-hidden="true" />
            Not applicable for this project type ({notApplicable.length})
          </summary>
          <ul className="mt-2.5 space-y-1.5 text-xs text-muted-foreground">
            {notApplicable.map((item) => (
              <li key={item.id}>
                <strong className="text-foreground">{item.label}:</strong>{" "}
                {item.reason}
              </li>
            ))}
          </ul>
        </details>
      ) : null}
    </div>
  );
}

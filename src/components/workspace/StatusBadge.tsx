import {
  AlertTriangle,
  Ban,
  CheckCircle2,
  HelpCircle,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { Priority, RequirementStatus } from "@/lib/validation/schemas";

export function StatusBadge({ status }: { status: RequirementStatus }) {
  if (status === "confirmed") {
    return (
      <Badge variant="confirmed">
        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
        Confirmed
      </Badge>
    );
  }
  if (status === "unclear") {
    return (
      <Badge variant="unclear">
        <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
        Unclear
      </Badge>
    );
  }
  return (
    <Badge variant="missing">
      <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
      Missing
    </Badge>
  );
}

export function PriorityBadge({ priority }: { priority: Priority }) {
  if (priority === "high") {
    return (
      <Badge variant="missing">
        <AlertTriangle className="h-3 w-3" aria-hidden="true" />
        High priority
      </Badge>
    );
  }
  if (priority === "medium") {
    return (
      <Badge variant="unclear">
        <HelpCircle className="h-3 w-3" aria-hidden="true" />
        Medium priority
      </Badge>
    );
  }
  return <Badge variant="default">Low priority</Badge>;
}

export function ExcludedBadge() {
  return (
    <Badge variant="default">
      <Ban className="h-3 w-3" aria-hidden="true" />
      Excluded from scope
    </Badge>
  );
}

export function VerifiedBadge() {
  return (
    <Badge variant="confirmed">
      <ShieldCheck className="h-3 w-3" aria-hidden="true" />
      Verified by you
    </Badge>
  );
}

import type { OrchestrationV2ProviderSession } from "@t3tools/contracts/orchestrationV2";
import { ChartNoAxesColumnIcon } from "lucide-react";
import { memo } from "react";

import { SharedTooltipTrigger } from "../ui/shared-tooltip";

type ExtensionStatus = NonNullable<OrchestrationV2ProviderSession["extensionStatuses"]>[number];

const TOKENS_PER_SECOND = /~?\d+(?:\.\d+)?\s*tok\/s/i;

/** The compact rate OpenCode shows in its top bar; null when a status carries no token speed. */
export function extensionStatusRate(text: string): string | null {
  const match = TOKENS_PER_SECOND.exec(text);
  return match === null ? null : match[0].replace(/\s+/, " ");
}

export interface ExtensionStatusSummary {
  readonly rate: string | null;
  readonly details: string;
}

export function summarizeExtensionStatuses(
  statuses: readonly ExtensionStatus[],
): ExtensionStatusSummary {
  const details = statuses
    .map((status) => status.text.trim())
    .filter((text) => text.length > 0)
    .join(" · ");
  const rate =
    statuses.map((status) => extensionStatusRate(status.text)).find((value) => value !== null) ??
    null;
  return { rate, details };
}

/**
 * Live provider extension status (Pi's footer status) shown in the thread header the way
 * OpenCode shows its top-bar token speed: a small icon and the rate, with the full text in
 * a tooltip.
 */
export const ExtensionStatusIndicator = memo(function ExtensionStatusIndicator({
  statuses,
}: {
  readonly statuses: readonly ExtensionStatus[];
}) {
  const { rate, details } = summarizeExtensionStatuses(statuses);
  if (details.length === 0) return null;
  const label = rate ?? details;
  const full = `Pi · ${details}`;
  return (
    <SharedTooltipTrigger
      side="bottom"
      label={<span className="text-muted-foreground">{full}</span>}
      render={
        <output
          aria-label={full}
          className="inline-flex min-w-0 shrink-0 items-center gap-1.5 text-xs text-muted-foreground tabular-nums"
        />
      }
    >
      <ChartNoAxesColumnIcon className="size-3.5 shrink-0" aria-hidden />
      <span className="max-w-48 truncate whitespace-nowrap">{label}</span>
    </SharedTooltipTrigger>
  );
});

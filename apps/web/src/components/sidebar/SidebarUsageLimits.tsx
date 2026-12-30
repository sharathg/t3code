import { useAtomValue } from "@effect/atom-react";
import { environmentIdsKey, refreshUsageLimits } from "@t3tools/client-runtime/state/usage";
import type { ServerProviderUsageWindow } from "@t3tools/contracts/providerUsageLimits";
import {
  collectLimitAccounts,
  collectLimitPools,
  displayLimitWindows,
  usageLimitDisplayPercent,
  type LimitPool,
  type LimitPoolWindow,
} from "@t3tools/shared/usageLimits";
import { formatDuration } from "@t3tools/shared/usageLimitsCopy";
import { T, useGT, useMessages } from "gt-react";
import { memo, useEffect, useEffectEvent } from "react";

import { useNowMinute } from "../../hooks/useNowMinute";
import { useClientSettings } from "../../hooks/useSettings";
import { cn } from "../../lib/utils";
import { environmentPresentations } from "../../state/presentation";
import { serverEnvironment } from "../../state/server";
import { useAtomCommand } from "../../state/use-atom-command";
import { ProviderInstanceIcon } from "../chat/ProviderInstanceIcon";
import { providerClients } from "../settings/providerDriverMeta";
import { SharedTooltipTrigger } from "../ui/shared-tooltip";
import { barColor } from "../usage/UsageLimits";

/** Sidebar rows are narrow, so the generic 5-hour window shows as "5H". */
export function compactUsageWindowLabel(
  window: Pick<ServerProviderUsageWindow, "kind" | "label">,
): string {
  return window.kind === "session" && window.label === "Session" ? "5H" : window.label;
}

/** Mirrors the thread-details limits: exhaustion is an error, near-empty or ahead of pace is a warning. */
export function sidebarUsageWindowTone(left: number, ahead: boolean): "error" | "warning" | null {
  if (left <= 10) return "error";
  if (left <= 20 || ahead) return "warning";
  return null;
}

function nextPoolResetAt(window: LimitPoolWindow, now: number): number | null {
  let next: number | null = null;
  for (const reset of window.resets) {
    if (reset.at <= now || reset.restoresPercent <= 0) continue;
    if (next === null || reset.at < next) next = reset.at;
  }
  return next;
}

function UsageWindowRow({
  color,
  now,
  showUsed,
  window,
}: {
  readonly color: string;
  readonly now: number;
  readonly showUsed: boolean;
  readonly window: LimitPoolWindow;
}) {
  const gt = useGT();
  const m = useMessages();
  const left = window.remainingPercent;
  const displayed = usageLimitDisplayPercent(left, showUsed);
  const elapsedLeft = window.paceRemainingPercent;
  const ahead =
    window.pace === "ahead" &&
    left > 0 &&
    elapsedLeft !== null &&
    left < elapsedLeft &&
    elapsedLeft < 100;
  const tone = sidebarUsageWindowTone(left, ahead);
  const resetAt = nextPoolResetAt(window, now);
  const resetsIn = resetAt === null ? null : formatDuration(resetAt - now, m);
  const rowLabel = compactUsageWindowLabel(window);
  const summary = showUsed
    ? gt`${{ label: window.label }}: ${{ used: displayed }}% used`
    : gt`${{ label: window.label }}: ${{ left }}% left`;
  return (
    <SharedTooltipTrigger
      side="right"
      align="center"
      label={
        <div className="flex flex-col gap-0.5">
          <span className="text-foreground">{summary}</span>
          {resetsIn ? (
            <span className="text-muted-foreground">{gt`Resets in ${{ duration: resetsIn }}`}</span>
          ) : null}
        </div>
      }
      render={
        <div
          role="img"
          aria-label={summary}
          tabIndex={0}
          className="grid cursor-default grid-cols-[3.75rem_minmax(0,1fr)_2.3rem] items-center gap-x-2 rounded-sm py-0.5 outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring"
        />
      }
    >
      <span className="truncate text-3xs text-sidebar-muted-foreground">{rowLabel}</span>
      <span className="relative h-1 overflow-hidden rounded-full bg-muted-foreground/25">
        {displayed > 0 ? (
          <span
            className="absolute inset-y-0 left-0 rounded-full"
            style={{ width: `${displayed}%`, minWidth: 2, backgroundColor: color }}
          />
        ) : null}
      </span>
      <span
        className={cn(
          "text-right text-3xs font-medium tabular-nums",
          tone === "error"
            ? "text-error-foreground"
            : tone === "warning"
              ? "text-warning-foreground"
              : "text-sidebar-foreground/85",
        )}
      >
        {displayed}%
      </span>
    </SharedTooltipTrigger>
  );
}

function ProviderUsageLimit({
  pool,
  now,
  showUsed,
}: {
  readonly pool: LimitPool;
  readonly now: number;
  readonly showUsed: boolean;
}) {
  const label = providerClients.get(pool.driver)?.label ?? String(pool.driver);
  const windows = displayLimitWindows(pool);
  if (windows.length === 0) return null;
  const color = barColor(pool.driver);
  return (
    <div className="flex flex-col gap-1">
      <div className="flex items-center gap-1.5 text-xs font-medium text-sidebar-foreground">
        <ProviderInstanceIcon
          driverKind={pool.driver}
          displayName={label}
          size="compact"
          indicatorBackground="var(--sidebar)"
          className="size-4 shrink-0"
          iconClassName="size-3.5"
        />
        <span className="truncate">{label}</span>
      </div>
      <div className="flex flex-col gap-1">
        {windows.map((window) => (
          <UsageWindowRow
            key={window.id}
            color={color}
            now={now}
            showUsed={showUsed}
            window={window}
          />
        ))}
      </div>
    </div>
  );
}

/** Subscription usage limits for every provider, grouped by provider, in the sidebar footer. */
export const SidebarUsageLimits = memo(function SidebarUsageLimits() {
  const presentations = useAtomValue(environmentPresentations.presentationsWithProvidersAtom);
  const nowMinute = useNowMinute();
  const now = Date.parse(`${nowMinute}:00.000Z`);
  const showUsed = useClientSettings((settings) => settings.usageLimitsShowUsed);
  const refreshProviders = useAtomCommand(serverEnvironment.refreshProviders, {
    reportFailure: false,
  });
  const connectedEnvironmentsKey = environmentIdsKey(
    [...presentations]
      .filter(
        ([, presentation]) =>
          presentation.connection.phase === "connected" && presentation.serverConfig !== null,
      )
      .map(([environmentId]) => environmentId),
  );
  const refreshLimits = useEffectEvent(() => {
    for (const [environmentId, presentation] of presentations) {
      if (presentation.connection.phase !== "connected" || presentation.serverConfig === null) {
        continue;
      }
      void refreshUsageLimits(
        environmentId,
        () => refreshProviders({ environmentId, input: { limitsOnly: true, fresh: false } }),
        true,
      ).catch(() => undefined);
    }
  });
  // oxlint-disable-next-line t3code/no-unreasoned-state-sync -- keeps provider limit snapshots in step with the server: probes when environments connect and as each minute passes (automatic probes are throttled to one every 5 minutes)
  useEffect(() => {
    if (connectedEnvironmentsKey !== "" && nowMinute !== "") {
      refreshLimits();
    }
  }, [connectedEnvironmentsKey, nowMinute]);

  const pools = collectLimitPools(collectLimitAccounts(presentations), now);
  if (pools.length === 0) return null;
  return (
    <div className="flex max-h-64 shrink-0 flex-col gap-2 overflow-y-auto rounded-lg border border-sidebar-border bg-sidebar-control-surface px-2 py-2">
      <div className="px-0.5 text-3xs font-medium tracking-wide text-sidebar-muted-foreground uppercase">
        <T>Usage limits</T>
      </div>
      {pools.map((pool) => (
        <ProviderUsageLimit key={pool.driver} pool={pool} now={now} showUsed={showUsed} />
      ))}
    </div>
  );
});

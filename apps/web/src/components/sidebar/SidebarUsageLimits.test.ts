import { describe, expect, it } from "vite-plus/test";

import { compactUsageWindowLabel, sidebarUsageWindowTone } from "./SidebarUsageLimits";

describe("sidebar usage limit rows", () => {
  it("shortens the generic five-hour window to 5H", () => {
    expect(compactUsageWindowLabel({ kind: "session", label: "Session" })).toBe("5H");
  });

  it("keeps provider-specific window labels", () => {
    expect(compactUsageWindowLabel({ kind: "session", label: "Go session" })).toBe("Go session");
    expect(compactUsageWindowLabel({ kind: "weekly", label: "Weekly" })).toBe("Weekly");
    expect(compactUsageWindowLabel({ kind: "monthly", label: "Monthly spend" })).toBe(
      "Monthly spend",
    );
    expect(compactUsageWindowLabel({ kind: "other", label: "Credits" })).toBe("Credits");
  });

  it("marks nearly empty windows as errors and ahead-of-pace windows as warnings", () => {
    expect(sidebarUsageWindowTone(50, false)).toBeNull();
    expect(sidebarUsageWindowTone(20, false)).toBe("warning");
    expect(sidebarUsageWindowTone(60, true)).toBe("warning");
    expect(sidebarUsageWindowTone(10, false)).toBe("error");
    expect(sidebarUsageWindowTone(0, false)).toBe("error");
    expect(sidebarUsageWindowTone(0, true)).toBe("error");
  });
});

import { describe, expect, it } from "vite-plus/test";

import { extensionStatusRate, summarizeExtensionStatuses } from "./ExtensionStatusIndicator";

describe("header extension status indicator", () => {
  it("extracts the compact token rate from the Pi footer status", () => {
    expect(extensionStatusRate("⚡ 215 tok/s decode · 117 tok · draft 57%")).toBe("215 tok/s");
    expect(extensionStatusRate("⚡ 287 tok/s")).toBe("287 tok/s");
    expect(extensionStatusRate("⚡ ~250 tok/s est.")).toBe("~250 tok/s");
    expect(extensionStatusRate("Watching 4 files")).toBeNull();
  });

  it("prefers the first reported rate and keeps the full status for the tooltip", () => {
    expect(
      summarizeExtensionStatuses([
        { key: "tps", text: "⚡ 215 tok/s decode · 117 tok · draft 57%" },
      ]),
    ).toEqual({
      rate: "215 tok/s",
      details: "⚡ 215 tok/s decode · 117 tok · draft 57%",
    });
    expect(
      summarizeExtensionStatuses([
        { key: "watch", text: "Watching 4 files" },
        { key: "tps", text: "⚡ 287 tok/s" },
      ]),
    ).toEqual({
      rate: "287 tok/s",
      details: "Watching 4 files · ⚡ 287 tok/s",
    });
    expect(summarizeExtensionStatuses([{ key: "watch", text: "   " }])).toEqual({
      rate: null,
      details: "",
    });
  });
});

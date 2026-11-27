import { afterEach, describe, expect, it, vi } from "vitest";
import { loadUiVersion, saveUiVersion, uiVersionKey } from "./useUiPreference";

afterEach(() => vi.unstubAllGlobals());

describe("browser UI preference", () => {
  it.each([null, "", "v1", "v3", '<script>'])('falls back to v1 for %s', (stored) => {
    vi.stubGlobal("window", { localStorage: { getItem: () => stored } });
    expect(loadUiVersion()).toBe("v1");
  });
  it("restores v2", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => "v2" } });
    expect(loadUiVersion()).toBe("v2");
  });
  it("handles blocked storage access", () => {
    vi.stubGlobal("window", { get localStorage() { throw new Error("blocked"); } });
    expect(loadUiVersion()).toBe("v1");
    expect(saveUiVersion("v2")).toBe(false);
  });
  it("reports a failed write", () => {
    vi.stubGlobal("window", { localStorage: { setItem: () => { throw new Error("quota"); } } });
    expect(saveUiVersion("v2")).toBe(false);
  });
  it("stores only the UI preference", () => {
    const setItem = vi.fn();
    vi.stubGlobal("window", { localStorage: { setItem } });
    expect(saveUiVersion("v2")).toBe(true);
    expect(setItem).toHaveBeenCalledExactlyOnceWith(uiVersionKey, "v2");
  });
});

import { afterEach, describe, expect, it, vi } from "vitest";
import { loadStoredFxRates, isFxCacheFresh, saveStoredFxRates } from "./fxStorage";
import { clearLegacyPortfolioState, loadLegacyPortfolioState } from "./portfolioBackup";
import { saveSecurityMasters } from "./securityMastersStorage";

afterEach(() => vi.unstubAllGlobals());
describe("optional browser caches", () => {
  it("does not block startup or refresh when browser storage is denied", () => {
    vi.stubGlobal("window", { get localStorage() { throw new Error("denied"); } });
    expect(loadStoredFxRates()).toEqual({});
    expect(isFxCacheFresh()).toBe(false);
    expect(loadLegacyPortfolioState()).toBeNull();
    expect(() => clearLegacyPortfolioState()).not.toThrow();
    expect(() => saveStoredFxRates({})).not.toThrow();
    expect(() => saveSecurityMasters([])).not.toThrow();
  });
  it("still reports malformed legacy portfolio data", () => {
    vi.stubGlobal("window", { localStorage: { getItem: () => "invalid json" } });
    expect(() => loadLegacyPortfolioState()).toThrow("JSON 형식");
  });
});

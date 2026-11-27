import { describe, expect, it } from "vitest";
import { buildAllocationComparison } from "./v2PortfolioView";
import { buildAccountSnapshot, summarizeAssets } from "./calculations";
import { portfolioSeed } from "./data";

const rates = { KRW: 1, USD: 1400 };
describe("v2 allocation comparison", () => {
  it("uses the shared snapshot for current weights and never invents cash targets", () => {
    const snapshot = buildAccountSnapshot(portfolioSeed.holdings, portfolioSeed.targets, portfolioSeed.cashPositions, undefined, rates);
    const summary = summarizeAssets(snapshot.rows, snapshot.cashValue);
    const result = buildAllocationComparison(snapshot.rows, portfolioSeed.cashPositions, portfolioSeed.targets, portfolioSeed.accounts, rates, summary);
    for (const item of summary) expect(result.find(row => row.category === item.assetClass)?.current).toBe(item.percent);
    expect(result.find(row => row.category === "현금")?.target).toBeNull();
  });
  it("weights targets by each account value and includes unheld targets", () => {
    const accounts = [{ id: "a", name: "A", broker: "test" }, { id: "b", name: "B", broker: "test" }];
    const targets = [
      { accountId: "a", assetClass: "주식", symbol: "X", productName: "X", suitability: "일반" as const, targetPercent: 100 },
      { accountId: "b", assetClass: "채권", symbol: "Y", productName: "Y", suitability: "일반" as const, targetPercent: 50 },
    ];
    const cash = [{ accountId: "a", currency: "KRW" as const, amount: 100 }, { accountId: "b", currency: "KRW" as const, amount: 300 }];
    const result = buildAllocationComparison([], cash, targets, accounts, rates, []);
    expect(result.find(row => row.category === "주식")).toEqual({category:"주식",current:0,target:25});
    expect(result.find(row => row.category === "채권")?.target).toBe(37.5);
    expect(result.reduce((sum, row) => sum + (row.target ?? 0), 0)).toBe(62.5);
    expect(buildAllocationComparison([], cash, targets, accounts.slice(0, 1), rates, []).map(row => row.target)).toEqual([100]);
  });
  it("keeps zero-value portfolios finite", () => {
    const result = buildAllocationComparison([], [], portfolioSeed.targets, portfolioSeed.accounts, rates, []);
    expect(result.every(row => row.target === 0)).toBe(true);
  });
});

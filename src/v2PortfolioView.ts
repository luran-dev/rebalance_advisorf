import type { Account, AssetSummary, CashPosition, ExchangeRates, HoldingRow, TargetAsset } from "./types";

export function buildAllocationComparison(
  rows: readonly HoldingRow[], cash: readonly CashPosition[], targets: readonly TargetAsset[],
  accounts: readonly Account[], rates: ExchangeRates, summary: readonly AssetSummary[],
) {
  const totals = new Map(accounts.map(account => [account.id, 0]));
  for (const row of rows) totals.set(row.accountId, (totals.get(row.accountId) ?? 0) + row.marketValue);
  for (const item of cash) {
    if (totals.has(item.accountId)) totals.set(item.accountId, (totals.get(item.accountId) ?? 0) + item.amount * rates[item.currency]);
  }
  const total = [...totals.values()].reduce((sum, value) => sum + value, 0);
  const targetValues = new Map<string, number>();
  for (const target of targets) {
    if (!totals.has(target.accountId)) continue;
    const row = rows.find(item => item.accountId === target.accountId && item.symbol === target.symbol);
    const category = row?.assetClass ?? target.assetClass;
    targetValues.set(category, (targetValues.get(category) ?? 0) + (totals.get(target.accountId) ?? 0) * target.targetPercent / 100);
  }
  const categories = [...new Set([...summary.map(item => item.assetClass), ...targetValues.keys()])];
  return categories.map(category => ({
    category,
    current: summary.find(item => item.assetClass === category)?.percent ?? 0,
    target: targetValues.has(category) ? (total === 0 ? 0 : (targetValues.get(category) ?? 0) / total * 100) : null,
  }));
}

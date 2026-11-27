import { useEffect, useMemo, useRef, useState } from "react";
import {
  addAccount,
  deleteAccount,
  setCashPosition,
  updateAccount,
  type CashPositionUpdate,
  type PortfolioState,
} from "./accountState";
import { buildAccountSnapshot, summarizeAssets, summarizeRisks } from "./calculations";
import { AccountManager } from "./components/AccountManager";
import { AllocationDonut } from "./components/AllocationDonut";
import { AppShellNav, type AppView, type PortfolioView } from "./components/AppShellNav";
import { AppTopbar } from "./components/AppTopbar";
import { HoldingsTable } from "./components/HoldingsTable";
import { InstrumentManager } from "./components/InstrumentManager";
import { MarketDetailDialog } from "./components/MarketDetailDialog";
import { MetricTile } from "./components/MetricTile";
import { ResizableAnalysisGrid } from "./components/ResizableAnalysisGrid";
import { StrategyTable } from "./components/StrategyTable";
import { DataManager } from "./components/DataManager";
import { V2Utility, V2PortfolioHeader, V2PortfolioTabs, V2Review, type PortfolioTab } from "./components/V2Portfolio";
import { buildAllocationComparison } from "./v2PortfolioView";
import { portfolioSeed } from "./data";
import { UiSettingsDialog } from "./components/UiSettingsDialog";
import { useUiPreference } from "./useUiPreference";
import { formatKrw, formatPercent } from "./format";
import { addHolding, deleteHolding, updateHolding, type HoldingSelection, type HoldingUpdate } from "./holdingState";
import { addInstrument, deleteInstrument, updatePortfolioInstrument } from "./instrumentState";
import { resolveInstrumentRisk } from "./instrumentRisk";
import { enrichMarketDetailSubject } from "./marketDetailSubject";
import { addTargetAllocation, deleteTargetAllocation, updateTargetAllocation } from "./targetAllocationState";
import { usePortfolioRefresh } from "./usePortfolioRefresh";
import { usePortfolioState } from "./usePortfolioState";
import type { AccountDraft, AccountId, HoldingKey, Instrument, InstrumentDraft, MarketDetailSubject, SymbolCode, TargetAllocationDraft, TargetAllocationKey } from "./types";

export function App({
  initialPortfolio,
  userEmail,
  onLogout,
}: {
  readonly initialPortfolio: PortfolioState;
  readonly userEmail: string;
  readonly onLogout: () => Promise<void>;
}) {
  const [activeView, setActiveView] = useState<AppView>("all");
  const { version, applyVersion, message: uiMessage } = useUiPreference();
  const [isUiSettingsOpen, setIsUiSettingsOpen] = useState(false);
  const [portfolioTab, setPortfolioTab] = useState<PortfolioTab>("review");
  const [lastDetailTab, setLastDetailTab] = useState<Exclude<PortfolioTab, "targets">>("review");
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const mobileNavWasOpen = useRef(false);
  useEffect(() => {
    if (version !== "v2") return;
    if (mobileNavOpen) {
      document.querySelector<HTMLElement>('#app-navigation .nav-item')?.focus();
    } else if (mobileNavWasOpen.current) {
      document.getElementById("v2-menu-toggle")?.focus();
    }
    mobileNavWasOpen.current = mobileNavOpen;
  }, [mobileNavOpen, version]);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const { portfolio, setPortfolio, saveStatus, lastSavedAt, saveNow } = usePortfolioState(initialPortfolio);
  const [allocationPanelPercent, setAllocationPanelPercent] = useState(24);
  const [marketDetailSubject, setMarketDetailSubject] = useState<MarketDetailSubject | null>(null);
  const { exchangeRates, priceRefresh, fxRefresh, refreshVisibleHoldingPrices, refreshExchangeRates } =
    usePortfolioRefresh({ portfolio, setPortfolio });
  const activeAccount: PortfolioView =
    activeView === "accounts" || activeView === "instruments" || activeView === "data" ? "all" : activeView;
  const snapshot = useMemo(
    () =>
      buildAccountSnapshot(
        portfolio.holdings,
        portfolio.targets,
        portfolio.cashPositions,
        activeAccount === "all" ? undefined : activeAccount,
        exchangeRates,
      ),
    [activeAccount, exchangeRates, portfolio],
  );
  const summary = useMemo(() => summarizeAssets(snapshot.rows, snapshot.cashValue), [snapshot]);
  const riskSummary = useMemo(() => summarizeRisks(snapshot.rows, portfolio.instruments), [portfolio.instruments, snapshot.rows]);
  const selectedName = activeAccount === "all" ? "전체 포트폴리오" : portfolio.accounts.find((account) => account.id === activeAccount)?.name ?? activeAccount;
  const visibleAccounts = portfolio.accounts.filter(account => activeAccount === "all" || account.id === activeAccount);
  const allocationComparison = buildAllocationComparison(snapshot.rows, portfolio.cashPositions, portfolio.targets, visibleAccounts, exchangeRates, summary);
  const changeView = (view: AppView) => { setActiveView(view); setMobileNavOpen(false); };
  const changePortfolioTab = (tab: PortfolioTab) => {
    if (tab !== "targets") setLastDetailTab(tab);
    setPortfolioTab(tab);
    window.requestAnimationFrame(() => {
      document.getElementById("v2-navigation-start")?.scrollIntoView({ block: "start" });
      document.getElementById(`v2-tab-${tab}`)?.focus({ preventScroll: true });
    });
  };
  const showTargets = () => {
    if (activeView === "accounts" || activeView === "instruments" || activeView === "data") setActiveView("all");
    changePortfolioTab("targets");
    setMobileNavOpen(false);
  };
  const driftCount = snapshot.rows.filter((row) => row.direction !== "hold").length;
  const addManagedAccount = (draft: AccountDraft) => setPortfolio((current) => addAccount(current, draft));
  const updateManagedAccount = (accountId: AccountId, draft: AccountDraft) =>
    setPortfolio((current) => updateAccount(current, accountId, draft));
  const deleteManagedAccount = (accountId: AccountId) => {
    setPortfolio((current) => deleteAccount(current, accountId));
    setActiveView((current) => (current === accountId ? "all" : current));
  };
  const addManagedInstrument = (draft: InstrumentDraft) =>
    resolveInstrumentRisk(draft.symbol).then((risk) =>
      setPortfolio((current) => ({ ...current, instruments: addInstrument(current.instruments, draft, risk) })),
    );
  const updateManagedInstrument = (symbol: SymbolCode, draft: InstrumentDraft) =>
    resolveInstrumentRisk(draft.symbol).then((risk) =>
      setPortfolio((current) => updatePortfolioInstrument(current, symbol, draft, risk)),
    );
  const deleteManagedInstrument = (symbol: SymbolCode) =>
    setPortfolio((current) => ({ ...current, instruments: deleteInstrument(current.instruments, symbol) }));
  const addManagedTargetAllocation = (draft: TargetAllocationDraft, instrument: Instrument) =>
    setPortfolio((current) => ({ ...current, targets: addTargetAllocation(current.targets, draft, instrument) }));
  const updateManagedTargetAllocation = (
    key: TargetAllocationKey,
    draft: TargetAllocationDraft,
    instrument: Instrument,
  ) =>
    setPortfolio((current) => ({
      ...current,
      targets: updateTargetAllocation({ targets: current.targets, currentKey: key, draft, instrument }),
    }));
  const deleteManagedTargetAllocation = (key: TargetAllocationKey) =>
    setPortfolio((current) => ({ ...current, targets: deleteTargetAllocation(current.targets, key) }));
  const addManagedHolding = (holding: HoldingSelection) =>
    setPortfolio((current) => ({
      ...current,
      holdings: addHolding(current.holdings, holding),
    }));
  const updateManagedHolding = (holding: HoldingUpdate) =>
    setPortfolio((current) => ({
      ...current,
      holdings: updateHolding({
        holdings: current.holdings,
        currentKey: holding.key,
        draft: holding.draft,
        target: holding.target,
        instrument: holding.instrument,
      }),
    }));
  const deleteManagedHolding = (key: HoldingKey) =>
    setPortfolio((current) => ({ ...current, holdings: deleteHolding(current.holdings, key) }));
  const restorePortfolio = (state: PortfolioState) => {
    setPortfolio(state);
    setMarketDetailSubject(null);
  };
  const resetPortfolio = () => {
    setPortfolio(portfolioSeed);
    setMarketDetailSubject(null);
  };
  const openMarketDetail = (subject: MarketDetailSubject) => {
    setMarketDetailSubject(enrichMarketDetailSubject(subject, snapshot.rows));
  };
  const updateCashPosition = (update: CashPositionUpdate) => setPortfolio((current) => setCashPosition(current, update));
  const logoutAfterSave = async () => {
    const saved = await saveNow();
    if (!saved && !window.confirm("DB 저장에 실패했습니다. 저장되지 않은 변경 사항은 로그아웃하면 사라집니다. 필요하면 취소 후 데이터 관리에서 백업을 내보내세요. 그래도 로그아웃하시겠습니까?")) {
      return;
    }
    try {
      await onLogout();
    } catch (error) {
      if (!(error instanceof Error)) throw error;
      window.alert("서버에 로그아웃을 요청하지 못해 로그아웃하지 못했습니다. 연결 상태를 확인한 뒤 다시 시도해주세요.");
    }
  };

  return (
    <div className={isSidebarCollapsed ? "app-shell sidebar-collapsed" : "app-shell"}>
      <AppShellNav
        accounts={portfolio.accounts}
        activeView={activeView}
        isCollapsed={isSidebarCollapsed}
        onLogout={logoutAfterSave}
        onToggleCollapsed={() => setIsSidebarCollapsed((current) => !current)}
        onViewChange={changeView}
        isV2={version === "v2"}
        mobileOpen={mobileNavOpen}
        onOpenTargets={showTargets}
        saveStatus={saveStatus}
        userEmail={userEmail}
        onOpenSettings={() => {
          if (!document.querySelector('[aria-modal="true"], dialog[open]')) setIsUiSettingsOpen(true);
        }}
      />
      <main className="main-content">
        {version === "v2" ? <V2Utility title={activeView === "accounts" ? "계좌 관리" : activeView === "instruments" ? "종목 관리" : activeView === "data" ? "데이터 관리" : selectedName} status={saveStatus} lastSavedAt={lastSavedAt} menuOpen={mobileNavOpen} onToggleMenu={() => setMobileNavOpen(open => !open)} /> : null}
        <div className="app-content">
        <div className={uiMessage ? "ui-preference-status" : "sr-only"} role="status">{uiMessage}</div>
        {activeView === "accounts" ? (
          <section className="metadata-view" aria-label="계좌 메타 정보">
            <AppTopbar
              eyebrow="Portfolio metadata"
              title="계좌 관리"
              summary={`${portfolio.accounts.length}개 계좌`}
              onLogout={logoutAfterSave}
            />
            <AccountManager
              accounts={portfolio.accounts}
              activeAccount={activeAccount}
              onAddAccount={addManagedAccount}
              onUpdateAccount={updateManagedAccount}
              onDeleteAccount={deleteManagedAccount}
            />
          </section>
        ) : activeView === "instruments" ? (
          <section className="metadata-view" aria-label="종목 메타 정보">
            <AppTopbar
              eyebrow="Portfolio metadata"
              title="종목 관리"
              summary={`${portfolio.instruments.length}개 종목`}
              onLogout={logoutAfterSave}
            />
            <InstrumentManager
              instruments={portfolio.instruments}
              onAddInstrument={addManagedInstrument}
              onUpdateInstrument={updateManagedInstrument}
              onDeleteInstrument={deleteManagedInstrument}
            />
          </section>
        ) : activeView === "data" ? (
          <section className="metadata-view" aria-label="데이터 백업과 복구">
            <AppTopbar
              eyebrow="Portfolio data"
              title="데이터 관리"
              summary={`${portfolio.holdings.length}개 보유 항목`}
              onLogout={logoutAfterSave}
            />
            <DataManager portfolio={portfolio} onRestore={restorePortfolio} onReset={resetPortfolio} />
          </section>
        ) : (
          <>
            <div className="v1-dashboard-summary" hidden={version === "v2"}>
            <AppTopbar
              eyebrow="Google Sheets workflow migration"
              title={`${selectedName} 리밸런싱`}
              summary={`${driftCount}개 조정 필요`}
              lastSavedAt={lastSavedAt}
              onLogout={logoutAfterSave}
            />
            <section className="metric-grid" aria-label="포트폴리오 핵심 지표">
              <MetricTile label="매입 금액" value={formatKrw(snapshot.investedValue)} />
              <MetricTile label="평가 금액" value={formatKrw(snapshot.marketValue)} />
              <MetricTile label="수익률" value={formatPercent(snapshot.returnPercent)} tone={snapshot.returnPercent >= 0 ? "gain" : "loss"} />
              <MetricTile label="현금" value={formatKrw(snapshot.cashValue)} tone="warning" />
            </section>
            </div>
            <div hidden={version !== "v2"}>
              <V2PortfolioHeader accounts={portfolio.accounts} accountId={activeAccount} onAccountChange={changeView} onTargets={showTargets}
                value={snapshot.marketValue} invested={snapshot.investedValue} returns={snapshot.returnPercent} cash={snapshot.cashValue} fx={exchangeRates.USD} priceStatus={priceRefresh.message} />
            </div>
            <div id="v2-navigation-start" hidden={version !== "v2"} />
            <div className="v2-portfolio-navigation" hidden={version !== "v2"}>
              <V2PortfolioTabs active={portfolioTab} count={driftCount} onChange={changePortfolioTab} />
              {portfolioTab === "targets" ? <button className="command v2-return-button" type="button"
                aria-label="계좌 상세로 돌아가기"
                title={lastDetailTab === "holdings" ? "현재 계좌의 보유 상세로 돌아가기" : "현재 계좌의 리밸런싱 점검으로 돌아가기"}
                onClick={() => changePortfolioTab(lastDetailTab)}>← 계좌 상세로 돌아가기</button> : null}
            </div>
            <div id="v2-panel-review" role="tabpanel" aria-labelledby="v2-tab-review" hidden={version !== "v2" || portfolioTab !== "review"}>
              <V2Review rows={snapshot.rows} accounts={visibleAccounts} targets={portfolio.targets} allocation={allocationComparison}
                onOpenDetail={openMarketDetail} onTargets={showTargets} onHoldings={() => changePortfolioTab("holdings")} />
            </div>
            <div id="v2-panel-targets" className="portfolio-panel" role={version === "v2" ? "tabpanel" : undefined} aria-labelledby={version === "v2" ? "v2-tab-targets" : undefined} hidden={version === "v2" && portfolioTab !== "targets"}>
            <ResizableAnalysisGrid
              allocationPercent={allocationPanelPercent}
              onAllocationPercentChange={setAllocationPanelPercent}
              allocationPanel={<AllocationDonut summary={summary} riskSummary={riskSummary} />}
              strategyPanel={
                <StrategyTable
                  isV2={version === "v2"}
                  accounts={portfolio.accounts}
                  activeAccount={activeAccount}
                  instruments={portfolio.instruments}
                  targets={portfolio.targets}
                  onAddTargetAllocation={addManagedTargetAllocation}
                  onUpdateTargetAllocation={updateManagedTargetAllocation}
                  onDeleteTargetAllocation={deleteManagedTargetAllocation}
                  onOpenMarketDetail={openMarketDetail}
                />
              }
            />
            </div>
            <div id="v2-panel-holdings" className="portfolio-panel" role={version === "v2" ? "tabpanel" : undefined} aria-labelledby={version === "v2" ? "v2-tab-holdings" : undefined} hidden={version === "v2" && portfolioTab !== "holdings"}>
            <HoldingsTable
              accounts={portfolio.accounts}
              activeAccount={activeAccount}
              rows={snapshot.rows}
              cashPositions={portfolio.cashPositions}
              exchangeRates={exchangeRates}
              instruments={portfolio.instruments}
              targets={portfolio.targets}
              isRefreshingPrices={priceRefresh.isRunning}
              priceRefreshStatus={priceRefresh.message}
              isRefreshingFx={fxRefresh.isRunning}
              fxRefreshStatus={fxRefresh.message}
              onRefreshPrices={refreshVisibleHoldingPrices}
              onRefreshFx={refreshExchangeRates}
              onAddHolding={addManagedHolding}
              onUpdateHolding={updateManagedHolding}
              onDeleteHolding={deleteManagedHolding}
              onUpdateCashPosition={updateCashPosition}
              onOpenMarketDetail={openMarketDetail}
            />
            </div>
            {version === "v2" ? <footer className="v2-footer"><span>계좌별 목표와 보유 현황을 기준으로 계산합니다.</span><span>Rebalance Advisor</span></footer> : null}
          </>
        )}
        {marketDetailSubject !== null ? (
          <MarketDetailDialog subject={marketDetailSubject} onClose={() => setMarketDetailSubject(null)} />
        ) : null}
        </div>
      </main>
      {isUiSettingsOpen ? <UiSettingsDialog version={version} onApply={applyVersion} onClose={() => setIsUiSettingsOpen(false)} /> : null}
    </div>
  );
}

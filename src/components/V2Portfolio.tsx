import { Fragment, useState } from "react";
import { ArrowUpRight, Check, ChevronDown, Info, Menu, SlidersHorizontal } from "lucide-react";
import { formatKrw, formatNumber, formatPercent } from "../format";
import { buildHoldingOpinion } from "../holdingOpinion";
import type { Account, HoldingRow, MarketDetailSubject, TargetAsset } from "../types";
import type { SaveStatus } from "../usePortfolioState";
import type { buildAllocationComparison } from "../v2PortfolioView";

export type PortfolioTab = "review" | "holdings" | "targets";
const tabs = [{ id: "review", label: "리밸런싱 점검" }, { id: "holdings", label: "보유 상세" }, { id: "targets", label: "목표 설정" }] as const;

export function V2Utility({ title, status, lastSavedAt, menuOpen, onToggleMenu }: {
  readonly title: string; readonly status: SaveStatus; readonly lastSavedAt: Date | null;
  readonly menuOpen: boolean; readonly onToggleMenu: () => void;
}) {
  return <div className="v2-utility">
    <div className="v2-crumb"><button id="v2-menu-toggle" className="v2-menu" type="button" onClick={onToggleMenu} aria-label="탐색 메뉴" aria-expanded={menuOpen} aria-controls="app-navigation"><Menu size={20} /></button><span>워크스페이스</span><span aria-hidden="true">/</span><strong>{title}</strong></div>
    <span className={`v2-save ${status}`}><i aria-hidden="true" />{status === "saving" ? "저장 중" : status === "error" ? "저장 실패" : "저장 완료"}{lastSavedAt ? <time dateTime={lastSavedAt.toISOString()}>{lastSavedAt.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hourCycle: "h23" })}</time> : null}</span>
  </div>;
}

export function V2PortfolioHeader({ accounts, accountId, onAccountChange, onTargets, value, invested, returns, cash, fx, priceStatus }: {
  readonly accounts: readonly Account[]; readonly accountId: string; readonly onAccountChange: (id: string) => void;
  readonly onTargets: () => void; readonly value: number; readonly invested: number; readonly returns: number;
  readonly cash: number; readonly fx: number; readonly priceStatus: string;
}) {
  const count = accountId === "all" ? accounts.length : 1;
  const profit = value - invested;
  return <div className="v2-portfolio-header">
    <div className="v2-page-head"><div><h1>{accountId === "all" ? "포트폴리오 한눈에" : `${accounts.find(item => item.id === accountId)?.name ?? "계좌"} 포트폴리오`}</h1><p>오늘의 균형을 확인하고, 다음 조정을 준비하세요.</p></div>
      <div className="v2-head-actions"><select aria-label="포트폴리오 계좌 선택" value={accountId} onChange={event => onAccountChange(event.currentTarget.value)}><option value="all">전체 계좌</option>{accounts.map(account => <option key={account.id} value={account.id}>{account.name}</option>)}</select><button className="command command-primary" type="button" onClick={onTargets}><SlidersHorizontal size={16} />목표 비중 편집</button></div>
    </div>
    <div className="v2-data-line"><span>시세 <strong>{priceStatus}</strong></span><span>적용 환율 1 USD = {formatNumber(fx)}원</span><span>원화 환산 기준</span></div>
    <section className="v2-metrics" aria-label="포트폴리오 요약">
      <div><span>총 평가 금액</span><strong>{formatNumber(Math.round(value))}<small>원</small></strong><p>현금 포함 · {count}개 계좌</p></div>
      <div><span>평가 손익</span><strong className={profit >= 0 ? "v2-positive" : "loss"}>{profit > 0 ? "+" : ""}{formatNumber(Math.round(profit))}<small>원</small></strong><p>매입 금액 {formatKrw(invested)} · 현금 포함</p></div>
      <div><span>누적 수익률</span><strong className={returns >= 0 ? "v2-positive" : "loss"}>{returns > 0 ? "+" : ""}{formatNumber(returns)}<small>%</small></strong><p>현금 포함 매입 금액 기준</p></div>
      <div><span>보유 현금</span><strong>{formatNumber(Math.round(cash))}<small>원</small></strong><p>전체 자산의 {formatPercent(value === 0 ? 0 : cash / value * 100)}</p></div>
    </section>
  </div>;
}

export function V2PortfolioTabs({ active, count, onChange }: { readonly active: PortfolioTab; readonly count: number; readonly onChange: (tab: PortfolioTab) => void }) {
  return <div className="v2-tabs" role="tablist" aria-label="포트폴리오 보기">{tabs.map((tab, index) => <button key={tab.id} id={`v2-tab-${tab.id}`} type="button" role="tab" aria-selected={active === tab.id} aria-controls={`v2-panel-${tab.id}`} tabIndex={active === tab.id ? 0 : -1}
    onClick={() => onChange(tab.id)} onKeyDown={event => {
      const next = event.key === "ArrowRight" ? (index + 1) % tabs.length : event.key === "ArrowLeft" ? (index + tabs.length - 1) % tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length - 1 : null;
      if (next === null) return;
      event.preventDefault();
      const target = tabs[next];
      if (target) { onChange(target.id); document.getElementById(`v2-tab-${target.id}`)?.focus(); }
    }}>{tab.label}{tab.id === "review" ? <span>{count}</span> : null}</button>)}</div>;
}

export function V2Review({ rows, accounts, targets, allocation, onOpenDetail, onTargets, onHoldings }: {
  readonly rows: readonly HoldingRow[]; readonly accounts: readonly Account[]; readonly targets: readonly TargetAsset[];
  readonly allocation: ReturnType<typeof buildAllocationComparison>;
  readonly onOpenDetail: (subject: MarketDetailSubject) => void; readonly onTargets: () => void; readonly onHoldings: () => void;
}) {
  const [onlyDrift, setOnlyDrift] = useState(false);
  const [sort, setSort] = useState("drift");
  const [expanded, setExpanded] = useState<string | null>(null);
  const driftCount = rows.filter(row => row.direction !== "hold").length;
  const shown = rows.filter(row => !onlyDrift || row.direction !== "hold").sort((a, b) => sort === "value" ? b.marketValue - a.marketValue : Math.abs(b.currentPercent - b.targetPercent) - Math.abs(a.currentPercent - a.targetPercent));
  const complete = accounts.filter(account => Math.abs(targets.filter(target => target.accountId === account.id).reduce((sum, target) => sum + target.targetPercent, 0) - 100) < 0.01).length;
  return <div className="v2-review-workspace">
    <section className="v2-review-panel" aria-labelledby="v2-review-heading">
      <div className="v2-panel-heading"><h2 id="v2-review-heading">리밸런싱 점검 <span className="v2-count">{driftCount}개 조정 필요</span></h2><p>목표에서 벗어난 자산부터 확인하세요.</p></div>
      <div className="v2-toolbar"><div className="v2-segmented" aria-label="종목 필터"><button type="button" aria-pressed={!onlyDrift} onClick={() => setOnlyDrift(false)}>전체 {rows.length}</button><button type="button" aria-pressed={onlyDrift} onClick={() => setOnlyDrift(true)}>조정 필요 {driftCount}</button></div><select value={sort} onChange={event => setSort(event.currentTarget.value)} aria-label="점검 종목 정렬"><option value="drift">비중 차이 큰 순</option><option value="value">평가 금액 큰 순</option></select></div>
      {shown.length ? <table className="v2-review-table"><caption>종목별 리밸런싱 점검</caption><thead><tr><th scope="col">종목 / 계좌</th><th scope="col">현재</th><th scope="col">목표</th><th scope="col">차이</th><th scope="col">조정 방향</th></tr></thead><tbody>{shown.map(row => {
        const key = `${row.accountId}:${row.symbol}`;
        const accountName = accounts.find(item => item.id === row.accountId)?.name ?? row.accountId;
        const difference = row.currentPercent - row.targetPercent;
        const opinion = buildHoldingOpinion(row);
        return <Fragment key={key}><tr><td><button className="v2-review-asset" type="button" aria-expanded={expanded === key} onClick={() => setExpanded(expanded === key ? null : key)}><span className="v2-asset-badge" aria-hidden="true">{row.currency === "USD" ? "US" : "KR"}</span><span><strong>{row.productName}</strong><small>{row.symbol} · {accountName}</small></span><ChevronDown size={14} aria-hidden="true" /></button></td>
          <td data-label="현재 비중"><span>{formatPercent(row.currentPercent)}</span><span className="v2-mini-track"><i style={{ width: `${Math.max(0, Math.min(100, row.currentPercent))}%` }} /></span></td>
          <td data-label="목표 비중">{formatPercent(row.targetPercent)}</td><td data-label="차이" className={difference > 0 ? "loss" : difference < 0 ? "gain" : ""}>{difference > 0 ? "+" : ""}{formatNumber(difference)}%p</td>
          <td data-label="조정 방향"><span className={`v2-direction ${row.direction}`}>{row.direction === "buy" ? "매수 검토" : row.direction === "sell" ? "매도 검토" : "유지"}</span><small className="v2-quantity">{row.direction === "hold" ? "조정 수량 없음" : `${formatNumber(Math.abs(row.tradeQuantity))}주`}</small></td></tr>
          {expanded === key ? <tr className="v2-review-detail"><td colSpan={5}><div className="v2-detail-metrics"><div><span>보유 수량</span><strong>{formatNumber(row.quantity)}주</strong></div><div><span>현재가 ({row.currency})</span><strong>{formatNumber(row.currentPrice)}</strong></div><div><span>평가 금액</span><strong>{formatKrw(row.marketValue)}</strong></div><div><span>평균 매입가 ({row.currency})</span><strong>{formatNumber(row.averagePrice)}</strong></div></div>
            <div className={`holding-opinion holding-opinion-${opinion.tone}`}><strong>{opinion.action}</strong><span>{opinion.reason}</span><small>{opinion.details.join(" · ")}</small></div>
            <div className="v2-detail-actions"><button type="button" className="command" onClick={() => onOpenDetail({ ...row, accountName })}>차트·뉴스 상세 <ArrowUpRight size={15} /></button><button type="button" className="command" onClick={onTargets}>목표 비중 편집</button><button type="button" className="command" onClick={onHoldings}>보유 상세·편집</button></div></td></tr> : null}
        </Fragment>;
      })}</tbody></table> : <div className="v2-empty"><strong>{rows.length ? "조정이 필요한 종목이 없습니다." : "등록된 보유 종목이 없습니다."}</strong><p>{rows.length ? "목표 수량과 보유 수량을 기준으로 확인했습니다." : "계좌를 선택한 뒤 보유 상세에서 종목을 추가하세요."}</p><button type="button" className="command" onClick={onHoldings}>보유 상세 보기</button></div>}
      <div className="v2-panel-foot"><Info size={14} /><span>비중은 각 계좌 기준입니다. 종목을 누르면 보유 정보와 분석 소견을 볼 수 있습니다.</span></div>
    </section>
    <aside className="v2-review-aside" aria-label="포트폴리오 요약 분석"><section className="v2-allocation"><h2>자산 배분</h2><div className="v2-bar-legend"><span><i />현재 비중</span><span><i />목표 비중</span></div>
      {allocation.map(item => <div className="v2-allocation-row" key={item.category}><div><strong>{item.category}</strong><span>{formatPercent(item.current)} / {item.target === null ? "미설정" : formatPercent(item.target)}</span></div><div className="v2-bar" aria-label={`${item.category} 현재 ${formatPercent(item.current)}`}><i style={{ width: `${Math.max(0, Math.min(100, item.current))}%` }} /></div><div className="v2-bar target" aria-label={`${item.category} 목표 ${item.target === null ? "미설정" : formatPercent(item.target)}`}><i style={{ width: `${Math.max(0, Math.min(100, item.target ?? 0))}%` }} /></div></div>)}
      <p className="v2-aside-foot">계좌 평가 금액으로 가중한 비중입니다. 설정하지 않은 현금 목표는 자동으로 만들지 않습니다.</p></section>
      <section className="v2-checks"><h2>포트폴리오 체크</h2><div><Check size={16} /><p><strong>목표 합계 100% · {complete}/{accounts.length}개 계좌</strong><small>계좌별 목표 설정을 확인하세요.</small></p></div><div><Check size={16} /><p><strong>{driftCount}개 종목 조정 검토</strong><small>목표 수량과 보유 수량의 차이 기준</small></p></div><div><Info size={16} /><p><strong>주문은 실행되지 않습니다</strong><small>매매 가이드와 분석 소견을 함께 확인하세요.</small></p></div></section>
    </aside>
  </div>;
}

# Rebalance Advisor

Google Sheets로 관리하던 포트폴리오 리밸런싱 전략을 로컬 웹 애플리케이션으로 관리하는 프로젝트입니다.

## Requirements

- Node.js 22 이상
- pnpm 10 이상

의존성 설치:

```bash
pnpm install
```

## Development

개발 서버 실행:

```bash
pnpm dev
```

기본 주소:

```text
http://localhost:5173/
http://<이 컴퓨터의 IP>:5173/
```

개발 서버는 터미널에서 `Ctrl+C`로 종료합니다.

## Build

프로덕션 빌드 생성:

```bash
pnpm build
```

빌드 산출물은 `dist/`에 생성됩니다.

## Start / Stop / Restart

운영 확인용 서버는 `vite preview`로 빌드된 `dist/`를 실행합니다. 시작 시 자동으로 `pnpm build`를 먼저 수행합니다.

시작:

```bash
pnpm app:start
```

중지:

```bash
pnpm app:stop
```

재시작:

```bash
pnpm app:restart
```

상태 확인:

```bash
pnpm app:status
```

기본 주소:

```text
http://localhost:4173/
http://<이 컴퓨터의 IP>:4173/
```

로그와 PID 파일은 `.run/` 아래에 저장됩니다.

- `.run/rebalance-advisor.log`
- `.run/rebalance-advisor.pid`

포트를 바꿔 실행하려면 `PORT` 환경변수를 사용합니다.

```bash
PORT=4180 pnpm app:start
PORT=4180 pnpm app:status
PORT=4180 pnpm app:stop
```

또는 실행 옵션으로 직접 지정할 수 있습니다.

```bash
pnpm app:start -- --port 4180
pnpm app:restart -- --port 4180
pnpm app:stop -- --port 4180
./scripts/rebalance-advisor.sh start --port 4180
./scripts/rebalance-advisor.sh stop --port 4180
```

앱이 실행 중이면 `pnpm app:status`가 시작 당시의 포트를 보여줍니다. `stop --port`는 PID 파일이 없어도 해당 포트에서 실행 중인 서버를 종료할 수 있습니다.

호스트를 바꾸려면 `HOST` 환경변수를 사용합니다.

```bash
HOST=0.0.0.0 PORT=4173 pnpm app:start
```

호스트도 실행 옵션으로 지정할 수 있습니다.

```bash
pnpm app:start -- --host 0.0.0.0 --port 4173
```

## Script

package script 대신 직접 실행할 수도 있습니다.

```bash
./scripts/rebalance-advisor.sh start
./scripts/rebalance-advisor.sh start --port 4180
./scripts/rebalance-advisor.sh stop
./scripts/rebalance-advisor.sh stop --port 4180
./scripts/rebalance-advisor.sh restart
./scripts/rebalance-advisor.sh status
./scripts/rebalance-advisor.sh build
```

## Data Persistence

이메일로 가입하거나 로그인하면 포트폴리오 데이터가 서버의 SQLite DB에 사용자별로 분리 저장됩니다.

기본 DB 파일:

```text
.data/rebalance-advisor.sqlite
```

다른 위치를 사용하려면 서버 시작 전에 `REBALANCE_DB_PATH`를 지정합니다.

```bash
REBALANCE_DB_PATH=/absolute/path/rebalance.sqlite pnpm app:start
```

기존 브라우저 `localStorage` 포트폴리오는 해당 브라우저에서 처음 로그인한 사용자에게 한 번 이전된 뒤 제거됩니다. 환율 등 다시 조회할 수 있는 캐시는 브라우저에 남을 수 있습니다.

중요한 변경 후에는 앱의 데이터 관리 화면에서 JSON 백업도 내보내 두는 것을 권장합니다.

백업 파일명은 분 단위까지 포함합니다.

```text
rebalance-advisor-backup-YYYY-MM-DD-HH-MM.json
```

## Password Reset Email

비밀번호 찾기 이메일은 Resend로 발송합니다. `.env.example`을 참고해 프로젝트 루트의 `.env`에 다음 값을 설정합니다.

```dotenv
RESEND_API_KEY=re_xxxxxxxxx
RESEND_FROM_EMAIL="Rebalance Advisor <no-reply@example.com>"
```

`RESEND_FROM_EMAIL`에는 Resend에서 인증한 도메인의 발신 주소를 사용해야 합니다. 설정 변경 후 서버를 재시작합니다.

```bash
pnpm app:restart
```

인증 코드는 6자리이며 5분 후 만료됩니다. 5회 실패하면 폐기되고, 비밀번호 변경에 성공하면 기존 로그인 세션이 모두 종료됩니다.

저장 위치 선택을 지원하는 브라우저에서는 백업 내보내기 시 저장 창에서 경로를 고를 수 있습니다. 지원하지 않는 브라우저에서는 기존처럼 브라우저 기본 다운로드 위치에 저장됩니다.

`0.0.0.0`으로 실행한 HTTP 서버의 로그인 정보는 암호화되지 않은 네트워크를 통과합니다. 신뢰할 수 있는 로컬 네트워크에서만 사용하고, 외부 공개 시에는 HTTPS 리버스 프록시를 앞에 두세요.

## 화면 버전 선택

사이드바의 **사용자 설정 → 화면 버전**에서 `v1 · 기존 UI` 또는
`v2 · 개선 UI`를 선택하고 **적용**을 누릅니다. 초기값은 v1입니다.
취소·닫기·Escape는 선택을 적용하지 않습니다.

- v1은 기존 화면을 유지합니다. v2는 `ui_improve/index.html`에 가까운 요약 지표,
  탭 탐색, 점검 표와 오른쪽 자산 배분 패널로 구성됩니다.
- v2의 **리밸런싱 점검**에서 필터·정렬·행 펼치기와 차트·뉴스 진입을 제공합니다.
  **보유 상세**는 기존 16열 표·현금 입력·시세/환율 갱신·편집을, **목표 설정**은
  목표 편집·자산 배분 도넛·위험도 분포·패널 폭 조절을 제공합니다.
  모바일에서는 상단 탐색 메뉴로 계좌·관리·사용자 설정에 접근합니다.
- 두 버전은 같은 컴포넌트, 데이터, 계산, 분석 및 API를 사용합니다. 보유 표 16열,
  정렬·열 고정, 목표/보유 편집, 상세 차트·뉴스, 시세·환율 갱신, 백업·복구를 유지합니다.
- 전환 시 새로고침하지 않으며 선택 계좌·정렬·패널 폭을 유지합니다.
  편집 창이 열려 있으면 먼저 편집을 마치거나 닫은 뒤 설정을 엽니다.
- 선택값은 현재 브라우저의 `rebalance-advisor.uiVersion`에 저장합니다.
  같은 브라우저의 로그인 계정끼리 공유하며 다른 기기나 탭으로 실시간 동기화하지 않습니다.
- 저장소를 사용할 수 없으면 현재 실행에서만 적용하고 안내합니다. 포트폴리오 DB나
  백업 형식에는 화면 버전을 저장하지 않습니다.

구현: `src/useUiPreference.ts`, `src/components/UiSettingsDialog.tsx`,
`src/ui-settings.css`, `src/styles-v2.css`, `src/components/V2Portfolio.tsx`. v2 스타일은 버전 속성 아래에만 적용됩니다.
향후 한 버전으로 통합할 때는 기본값 및 저장값 이전과 전용 CSS 제거를 별도 변경으로 진행합니다.

회귀 확인:

```bash
pnpm test
pnpm build
# 별도 터미널에서 pnpm dev --port 5174 실행 후 (Chrome 설치 필요)
node scripts/ui-versions-qa.mjs
node scripts/v2-reference-qa.mjs
# 실행 중인 운영 미리보기 확인
QA_URL=http://localhost:4173 node scripts/v2-reference-qa.mjs
```

브라우저 검증은 API를 가로채 고정 샘플 데이터로 실행하므로 실제 계좌 데이터는 변경하지 않습니다.
스크린샷과 검사 결과는 `.qa/ui-versions/`에 저장합니다.

참고안과의 비교 화면과 검증 결과는 `.qa/v2-reference/`에 있습니다.
참고안의 예시 수익률·±2%p 기준·현금 목표 자동 계산은 사용하지 않으며, 기존 계산 결과를 유지합니다.

목표 설정에서는 **계좌 상세로 돌아가기**로 진입 전에 보던 리밸런싱 점검 또는
보유 상세로 복귀합니다. 목표 설정 중 선택한 계좌는 유지합니다. 세 개의 탭과
복귀 버튼은 스크롤 중에도 화면 위에 고정됩니다. UI 버전을 바꿀 필요가 없습니다.
복귀 흐름 검증: `QA_URL=http://localhost:4173 node scripts/v2-navigation-qa.mjs`.

v2의 목표 설정은 계좌별 설정 합계·미배정 비중과 종목별 목록으로 표시됩니다.
종목별 편집에서 목표비율을 수정할 수 있으며, v1 표와 동일한 데이터를 사용합니다.
미배정 비중은 현금 목표로 자동 지정되지 않습니다.
검증: `node scripts/v2-targets-qa.mjs` (기본 localhost:4173, API 모킹).

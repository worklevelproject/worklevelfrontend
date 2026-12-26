# WORKLEVEL 프론트엔드

SvelteKit 2 + Svelte 5(runes) SPA. JavaScript(JSDoc 타입)이고 SSR은 꺼져 있다. 백엔드는 별도 저장소의
Spring Boot REST API다. 테스트·린트 스크립트는 없고, `npm run build`가 통과하는지로 확인한다.

- `npm run dev` / `npm run build` / `npm run preview`
- 화면별 연동 API: `docs/API_MAPPING.md`, 남은 과제: `docs/KNOWN_GAPS.md`, 백엔드 요청: `docs/BACKEND_REQUESTS.md`

## 구조

Flutter 앱의 feature-first 구조를 웹에 맞게 줄인 것이다.

```
src/
  routes/                     경로 → 화면 연결만 한다 (Flutter의 core/router)
  lib/
    core/                     도메인을 모르는 공통 인프라
      network/                client(fetch·토큰 재발급·ApiError), token, acting, s3file
      firebase/               FCM 웹 푸시
      state/                  전역 UI 상태(toast, confirm, drawer, loading), asyncState
      util/                   date, format, labels, url, pagedList
      mock/                   백엔드에 아직 없는 도메인의 목업(매출·인재 등)
    feat/
      global/                 도메인을 모르는 공용 UI (Icon, Toast, DrawerShell, ProtectedThumb ...)
      shell/                  로그인 후의 틀 (ProtectedLayout, Sidebar, Topbar, ViewSwitcher)
      <기능>/
        data/                 xxxApi.js - 엔드포인트 하나당 함수 하나
        presentation/
          state/              화면 상태 (Cubit 역할)
          screen/             라우트 하나에 대응하는 화면
          widget/             화면 안의 조각
          drawer/             openDrawer()로 띄우는 드로어
        util/                 그 기능에서만 쓰는 함수
```

필요한 폴더만 만든다. 기능: attendance, auth, contract, employee, handover, member, notice, notification,
passport, payroll, recipe, resignation, sales, setting, store, talent, task, today, work.

## 요청 흐름

```
routes/+page.svelte → Screen → state(createXxx) → data(xxxApi) → core/network/client → 백엔드
```

| Flutter | 여기 |
| --- | --- |
| Cubit (화면마다 생성) | `presentation/state/*.svelte.js`의 `createXxx()` |
| 앱 전체에 사는 Cubit | `session`, `notifications` 같은 모듈 스코프 store |
| retrofit Api | `data/xxxApi.js` |
| Dio + AuthInterceptor | `core/network/client.js` (401이면 재발급 후 1회 재시도, 동시 요청은 재발급 공유) |
| BlocListener의 토스트 | state 안에서 `showToast()` |

Usecase / Repository / DTO→Entity 레이어는 일부러 두지 않았다. 지금은 한 줄짜리 전달만 늘어난다.

## 규칙

- **의존 방향**: `core`는 `feat`을 import하지 않는다. `feat/global`은 `core`만 쓴다. 기능끼리는 서로의
  data·widget·drawer·session을 써도 된다(오늘 화면처럼 여러 기능을 모으는 화면이 있다).
- **`+page.svelte`는 Screen을 렌더링만 한다**(필요하면 라우트 파라미터를 props로 넘긴다)**.** 로직과 마크업은 Screen에 둔다. 점주는 `Owner*Screen`,
  직원은 `Staff*Screen`.
- **화면은 API를 직접 부르지 않고 state를 거친다.** `createAsyncState`가 loading/error를, `createPagedList`가
  "더보기" 목록을 맡는다. 점주·직원이 같은 데이터를 보면 state를 함께 쓴다(`task`, `recipe`).
  - 적용된 화면: 할 일(점주·직원), 레시피 목록(점주·직원), 점주 급여, 점주 출퇴근.
  - **나머지 화면과 드로어는 아직 API를 직접 부른다.** 새 화면은 이 규칙으로 만들고, 기존 화면은 크게
    고칠 때 옮긴다. 본보기: `feat/attendance/presentation/state/storeAttendance.svelte.js`
- **state는 화면마다 새로 만든다.** 모듈 스코프에 사용자·매장별 데이터를 두면 로그아웃이나 매장 전환 뒤에도 남는다.
- **runes를 쓰는 파일은 `.svelte.js`** 여야 한다. state를 구조 분해하면 `$state`/`$derived` getter의 반응성이
  끊기므로 `payroll.rows`처럼 객체로 읽는다. `.svelte.js`에서는 `$session` 대신 `get(session)`을 쓴다.
- **`$effect`는 순수 반응성 함수로만 쓴다.** effect가 참조하는 state는 그 effect 안에서 수정하지 않는다. effect가
  부르는 함수가 읽고 고치는 것도 똑같이 본다.
  - 다른 state에서 계산되는 값은 effect로 대입하지 말고 `$derived`로 만든다.
  - 버튼·탭·주 이동처럼 사용자가 일으킨 변화는 이벤트 핸들러에서, 첫 조회는 `onMount`에서 처리한다.
  - 라우트 파라미터가 바뀔 때 화면을 초기화해야 하면 effect로 되돌리지 말고 route에서 `{#key}`로 새로 만든다
    (`routes/owner/(store)/recipes/[id]`).
  - effect에서 state를 바꾸는 함수를 불러야 하면 반응할 값만 읽고 호출은 `untrack()`으로 감싼다. 본보기: `ProtectedLayout.svelte`
- **`{#each}`에는 항상 key를 쓴다.** 서버 데이터는 고유 id(`n.id`, `a.workAssignmentId`)를 쓰고, 이름처럼 겹칠 수 있는 값은
  쓰지 않는다. 추가·삭제되는 입력 행은 `core/util/rowKey.js`의 `nextRowKey()`로 key를 붙이고 저장할 때 뺀다. 순번(`i`)은
  바뀌지 않는 읽기 전용 목록에만 쓴다. `createPagedList`는 id가 아닌 key를 쓰면 두 번째 인자로 넘긴다.
- **import**: 다른 폴더는 `$lib/...`, 같은 기능 안에서는 상대 경로도 된다. 확장자까지 적는다.
- **토큰**: accessToken은 `core/network/token.js`의 메모리에만 둔다(localStorage·sessionStorage 금지). 재발급은
  `client.js`의 `refreshAccessToken()`으로만 한다. 백엔드 호출에 `fetch`를 직접 쓰지 않는다.
- **환경 변수**를 추가하면 `vite.config.js`의 `envPrefix`에도 넣는다.
- **CSP**: `csp.config.js`에 있고 `CSP_ENABLED=true`로 빌드할 때만 켜진다. 새 외부 주소(API, 이미지, 스크립트)를 쓰면
  여기에도 추가한다. `{@html}`과 인라인 `<script>`는 쓰지 않는다.
- `core/firebase/config.js`와 `static/firebase-messaging-sw.js`의 Firebase 값은 같아야 한다.
- 메뉴와 URL: 점주 화면은 `(work)`, `(people)`, `(store)` 라우트 그룹으로 탭을 묶는다. 그룹 이름은 URL에 안 나온다.
- API 연동이 바뀌면 `docs/API_MAPPING.md`도 고친다.

## 새 화면 추가

1. `feat/<기능>/data/xxxApi.js`에 API 함수를 추가한다.
2. `presentation/state/xxx.svelte.js`에 `createXxx()`를 만든다.
3. `presentation/screen/XxxScreen.svelte`에서 state를 만들고 `onMount(load)`로 불러온다.
4. `routes/.../+page.svelte`에서 Screen을 렌더링한다. 제목은 `feat/shell/util/titles.js`, 메뉴는 `Sidebar.svelte`를 확인한다.

# 세션 로그 형식

한 판(속도 측정 ~ 결과)의 기록 형식입니다. 만드는 코드는 `js/session-log.js`, 기록하는 곳은 `js/main.js`(판 흐름·입력 장치)와 `js/games/*.js`(문제·답)입니다.
형식을 바꾸면 이 문서와 `SessionLog.VERSION` 을 함께 고칩니다. 지금 버전은 **5** 입니다 (2: `meta.edition` · `device` · `session` 을 더함, 3: `meta.landmark` 를 더함, 4: `meta.track` 과 두뇌 게임만 하는 판을 더함, 5: 생각한 시간 — `answer.first`, `input_open`, `stats.think` 를 더하고 지시 따르기의 `ms` 가 조작판이 풀린 뒤부터로 바뀜, 6: 상자 속 과일(`box`)의 `question` 에서 묻는 내용 칸 `q` 를 `ask` 로 바꿈. 5 까지는 그 칸이 문제 번호 `q` 를 덮어써서 상자 속 과일의 `question` 에 번호가 없다 — 문제 번호는 1씩 늘어나므로 앞 `question` 의 번호 + 1 로 메운다).

운영 버전은 저장한 세션을 서버로 자동 업로드할 수도 있습니다 — 서버 요구 사항은 [SERVER.md](SERVER.md).

## 파일 얻기

| 모드 | 방법 | 파일 |
|---|---|---|
| 테스트 화면 | 결과 화면의 **세션 로그 저장** | `exergame-session-<YYYYMMDD-HHMMSS>.json` — 세션 하나, JSON 객체 하나 |
| 운영 버전 (`app/`) | 판이 끝날 때마다 태블릿(IndexedDB `exergame-sessions`)에 자동 저장 → 운영 메뉴 **세션 로그 → 전체 내보내기** | `exergame-sessions-<YYYY-MM-DD>.jsonl` — 한 줄에 세션 하나 (JSON Lines) |

운영 버전은 결과 없이 끝난 판(중단, 측정 중 자리 비움)도 저장합니다. 예전 프로토타입 시연 모드(`index.html?demo`, 지금은 없음)도 같은 방식이었고, 그 기록은 `edition: prototype`, `mode: demo` 입니다. 결과 화면 없이 끝난 테스트 화면의 판은 내려받을 수 없습니다.
크기는 페달로 5분 한 판에 약 0.6 MB 이고 대부분 `capd` 입니다.

## 시각

모든 기록에 두 가지 시각이 붙습니다.

- **`t`** — 기록 시작(속도 측정 화면이 열린 순간)부터의 실제 시간, ms (소수 첫째 자리). 입력 장치 기록(`keys` · `capd` · `workout`)과 맞춰 볼 때 씁니다.
- **`clock`** — 게임 시계, ms. 일시정지(페달 끊김, 운영 메뉴, 테스트 화면의 Esc) 동안 멈춥니다. 라운드 시작 시 0 입니다.

문제의 걸린 시간 `ms` 는 게임 시계 기준이라 일시정지한 시간이 빠집니다. 일시정지 동안은 `samples` 도 쌓이지 않습니다.

## 최상위 구조

```json
{ "meta": {...}, "events": [...], "keys": [...], "capd": [...], "workout": [...], "samples": [...] }
```

`keys` · `capd` · `workout` · `samples` 는 용량을 줄이려고 객체가 아니라 배열의 배열입니다. 열 순서는 `meta.formats` 에도 적혀 있습니다.

## `meta`

| 필드 | 내용 |
|---|---|
| `version` | 형식 버전 (지금 5) |
| `id` | 기록 시작 시각 (epoch ms, 문자열). IndexedDB 의 키. 태블릿 안에서만 겹치지 않는다 |
| `device` | 태블릿(브라우저)마다 처음 한 번 만드는 고유 번호 (UUID, localStorage `exergame.device`). 서버에서는 `device` + `id` 가 세션 하나 |
| `edition` | `prototype` (index.html) \| `app` (운영 버전 app/) |
| `user`, `guest`, `userNew` | 운영 버전만. 회원 번호(8자리 문자열, `app/members.js`) 또는 아이디(`<접두어>_<아이디>`, `js/member-id.js`. 손님이 결과 화면에서 아이디로 저장하면 그 판의 `user` 를 아이디로 고쳐 다시 올린다), 손님으로 시작했는지, 이 판 결과 화면에서 새로 만든 번호인지(손님은 결과 화면에서 번호를 받는다). 결과 없이 끝난 손님 판은 `user` 가 null |
| `session` | 운영 버전만. 참가자가 세션 설정 화면에서 고른 `{ min, difficulty, track }` (`difficulty`: `relax` · `normal` · `challenge`, `track`: 아래 `track` 과 같음). 이것으로 정해진 값은 `config` 에 들어 있다 (`Config.session`) |
| `landmark` | 운영 버전의 회원 라운드만 (결과 화면까지 간 판). 풍경 길가에 세운 기념물의 생김새 `{ v, kind, size, seed, wall, roof }` — `kind`: `cottage` · `shop` · `tower` (예전 안은 `pinwheel` · `balloon` · `cairn`), `size`: 0~2 (층수 1~3), `seed`: 작은 차이(창가 꽃 색 등)를 정하는 수, `wall` · `roof`: 색 `#rrggbb`. 회원 기록에도 `look` 으로 들어가 다음 라운드부터 이 모양 그대로 선다 (`js/band.js` 의 `Band.lookOf`) |
| `track` | 운동 방식. `dual` (페달 + 두뇌 게임) \| `brain` (두뇌 게임만, 페달 없이). 테스트 화면은 설정의 **진행 → 페달 없이**, 운영 버전은 세션 설정의 **운동 방식**. `brain` 은 속도 측정이 없고(`calib_skip`), 운동 점수가 없어 `summary.exScore` 가 0, `baseline` 이 null 이며, 속도 전환 구간도 없다. `samples` 의 `rpm` 은 0, `target` 은 null (페달 원시 입력 `capd` · `workout` · `keys` 는 그대로 남는다). 이 필드가 없는 예전 기록은 모두 `dual` |
| `mode` | `test` (테스트 화면) \| `demo` (스테이션 흐름: 운영 버전, 그리고 예전 프로토타입 시연 모드(`index.html?demo`, 지금은 없음)) |
| `participant` | 운영 버전(스테이션 흐름)의 참가 번호(`"017"`, 태블릿마다 이어 센다). 결과 화면이 열릴 때 붙으므로 중단된 판은 없다. 테스트 화면은 없음. 2026-11-24 전 로그에는 스테이션 번호 `station` 이 있고 참가 번호가 그 번호를 앞에 붙인 꼴(`"3-017"`)이다 |
| `startedAt`, `endedAt` | ISO 시각 |
| `durationMs` | 기록 길이 (실제 시간) |
| `ended` | 끝난 방식. `complete`(시간이 다 됨) · `operator`(운영 메뉴에서 끝냄) · `idle`(자리 비움으로 끝남) · `user`(참가자가 그만하기로 도중에 마침, 결과 화면 없이 대기 화면으로) · `abandoned`(결과 없이 버림: 중단, 측정 중 자리 비움, 테스트 화면에서 메뉴로) |
| `theme` | 화면 스타일 id |
| `music` | 음악 스타일 id (`js/audio.js` 의 `STYLES`: `acoustic` · `trot` · `disco` · `calm` · `beat`). 이 필드가 없는 예전 기록은 `beat` |
| `input` | 판을 시작할 때의 입력 장치. `pedal` \| `keyboard` |
| `firmware` | 페달 펌웨어 (`VER`), 모르면 null |
| `rpmSource` | 속도 측정 방식 (`zc` · `comb` · `teo` · `pedal`) |
| `userAgent`, `screen` | 브라우저, 화면 크기 `[w, h]` |
| `config` | 그 판의 설정 전체 (`js/config.js`). `tolerance`(허용 구역 비율), `durationSec`, `questionTime` 등 |
| `formats` | 아래 배열들의 열 이름 |
| `summary` | 끝날 때의 요약 (아래) |

`summary`:

| 필드 | 내용 |
|---|---|
| `score`, `exScore`, `cogScore` | 최종 점수 = 운동 점수 + 인지 게임 점수 |
| `baseline` | 측정한 기준 RPM (실패하면 `config.fallbackRpm`) |
| `bestStreak` | 최고 연속 정답 |
| `elapsedSec` | 플레이한 시간 (게임 시계) |
| `stats` | 게임별 `{ plays, cleared, correct, total, points, level, runs, ms }`. `level` 은 도달한 최고 난이도, `runs` 는 판마다 `[레벨, 맞힌 수, 문제 수]`, `ms` 는 게임마다 소개 화면이 끝난 뒤부터 게임이 끝날 때까지의 시간 합 (정답 피드백·문제 사이 연출 포함). `think` 는 생각한 시간 `{ n, ms, first, out, outMs }` (게임 시계 ms): 제때 답한 문제 `n` 개의 `answer.ms` 합(`ms`)과 `answer.first` 합(`first`), 시간 초과한 문제 수(`out`)와 그 `ms` 합(`outMs`). 평균은 `ms / n` 처럼 나눠서 구한다. 버전 5부터 |
| `exercise` | `{ kcal, distM, revs, avgRpm, activeSec }` RPM 으로 어림한 운동량 (`js/exercise.js`). `kcal` 은 MET 표·체중 65 kg 기준, `distM` 은 한 바퀴 6 m |
| `abilities` | 스테이션 결과(`mode: demo`)만. 능력 축별 별 수 1~5 (0.5 단위), 데이터가 없는 축은 null (`js/abilities.js`) |
| `abilitiesRaw` | 스테이션 결과(`mode: demo`)만. 별로 바꾸기 전 '해낸 레벨' (판마다 `레벨 − 1 + 정확도`, 게임 가중치 × 레벨로 가중 평균), 데이터가 없는 축은 null |

## `events`

모든 이벤트는 `{ "t", "clock", "type", ... }` 이고 시간순입니다.

### 판 흐름

| `type` | 추가 필드 | 언제 |
|---|---|---|
| `calib_start` | | 속도 측정 화면이 열림 (기록 시작) |
| `calib_skip` | `track: 'brain'` | 두뇌 게임만 하는 판: 속도 측정 없이 바로 카운트다운 (기록 시작, `calib_start` 대신) |
| `start` | `via`: 운영 버전은 `session` (예전 시연 모드는 `tap` \| `pedal`) | `mode: demo` 만. 대기 화면에서 무엇으로 시작했나 (`calib_start` 바로 뒤) |
| `calib_pedaling` | | 측정 중 처음 밟음 (측정 시간이 여기서부터 흐른다) |
| `calib_end` | `baseline`, `measured`, `samples`, `fallback` | 측정 끝. `measured` 가 `config.minRpm` 보다 낮으면 `fallback: true` 이고 `baseline` 은 대체값. 이어서 3초 카운트다운 |
| `play_start` | | 카운트다운 끝 (GO) |
| `game_start` | `game`, `level`, `mult`, `diff` | 인지 게임 하나 시작 (소개 화면이 뜬 순간). `diff` 는 그때의 난이도 계기판 값 (`config.difficulty: 'adaptive'` 일 때 `level` = 그 정수 부분) |
| `difficulty` | `right`, `total`, `diff`, `k` | 게임 하나가 끝나 난이도 계기판이 움직임 (`adaptive` 일 때만). `right` / `total` = 그 게임에서 맞힌 답 / 모든 답, `k` = 켜 둔 게임 수에 따른 배율. 2026-11-30 전에는 답마다 `ok` 와 함께 남겼다 |
| `game_end` | `game`, `cleared`, `correct`, `total` | 게임 하나 끝 |
| `game_abort` | `game`, `cleared`, `correct`, `total` | 라운드가 끝나며 진행 중이던 게임이 중단됨. 이 게임의 마지막 `question` 에는 `answer` 가 없을 수 있다 |
| `points` | `game`, `pts` | 인지 게임 점수 지급 |
| `shift_start` | `from`, `to` | 속도 전환 구간 시작. 기울기 -1(내리막) · 0(평지) · 1(오르막). 목표 RPM = `baseline × (1 + 기울기 × config.rpmChangeAmount)` |
| `shift_end` | `slope` | 속도 전환 구간 끝 |
| `rotate` | `landscape` | 휴대폰을 가로로 눕힘(`true`, 라운드가 멈춤) / 다시 세움(`false`) |
| `pause`, `resume` | | 게임 시계가 멈춤 / 다시 흐름. 이유는 바로 앞의 `link` · `operator` · `end_ask` · `rotate` 로 알 수 있다. 둘 다 없으면 운영 메뉴의 PIN 입력 중이거나 테스트 화면의 Esc |
| `link` | `state`, `detail` | 페달 연결 상태 변화 (`ready` · `connecting` · `reconnecting` · `disconnected` · `idle`) |
| `operator` | `open` | 운영 메뉴가 라운드 중에 열림/닫힘 |
| `end_ask`, `end_cancel` | | 참가자가 그만하기를 누름 (확인 창, 게임 멈춤) / 계속하기를 고름. 마치기를 고르면 `session_end` 의 `ended` 가 `user` |
| `idle_prompt`, `idle_resumed` | | 운영 버전 '아직 하고 계신가요?' 안내가 뜸 / 다시 움직여서 사라짐 |
| `session_end` | `ended` | 기록 끝 (`meta.ended` 와 같음) |

### 문제

문제 하나는 `question` → (`input_open`) → (`timer_start`) → `input`* → (`timeout`) → `answer` 순서입니다.

| `type` | 공통 필드 | 언제 |
|---|---|---|
| `question` | `game`, `level`, `q` + 게임별 내용 | 문제가 **입력을 받기 시작한** 순간. 외우기·길 보여 주기 같은 보여 주는 단계는 끝난 뒤다. 지시 따르기(`follow`)만 지시를 띄운 순간이고, 입력이 열리는 순간은 `input_open` 이다 |
| `input_open` | `game`, `q` | 지시 따르기만. 조작판이 풀린 순간 (읽는 단계가 끝남, 또는 기다리기 지시에서 램프가 켜짐). 생각한 시간은 여기서부터 잰다 |
| `timer_start` | `game`, `load`, `limitMs` | 제한 시간 시작. `limitMs = (base + per × load) × 1000` (`config.questionTime`). 제한 시간이 꺼져 있으면 없다 |
| `input` | `game`, `q`, `ms` + 게임별 내용 | 답 도중의 입력 (길 따라 그리기의 맞은 칸, 사칙연산의 숫자 넣기/빼기) |
| `timeout` | | 제한 시간이 다 됨. 바로 뒤에 `timedOut: true` 인 `answer` 가 온다 |
| `answer` | `game`, `q`, `ms`, `first`, `correct`, `timedOut` + 게임별 내용 | 답이 정해짐. `ms` = 입력이 열린 뒤 답이 정해질 때까지 (게임 시계), `first` = 입력이 열린 뒤 처음 입력할 때까지 |

**생각한 시간.** 시작은 입력이 열린 순간(`question`, 지시 따르기는 `input_open`)이고 게임 시계로 재므로 일시정지·소개·보여 주는 단계·정답 피드백은 들어가지 않습니다.
끝은 두 가지입니다: `ms` 는 답이 정해질 때까지, `first` 는 처음 입력할 때까지. 한 번 눌러 답하는 게임은 둘이 같고,
여러 번 입력해 답하는 게임(사칙연산 역산 `arith`, 조각 잇기 `chain`, 길 따라 그리기 `path`, 차례대로 외우기 `recall`, 공 따라가기 `track`, 지시 따르기 `follow`, 금고 열기 `safe`)은
`first` 가 처음 입력하기 전까지 궁리한 시간, `ms` 가 입력까지 모두 마친 시간입니다. 아무것도 누르지 않고 시간이 다 되면 `first` 는 null 입니다.
지시 따르기에서 램프가 켜지기 전에 누르면(오답) 입력이 열리기 전이라 `ms` · `first` 가 null 입니다.
`input` 의 `ms` 도 같은 시작점에서 잽니다.

`q` 는 세션 안의 문제 번호(1부터)로 `question` · `input` · `answer` 를 잇습니다.
시간 초과는 오답으로 칩니다 (`correct: false`, `timedOut: true`).

### 게임별 내용

**`path` 길 따라 그리기** — 한 게임이 문제 하나

| 이벤트 | 필드 |
|---|---|
| `question` | `grid`: `[행, 열]` · `path`: `[[행, 열], ...]` 첫 칸은 처음부터 켜져 있는 출발 칸이고 눌러야 하는 것은 그 다음부터 · `free`: 아무 데서나 시작·끝나는 단계인가 |
| `input` | `cell`: `[행, 열]` · `ok`: true · `step`: 경로에서 몇 번째 칸인가. 맞은 칸만 남는다 (틀린 칸은 곧바로 `answer`) |
| `answer` | `reached`: 맞게 누른 칸 수 · `of`: 눌러야 했던 칸 수 · `wrongCell`: 틀리게 누른 칸, 시간 초과면 null |

**`symbol` 심볼 위치 외우기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `target`: 위에 나온 심볼 · `slot`: 그 심볼이 있던 칸 · `n`: 몇 번째 질문 · `board`: 외울 때 보여 준 `[[칸, 심볼], ...]` |
| `answer` | `picked`: 고른 칸, 시간 초과면 null |

칸 번호는 2×4 판의 0~7, 왼쪽 위부터 가로로 (0~3 윗줄). 심볼 id: `circle` `square` `triangle` `star` `plus` `diamond` `moon` `heart`.

**`arith` 사칙연산 역산** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `ops`: 빈칸 사이 연산자 `["+", "-"]` · `cands`: 보기 숫자 (화면 순서) · `ans`: 등호 오른쪽 값 · `sol`: 풀이 하나 · `solutions`: 답이 되는 조합 수 |
| `input` | `put`: 넣은 숫자, `slot`: 들어간 칸 · 또는 `remove`: 뺀 숫자, `slot`: 뺀 칸 |
| `answer` | `fill`: 칸마다 넣은 숫자, 시간 초과로 빈 칸은 null |

식은 왼쪽부터 계산합니다. `sol` 이 아니어도 값이 `ans` 이면 정답입니다.

**`count` 우세한 색 찾기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `grid`: `[행, 열]` · `colors`: 색 id, **개수가 많은 순** (0번이 정답) · `counts`: 색마다 칸 수 (`colors` 와 같은 순서) · `cells`: 칸마다 색 번호(`colors` 의 인덱스), 꺼진 칸은 -1. 왼쪽 위부터 가로로 |
| `answer` | `picked`: 고른 색 id, 시간 초과면 null · `count`: 고른 색의 칸 수 |

색 id: `red` `blue` `green` `yellow` `purple`.

**`fit` 빈자리 채우기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `gap`: 빈자리 모양 · `shown`: 보기 조각들 (화면 순서) `{ piece, rot, answer }` |
| `answer` | `picked`: 고른 보기의 `shown` 인덱스, 시간 초과면 null |

모양 문자열은 육각형 변 6개를 `/` 로 이은 것이고, 변 0 은 오른쪽 위에서 시계 방향입니다. 변마다 거기서 끝나는 선의 색 번호를 작은 것부터 붙여 씁니다 (0 빨강 · 1 노랑 · 2 파랑, 선이 없으면 빈 문자열). 예: `"0/12//2/0/1"`.
`piece` 는 돌리기 전 모양이고, 화면에는 시계 방향으로 `rot × 60°` 돌려서 보여 줍니다. `answer: true` 인 조각이 정답입니다.

**`seek` 숨은 순서 찾기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `radius`: 판 반지름 · `len`: 찾을 순서의 길이 · `cells`: 칸마다 축 좌표 `[q, r]` · `syms`: 칸마다 그림 번호 · `seq`: 찾을 그림 순서 · `answer`: 정답 줄에 있는 칸 인덱스들 |
| `answer` | `cell`: 누른 칸 인덱스, 시간 초과면 null. 정답 줄의 칸이면 어느 것이든 정답 |

그림 번호는 그 문제 안에서만 뜻이 있습니다 (문제마다 그림 모양을 섞어서 배정한다). 칸 중심 좌표는 뾰족한 쪽이 위인 육각형 기준 `x = √3 × (q + r/2)`, `y = 1.5 × r`.

**`cover` 가린 숫자 더하기** — 게임 하나에 문제 3개 (판 하나를 외운 뒤 세 번 묻는다)

| 이벤트 | 필드 |
|---|---|
| `question` | `values`: 판의 숫자들 · `marks`: 숫자마다 덮은 상자의 표시, 덮이지 않았으면 null (`values` 와 같은 순서) · `terms`: 식에 들어간 두 숫자의 인덱스 (식의 왼쪽부터) · `ans`: 합 · `opts`: 보기 (화면 순서, 작은 값부터) |
| `answer` | `picked`: 고른 값, 시간 초과면 null |

상자 표시 id: `red` `blue` `green` `yellow` `purple` `cyan`. 제한 시간의 `load` 는 식에 들어간 덮인 숫자 수(1 또는 2)입니다.

**`pipe` 배관 타기** — 게임 하나에 문제 3개. 2026-11-20 에 사다리 타기(`ladder`)를 대신했습니다

배관 타기 (`pipe`):

| 이벤트 | 필드 |
|---|---|
| `question` | `lanes`: 관 수 · `size`: 판 크기 `[너비, 높이]` (SVG 단위) · `lines`: 출발점마다 그린 관의 가운데 줄 `[x, y, x, y, ...]` (판 좌표, 정수, 화면에 그린 점을 둘에 하나씩) · `pegs`: 출발점마다 조각 모양 · `holes`: 아래 끝마다 구멍 모양, 구멍이 없으면 null · `answer`: 정답 출발점 · `cross`: 정답 선이 지나는 엇갈림 수 (제 몸과 엇갈리는 고리 포함) · `load`: 구멍에 닿는 관들의 길이 (판 단위 100 마다 1) |
| `answer` | `picked`: 고른 출발점, 시간 초과면 null · `end`: 고른 선이 닿은 끝 |

출발점·끝은 왼쪽부터 0. 점들을 차례로 이으면 화면의 관과 같은 모양입니다 (`api/replay.html` 은 그대로 잇습니다). 첫 점은 출발점 바로 아래, 마지막 점은 끝 바로 위입니다. 제한 시간의 `load` 는 구멍에 닿는 관들의 길이(판 단위 100 마다 1)입니다.

**`ladder` 사다리 타기** — 2026-11-20 전 로그에만 있습니다:

| 이벤트 | 필드 |
|---|---|
| `question` | `lanes`: 세로줄 수 · `rungs`: `[[왼쪽 세로줄, 왼쪽 끝 높이, 오른쪽 끝 높이, 속임 가로줄이면 1], ...]` · `pegs`: 출발점마다 조각 모양 · `holes`: 아래 끝마다 구멍 모양, 구멍이 없으면 null · `answer`: 정답 출발점 · `cross`: 정답 길이 지나는 가로줄 수 · `load`: 구멍에 닿는 길들이 지나는 가로줄 수의 합 · `flatEnd`: 가로줄을 평평하게(가운데 높이로) 읽었을 때 정답 조각이 닿는 세로줄 · `trap`: 평평하게 읽으면 맞는 것처럼 보이는 출발점, 없으면 -1 |
| `answer` | `picked`: 고른 출발점, 시간 초과면 null · `end`: 고른 길이 닿은 세로줄 |

세로줄은 왼쪽부터 0. 모양 id: `circle` `square` `triangle` `diamond` `plus`. 높이는 사다리 위끝 0 ~ 아래끝 1 의 비율이고, 양 끝이 다르면 비스듬한 가로줄입니다.
길은 그려진 그대로 따라갑니다: 세로줄을 내려가다 처음 만나는 가로줄 끝에서 반대쪽 끝으로 건너가 거기서부터 다시 내려갑니다 (`LadderGame.trace`). 제한 시간의 `load` 는 `load` 입니다.

**`compare` 두 그림 비교하기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `n`: 몇 번째 문제 · `grid`: 점 격자 크기 (n×n) · `same`: 두 그림이 같은가 · `left`: 왼쪽 그림의 선 `[[x1, y1, x2, y2, 모양], ...]` · `change`: 같으면 null, 다르면 `{ kind, removed, added, restyled }` |
| `answer` | `picked`: `"same"` \| `"diff"`, 시간 초과면 null |

점 좌표는 왼쪽 위가 `[0, 0]` 이고 x 가 오른쪽, y 가 아래입니다. 선은 이웃한 두 점(대각선 포함)을 잇고, 모양은 `s` 꽉 찬 선 · `h` 속 빈 선입니다.
`kind`: `add` 선이 생김 · `remove` 선이 없어짐 · `shift` 선 하나가 한 칸 밀림 · `style` 꽉 찬 선 ↔ 속 빈 선.
오른쪽 그림은 왼쪽에서 `removed`(`[x1, y1, x2, y2]`)를 빼고 `added`(`[x1, y1, x2, y2, 모양]`)를 더한 것입니다. `style` 이면 `restyled` 가 바뀐 선과 오른쪽 그림에서의 모양입니다. 제한 시간의 `load` 는 왼쪽 그림의 선 수입니다.

**`recall` 차례대로 외우기** — 게임 하나에 순서 하나, 답 하나

| 이벤트 | 필드 |
|---|---|
| `question` | `props`: 바뀌는 성질 (`shape` `count` 가운데 1~2개) · `ask`: 물은 성질 · `pool`: 보기 단추의 값 (단추 차례) · `items`: 나온 차례대로 `[모양, 개수]` · `ans`: 물은 성질의 값 (차례대로) |
| `input` | `slot`: 채운 칸 (0부터) · `picked`: 고른 값 |
| `answer` | `picked`: 고른 값들 (칸 차례) · `hits`: 맞힌 칸 수 · `of`: 칸 수. 시간 초과면 못 채운 칸은 빠진다 |

모양 id: `circle` 동그라미 · `triangle` 세모 · `square` 네모 · `star` 별 · `heart` 하트. 개수는 1~3. 그림은 모두 같은 무지갯빛이라 색은 적지 않는다.
점수는 맞힌 칸마다 주지만, 난이도 계기판에는 답 하나로 들어간다 (모든 칸을 맞혀야 정답). 제한 시간은 다 보여 준 뒤부터 재고, `load` 는 칸 수입니다.

**`chain` 조각 잇기** — 게임 하나에 문제 2개

| 이벤트 | 필드 |
|---|---|
| `question` | `start`·`finish`: 왼쪽 벽 돌기와 오른쪽 벽 홈의 모양 번호 · `pieces`: 단추 차례대로 `[홈, 돌기]` · `shapes`: 모양 번호 → 모양 id · `sols`: 서로 다른 정답 차례 수 · `traps`: 바르게 두는 동안 만나는 함정 수 · `depth`: 함정 깊이 · `pRandom`: 맞는 조각을 아무거나 눌러 끝까지 갈 확률 |
| `input` | `piece`: 누른 단추 (0부터) · `slot`: 놓인 칸 (0부터) · `alive`: 놓은 뒤에도 끝까지 이을 수 있는가 |
| `answer` | `placed`: 놓은 차례대로 단추 번호 · `stuck`: 이을 조각이 없어 멈춤 · `deadAt`: 길이 처음 막힌 칸 (끝까지 갈 수 있었으면 `null`) |

모양 id: `circle` 동그라미 · `triangle` 세모 · `square` 네모 · `tee` 티자. 맞지 않는 조각은 누를 수 없으므로 `input` 은 모두 맞는 조각이다.
첫 `input` 까지 걸린 시간이 미리 생각한 시간이다. 제한 시간의 `load` 는 조각 수입니다.

**`coin` 동전 세기** — 게임 하나에 문제 3개

| 이벤트 | 필드 |
|---|---|
| `question` | `mode`: `count` 개수 (Lv1~3) \| `value` 몇 점인지 (Lv4~) · `kinds`: 이번 문제의 동전 종류 (값이 작은 것부터) · `values`: 종류마다 값 (`kinds` 와 같은 순서, 문제마다 새로 뽑는다) · `coins`: 놓은 차례대로 `[종류, x, y, 밑면 높이, 기운 각도(도)]` (나중 것이 위) · `counts`: 종류마다 개수 · `ans`: 정답 · `opts`: 보기 (작은 값부터) |
| `answer` | `picked`: 고른 값, 시간 초과면 null |

동전 종류 id: 개수를 물을 때는 `bronze`(값 1) 하나, 값을 물을 때는 에나멜 배지 `red`(★) `blue`(■) `green`(▲) `black`(◆) `purple`(✚) 가운데 몇 가지. 좌표는 판 단위(220×220, 왼쪽 위가 `[0, 0]`)이고 `y` 는 동전이 바닥에 닿는 자리의 가운데입니다. 밑면 높이는 동전 밑면 가운데가 탁자에서 떠 있는 높이이고, 화면에는 그만큼 위로 그립니다. 다른 동전에 걸친 동전은 가운데가 밑의 동전 밖에 있으면 밑의 동전 쪽이 올라가게 기웁니다 (`CoinGame.rest`).
제한 시간의 `load` 는 개수를 물을 때 동전 수, 값을 물을 때 동전 수 × 1.3 (반올림) + 종류 수입니다.

**`safe` 금고 열기** — 게임 하나에 암호 하나, 답 하나 (2026-11-23 부터)

| 이벤트 | 필드 |
|---|---|
| `question` | `known`: 암호 표의 숫자 줄 차례대로 `[그림, 숫자]` · `clues`: 단서 줄, 토큰 배열 (그림 id · 수 · `+` `−` `×` · `=` `<` `>` · `짝수` `홀수` `N의 배수`, 셈은 왼쪽부터) · `hidden`: 단서로 알아낼 그림 → 숫자 · `code`: 암호의 그림 차례 · `kind`: 단서 종류 (`js/games/safe.js` 의 `TEMPLATES`, Lv1~4 는 null) · `given`: 처음부터 채워 둔 자리 수 |
| `input` | `slot`: 누른 자리 (0부터) · `digit`: 누른 숫자 · `ok`: 맞았는가 (틀려도 정답이 들어가고 다음 자리로 넘어간다) |
| `answer` | `typed`: 자리마다 들어간 숫자 (틀린 자리는 정답) · `wrong`: `[{ slot, tapped }]` 틀린 자리와 그때 누른 숫자 (시간 초과로 채운 자리는 `tapped` 가 null) |

`correct` 는 모든 자리를 맞혔을 때만 true. 제한 시간의 `load` 는 암호 자릿수 + 3 × 단서 줄 수입니다.

**`art` 그림 조각 기억하기** — 게임 하나에 그림 하나, 문제 둘 (2026-11-26 부터)

| 이벤트 | 필드 |
|---|---|
| `question` | `grid`: `[가로 칸, 세로 칸]` · `nth`: 이 그림의 몇 번째 문제 (1, 2) · `target`: 물은 칸 (왼쪽 위부터 줄 차례, 0부터) · `choices`: 보기 차례대로, 칸 번호 또는 `'5*'` (5번 칸의 작은 무늬 하나를 모양이 다른 짝으로 바꾼 조각, Lv6·Lv8) · `seed`: 그림 씨앗 · `calm`: 차분한 그림인가 (Lv1~3) · `picture`: 그림 전체 svg (100 단위 칸, 다시 그리기용, 1~3KB) · `alteredSvg`: 바꾼 조각이 보기에 있으면 그 칸의 svg |
| `answer` | `choice`: 고른 보기 (`choices` 의 값 그대로), 시간 초과면 null · `altered`: 바꾼 조각을 골랐는가 |

`correct` 는 바꾸지 않은 정답 칸을 골랐을 때만 true. 제한 시간의 `load` 는 보기 수이고, 칸이 다 뒤집힌 뒤부터 잰다. 그림은 씨앗만으로도 `makePicture(가로, 세로, seed, { calm })` (`js/games/art-picture.js`) 로 다시 만들 수 있지만, 생성기가 바뀌어도 그때 본 그림을 보이도록 svg 를 함께 남긴다.

**`slit` 물고기 엿보기** — 게임 하나에 문제 둘, 문제마다 새 물고기 (2026-11-27 부터)

| 이벤트 | 필드 |
|---|---|
| `question` | `nth`: 몇 번째 문제 (1, 2) · `answer`: 지나간 물고기의 보기 번호 (0부터) · `seed`: 문제 씨앗 · `choices`: 보기 물고기의 특징 (`body` `tail` `dorsal` `pattern` `count` `ventral` `eye` `mouth` `gill`) · `changes`: 보기마다 바탕 물고기에서 바꾼 곳 (예: `'꼬리: 갈래 → 둥긂'`) · `svgs`: 보기마다 그린 svg (다시 그리기용, 하나에 1KB 안팎) |
| `answer` | `choice`: 고른 보기 번호, 시간 초과면 null · `early`: 물고기가 처음 다 지나가기 전에 골랐는가 |

문제는 입력을 받은 채로(`question(..., false)`) 띄우고, 물고기가 처음 다 지나간 순간 `open` 을 남긴다. 그 전에 고르면 `open` 을 남기고 바로 `answer` 를 남긴다. 제한 시간의 `load` 는 초이고 (레벨의 볼 횟수에서 셈한다), 처음 다 지나간 뒤부터 잰다. 물고기는 씨앗만으로도 `fishQuestion(seed, 레벨)` (`js/games/slit-fish.js`) 로 다시 만들 수 있지만, 생성기가 바뀌어도 그때 본 물고기를 보이도록 svg 를 함께 남긴다.

**`rocket` 로켓 사진 찍기** — 게임 하나에 문제 다섯 (2026-11-30 부터)

| 이벤트 | 필드 |
|---|---|
| `question` | `nth`: 몇 번째 문제 (1~5) · `repeats`: 진짜 '1' 다음에 '1' 을 더 보인 횟수 (0 = 바로 0!) · `late`: 첫 되풀이가 0.3 박 늦었나 · `gap`: 마지막 '1' 에서 0! 까지 (박) · `decoys`: '1' 박자마다 지나간 미끼 (`comet` `meteor` `asteroid`, 없으면 null. [진짜 '1', 첫 되풀이, …]) · `decoyLanes`: 그 미끼들의 레인 · `lane`: 로켓의 레인 (0~5, `js/games/rocket-sky.js` 의 `LANES`) · `beat`: 한 박 (초) · `window`: 로켓이 지나가는 시간 = 찍을 수 있는 시간 (초) |
| `answer` | `result`: `good` (로켓을 찍음) · `early` (0! 전에 빈 사진) · `decoy` (0! 전에 미끼 사진) · `late` (로켓이 다 지나가 저절로 찍힌 빈 사진) · `early`: early 또는 decoy · `decoyInPhoto`: 사진에 든 미끼 · `rocketAt`: 찍은 순간 로켓이 지나간 몫 (0~1, good 일 때) · `photo`: 찍힌 사진 svg (다시 보기용, 2KB 안팎) |

문제는 입력을 받은 채로(`question(..., false)`) 띄우고 (0! 전에 누르면 틀린 것), 0! 순간 `open` 을 남긴다. 그래서 0! 전에 누른 답의 `ms` 는 null 이고, 나머지는 0! 에서 누를 때까지의 반응 시간이다. 제한 시간 막대는 없고 (막대가 0! 과 함께 나타나면 그것이 신호가 된다) `timer_start` 에 `bar: false` 와 `limitMs` = 찍을 수 있는 시간을 남긴다 (`host.limit`, 쉬운 단계 · 라운드 배율 없음). 시간이 다 되면 게임이 `timedOut` 인 답을 남긴다.

## `keys`

`[t, code]` — 모든 keydown 의 `KeyboardEvent.code` (`KeyA`, `KeyD`, `Escape` ...). 눌린 채 반복되는 입력은 뺍니다.
키보드로 페달링하면 `KeyA` / `KeyD` 가 번갈아 한 번이 반 바퀴입니다 (같은 키를 연달아 누른 것은 게임이 무시하지만 기록에는 남는다).

## `capd`

`[t, seq, lz₀, ly₀, gx₀, gz₀, lz₁, ly₁, gx₁, gz₁, ..., lz₄, ly₄, gx₄, gz₄]` — 페달의 원시 파형 프레임(`CAPD`)을 받은 그대로.

- 한 프레임에 100 Hz 샘플 5개, 즉 초당 20 프레임. `t` 는 프레임을 받은 시각이고 샘플 5개는 그 앞 50 ms 에 걸쳐 있습니다.
- `seq` 는 프레임 번호. 건너뛰면 유실, 되감기면 페달이 CAP 을 다시 시작한 것입니다.
- `lz` 는 0.1 mg 단위. 게임의 RPM 추정(`js/cadence-est.js`, `LzCadence.capd`)은 이 프레임을 그대로 넣어 다시 계산할 수 있습니다.
- 페달을 쓰고 속도 측정 방식이 파형(`zc` · `comb` · `teo`)일 때만 있습니다.

## `workout`

`[t, rpm, watt, revCount]` — 페달이 약 1초마다 보내는 `WORKOUT` 프레임. `rpm` 은 페달 자체의 avg_rpm, `watt` 는 페달이 계산한 파워(느리게 밟으면 0 이 되는 펌웨어 버그가 있다), `revCount` 는 누적 회전 수.

## `samples`

`[t, clock, rpm, target, deviation, inZone, score]` — 게임 상태, 초당 10번 (일시정지 동안은 없음).

| 열 | 내용 |
|---|---|
| `rpm` | 게임이 실제로 쓴 RPM (입력 장치 값을 다듬은 것) |
| `target` | 그 순간의 목표 RPM. 측정 중에는 null |
| `deviation` | 화면의 공 위치에 해당하는 편차 (목표 대비 비율, 부호 있음: +면 빠름). 공은 RPM 을 조금 늦게 따라간다. 측정 중 null |
| `inZone` | 공이 허용 구역(±`config.tolerance`) 안인가 1 / 0. 운동 점수와 같은 기준. 측정 중 null |
| `score` | 그 순간의 총점 |

## 분석 예

목표 속도 유지 비율 (전체와 게임별):

```python
import json
L = json.load(open('exergame-session-....json', encoding='utf-8'))
E, S = L['events'], L['samples']
start = next(e['clock'] for e in E if e['type'] == 'play_start')
play = [s for s in S if s[3] is not None and s[1] >= start]
print('in zone', sum(s[5] for s in play) / len(play))

# 게임별: game_start / shift_start 사이의 구간
marks = [(e['clock'], e.get('game', e['type'])) for e in E
         if e['type'] in ('game_start', 'shift_start', 'shift_end', 'session_end')]
for (c0, name), (c1, _) in zip(marks, marks[1:]):
    seg = [s for s in play if c0 <= s[1] < c1]
    if seg:
        print(name, sum(s[5] for s in seg) / len(seg))
```

문제별 정답과 걸린 시간:

```python
for e in E:
    if e['type'] == 'answer':
        # 이 문서 이전에 저장된 로그는 길 따라 그리기 정답에 timedOut 이 없다
        print(e['q'], e['game'], e['correct'], e.get('timedOut', False), e['ms'])
```

운영 버전 내보내기(`.jsonl`)는 한 줄씩 `json.loads` 하면 위와 같은 객체입니다.

## 업로드

운영 버전은 저장한 세션을 서버로도 보냅니다. 서버가 해야 하는 일(업로드, 회원 기록 받아 오기)은 [SERVER.md](SERVER.md) 에 있습니다.

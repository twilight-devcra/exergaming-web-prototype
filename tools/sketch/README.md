# 스케치 (미니게임 초안 도구)

게임 코드를 쓰기 전에 게임 판을 진짜 앱 화면(운영 버전, 풍경 라이딩 스타일. 태블릿 1280×800 과 세로 휴대폰) 안에 그려 보고 눌러 보는 도구입니다. 순서와 이유는 [docs/games/drafts/README.md](../../docs/games/drafts/README.md).

```bash
node server.js                              # http://localhost:5173/tools/sketch/<id>/
node tools/sketch/shoot.js <id> [저장 폴더]  # 모든 화면을 그 기기 크기 PNG 로 (기본: tools/.cache/sketch/<id>/)
                                            # 화면마다 판 자리 크기 · 가장 작은 누르는 칸(56px 미만 ⚠) · 넘침(⚠) 을 찍는다
```

저장소에는 도구(이 README · `sketch.js` · `sketch.css` · `shoot.js`)만 들어 있습니다. 게임마다의 스케치 폴더(`<id>/`)는 `.gitignore` 로 빼 두어 만든 컴퓨터에만 남습니다. 결정은 설계 카드(`docs/games/drafts/<id>.md`)에 적습니다.

스케치 페이지의 `<head>` 는 이렇게 시작합니다 (`<id>.css` 는 그 스케치의 스타일):

```html
<html lang="ko" data-edition="app">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;700&family=Nunito:wght@700;800;900&display=swap">
  <link rel="stylesheet" href="../../../css/style.css">
  <link rel="stylesheet" href="../../../css/themes.css">
  <link rel="stylesheet" href="../../../app/app.css">
  <link rel="stylesheet" href="../sketch.css">
  <link rel="stylesheet" href="<id>.css">
</head>
<body data-theme="scenic">
```

## 파일

- `sketch.js` — `Sketch.page`(목업 페이지), `Sketch.frame`(게임 머리 줄), `Sketch.intro`(소개 화면), `Sketch.play`(눌러 보는 스케치), `Sketch.glyph`(심볼 위치 외우기의 `SYMBOLS` 그림)
- `sketch.css` — 페이지 스크롤, 기기 틀
- `shoot.js` — 헤드리스 Edge(`docs/build/cdp.js`)로 화면을 찍는다. Claude 가 자기 목업을 직접 보고 고칠 때도 쓴다
- `<id>/` — 게임 하나의 스케치
  - `board.js` — 상태 하나를 받아 판을 그리는 함수. 목업과 눌러 보는 스케치가 같이 쓴다
  - `index.html` — 2단계 목업: 손으로 쓴 상태들 × 배치 안 2~3개
  - `play.html` — 3단계: 손으로 쓴 문제를 진짜 게임과 같은 host 로 돌린다
  - `<id>.css`

## 규칙

- 앱 css(`css/style.css`, `css/themes.css`, `app/app.css`)를 그대로 불러온다. `<html data-edition="app">`, `<body data-theme="scenic">`
- 기기는 `tablet`(1280×800) · `phone`(390×844) · `phone-small`(360×640). group 이나 shot 에 `device` 로 정한다. 목록의 화면은 저마다 그 기기 크기의 iframe 이라 앱 css 의 휴대폰 규칙(`max-width: 600px`)과 `vh` 가 진짜처럼 먹는다
- 판 자리(`.stage-body`): 태블릿 **1136 × 337** (넓고 낮다) · 휴대폰 **330 × 494** (좁고 길다) · 작은 휴대폰 **300 × 339**. 모양이 반대라 휴대폰은 **따로 배치**한다 (보통 위에서 아래로 한 줄). 휴대폰 판은 한 단위(`--u`)의 배수로 크기를 정하고 판을 재어 줄인다 (`safe/board.js` 의 `fitPhone`)
- 생성기는 만들지 않는다. 문제는 손으로 쓴다. 생성기는 설계가 정해진 뒤 진짜 게임에서 만든다
- 3단계 게임 클래스는 진짜 게임과 같은 모양(`constructor(host)`, `start()`, `abort()`, `host.after/timer/answer/done`)으로 쓴다. 그래야 `js/games/` 로 옮길 때 판 그리기와 진행 코드를 그대로 쓴다. 제한 시간은 `static questionTime = { base, per }` 로 적는다 (나중에 `js/config.js` 로 옮긴다)
- `js/` 의 게임 코드는 바꾸지 않는다

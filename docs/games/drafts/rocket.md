# 로켓 사진 찍기 (`rocket`) — design card

> Game-draft workflow ([README.md](README.md)). **Clickable sketch: [`play.html`](../../../tools/sketch/rocket/play.html)** · mockup: [`tools/sketch/rocket/`](../../../tools/sketch/rocket/index.html) (`node server.js` → http://localhost:5173/tools/sketch/rocket/).

**Status:** card · mockup · sketch · approved · **built** (2026-11-30: [`js/games/rocket.js`](../../../js/games/rocket.js), drawings, lanes and question maker in [`js/games/rocket-sky.js`](../../../js/games/rocket-sky.js), checked by `node tools/rocket-check.js`)
**Gap it fills:** **억제** (△, priority high: "자동으로 나오는 반응을 참는 능력", only partly in 지시 따르기). It is a stop-signal task inside a countdown. The quick 3·2·1 beat makes "press on the next beat" automatic. When the count stalls on "1", or something flies past before 0!, that press has to be held back. It is also the first game whose main demand is **처리 속도** (reacting to the "0!"), which TARGETS.md notes has no game of its own. In the brain graph it would be the first game whose only main domain is executive.
**Tags / clashes:** none of the 8 tags fit. Proposed new tag `Tag.REACT` ("신호에 맞춰 바로 누른다"), which clashes with nothing. The sketch writes it as the string `'react'`, since sketches don't change `js/`.
**Abilities (proposed):** `DOMAIN_GAMES.rocket = { executive: 1, attention: 0.5 }` · `GAME_TARGETS.rocket = ['inhibition', 'speed', '~selective']` (`~selective` because the rocket has to be told apart from passing decoys)

## Review log
- **After the first try in the app (2026-11-30):** the tablet shutter is 1.5× larger (132 units, about 40% of the viewfinder's height). Lanes 1 (right → left) and 5 (left → right) now cross the right edge higher, so nothing enters or leaves behind the bigger shutter; `tools/rocket-check.js` checks every lane with the shutter's area excluded. Separately, the difficulty meter now moves once per game (the share right × 2.5 answers, the old average per game, so sessions climb at the same speed) instead of on every answer, so this game's five questions don't weigh more than other games.
- **Sketch → built (2026-11-30):** approved and added to the app as `rocket` (v1.9.0).
  - The sketch's hand-written games became level knobs (`stalls`, `repeats`, `late`, `gapMin`/`gapMax`, `decoyOne`, `decoyRepeat`). `makeGame` draws a fresh plan each game following the levels table: Lv1 no fakeouts, Lv2 one stall (never question 1) with a decoy on the repeat, and so on.
  - No timer bar. The new `host.limit(seconds)` records the window for answer speed without a bar, ticks or scaling. The game itself detects "late".
  - New tag `Tag.REACT`. `DOMAIN_GAMES.rocket = { executive: 1, attention: 0.5 }`, `GAME_TARGETS.rocket = ['inhibition', 'speed', '~selective']`.
  - Both layouts are sized in one unit (`--u`) measured from the board. The tablet view grows up to 1.35× (600×337 on the 1136×337 board); on phones the shutter is 120 px (107 px at 360×640).
- **Sketch round 3 (2026-11-30):** the reaction windows feel right (Lv8 isn't meant to be easy for older players). **Decoys no longer vanish at 0!**: a decoy keeps flying its lane, so when the gap before 0! is short (0.3–0.5 beat at Lv6–8) it is still in view as the rocket enters. A press then is right, and the photo shows both. Every photo records whatever was in the viewfinder at that moment, the automatic late photo included.
- **Sketch round 2 (2026-11-30):**
  - **Six lanes.** The rocket picks a different path every question (never the same lane twice in a row), and decoys use the same lanes. "Something shooting out of the lower left" no longer means "rocket". Each flight's start and end are computed from the object's outline (`flightOf` in `board.js`), so on every lane the object is visible exactly while it is in its 0–1 flight.
  - **Lv1 has no fakeouts** (no repeated "1", no decoys); it only teaches "press on 0!". Its intro and hint say only that. The old Lv1 games moved to Lv2.
  - **The window narrows from Lv4**: 1.0 s at Lv3, then about ×0.81 per level, down to **0.35 s at Lv8**.
- **During the sketch (2026-11-30):**
  - **Camera icon** back on the shutter: a dark camera on the white disc inside the tablet viewfinder, a white camera on the dark disc on the phone.
  - **"A failed shot clearly shows no rocket, and a partial rocket still counts."** The window is now exactly the time the rocket is visible (see [The rocket's window](#the-rockets-window-and-what-a-photo-shows)), checked in the browser. The late photo lost its flame trail, so a failed photo has nothing rocket-like in it. The ✓ / ✕ badge moved to the photo's top left, the one corner neither end of the rocket's path uses.
  - **Natural decoys back on "1" beats.** The rocket appears only on the real cue, so a player could watch the viewfinder and ignore the countdown. Now a **comet, meteor or asteroid** sometimes flies through on a "1" beat: a repeated "1", or the real one. Nothing that looks like a machine (satellite, UFO, plane) is used, so "the rocket" stays unambiguous.
- **Mockup round 1 → round 2 (2026-11-30):** minimal viewfinder and rocket. The lure is "1" shown again. The shutter goes inside the viewfinder on the tablet, smaller, with no "찰칵"; on the phone it stays below the strip but round. Tablet A's vertical film strip stays.
- **Card → mockup (2026-11-30):** the skin is **taking a photo of a rocket flying through space**. Tapping before 0! or too late photographs no rocket, which is the failure. **5 questions per game**, with a quick 3·2·1, and one big shutter button. Working id renamed `countdown` → `rocket`.

## The rule in one sentence
"0!이 나오면 바로 로켓을 찍으세요. 그 전에 무엇이 지나가도 참으세요." (the intro hint, two lines)

## One question, step by step
1. The viewfinder shows dark, starry space, with the count bubble in its upper left and the shutter (camera-app ring with a camera icon) in its lower right. `look` "0!에 로켓을 찍으세요".
2. The bubble counts **3 → 2 → 1** on a quick, steady beat. Each beat re-pops the bubble with a tick. From Lv2, on a "1" beat a **decoy** may streak through the viewfinder on any lane. It takes 0.85 beat to cross, so it's usually gone by the next beat. It isn't cleared at 0!, so after a short gap (Lv6–8) it can still be in view when the rocket enters.
3. On the next beat the bubble shows either **0!** (green, a higher sound), with the rocket flying in on one of six lanes, or (from Lv2) **"1" again**: the same tick and pop, and maybe a decoy. After one or more repeated "1"s, the real 0! and the rocket come.
4. The player presses the shutter. A flash, then the photo drops into the **film strip** (5 frames, which is also the progress):
   - **Right**: any press while any part of the rocket is in the frame. The photo shows the rocket, even just its nose or its tail (and a decoy too, if one is still passing), ✓, `good` "로켓을 찍었어요".
   - **Too early**: during 3·2·1 or on a repeated "1", with nothing passing. The photo shows empty space, ✕, `bad` "너무 빨랐어요".
   - **Decoy**: while a comet, meteor or asteroid is in the frame. The photo shows that object and no rocket, ✕, `bad` "로켓이 아니에요 · 혜성".
   - **Too late**: the rocket has fully left. An automatic photo of empty space (no flash, the shutter wasn't pressed), ✕, `bad` "늦었어요". This costs the same as an early press, so waiting to be safe doesn't pay.

A question ends at its first press, or when the rocket has left. The next "3" comes 0.6 s after a right photo, or 0.9 s after a wrong one. Five questions per game.

## Lanes, the rocket's window, and what a photo shows
**Six lanes** cross the viewfinder (`LANES` in `board.js`): lower left → upper right, right → left, bottom → top, upper right → lower left, top → bottom, left → right. They keep clear of the bubble (upper left) and, where possible, the tablet shutter (lower right). The rocket takes a new lane every question, never the same one twice running. Each decoy picks any lane, sometimes the one the rocket is about to use. So a player can't wait for "the thing from the lower left".

**On every lane, the time the object is visible and its flight (0 → 1) are the same interval.** `flightOf` slides the object's outline along the lane and finds when the first point enters and the last point leaves the frame:
- **At 0!** the rocket appears with its nose already in (18 units along the lane), so even an instant press shows a rocket.
- **At 1** its last point is just leaving; right after, it is hidden.
- Measured in the browser (painted area inside the frame, sampled with `isPointInFill`), every lane, rocket and all three decoys: visible at 0 (rocket 6–7%, comet 2–4%, meteor 6–15%, asteroid 5–20%), visible at 99.9% (0.2–3%), and 0 just after.
- So a ✓ photo always contains some rocket, a ✕ photo never does, and a decoy photo always shows the decoy.
- Lanes differ in length, so the rocket's speed varies a little by lane (the window, not the speed, is fixed).

## The lures
**1. "1" again (the count stalls).** The beat after "1" brings another "1" instead of 0!. Nothing new needs reading; the difficulty is not firing the press the beat has already prepared.
**2. A decoy streaks past on a "1" beat**: comet (혜성, a bright head with a tail), meteor (별똥별, a thin streak) or asteroid (소행성, a grey rock that tumbles). They're natural objects only, and they use the same six lanes as the rocket. Decoys appear on repeated "1"s and **also on the real "1"**, so "something flew in" never means 0! by itself. A player has to check either the bubble (is it 0!?) or the object (is it the rocket?). Watching only the viewfinder no longer works by waiting for any movement.

Lures start at Lv2. Lv1 has none. Knobs:
- **How many times "1" repeats** (1 → up to 3).
- **When the first repeat lands:** on the beat, or from Lv5 sometimes **0.3 beat late**. That leaves a gap on the expected beat, and a press planned for the beat fires into it.
- **The gap from the last "1" to 0!** varies from Lv6, so the 0! can't be timed.
- **How many "1" beats carry a decoy:** only on the stall at Lv2, about half at Lv3–4, most from Lv5.
- **How many of the 5 questions stall**, varied so players can't count.

## Levels (in the sketch: `LEVELS` and the hand-written `GAMES` in `rocket-game.js`, two games per level)
| Lv | Beat | Window | Stalling questions (of 5) | Repeats of "1" | Repeat lands | Last "1" → 0! | Decoys |
|---|---|---|---|---|---|---|---|
| 1 | 0.7 s | 1.5 s | **none** | — | — | — | **none** |
| 2 | 0.6 s | 1.25 s | 1 (never question 1) | 1 | on the beat | 1 beat | only on the repeat |
| 3 | 0.5 s | 1.0 s | 2 | 1 | on the beat | 1 beat | on about half the "1"s |
| 4 | 0.48 s | **0.81 s** | 2 | 1 | on the beat | 1 beat | on about half the "1"s |
| 5 | 0.45 s | **0.66 s** | 2 | 1–2 | on, or **0.3 beat late** | 1 beat | on most "1"s |
| 6 | 0.43 s | **0.53 s** | 2 | 1–2 | on or late | **0.5–1.5 beats** | on most "1"s |
| 7 | 0.42 s | **0.43 s** | 2–3 | **1–3** | on or late | 0.5–1.5 beats | on most "1"s |
| 8 | 0.4 s | **0.35 s** | 3 | 1–3 | on or late | 0.3–1.5 beats | on almost every "1" |

From Lv4 the window shrinks by the same ratio each level (about ×0.81), from 1.0 s at Lv3 to 0.35 s at Lv8.

In the real game the window gets the host's easy-level and preset scaling (`EASY_TIME`, `questionTimeScale`). The sketch uses the windows as written.

## Board space
| Device | Board area | Layout |
|---|---|---|
| Tablet 1280×800 | **1136 × 337** | film strip (vertical, 5 frames 96 px wide) · viewfinder 580 × 326, bubble 104 px upper left, shutter 88 px lower right |
| Phone 390×844 | **330 × 494** | viewfinder 330 × 186 (bubble inside) · film strip in a row · round shutter 120 px |
| Small phone 360×640 | **300 × 339** | the same stack, scaled to about 0.9 (shutter 107 px) |

Lanes keep clear of the bubble; a few cross near the tablet shutter's corner briefly (the shutter is drawn on top).

## Clickable sketch (round 1)
- `play.html` runs `RocketGame` (`rocket-game.js`, in the real game shape) on the sketch host. Level bar at the bottom; `?level=N`, `?intro=0`, `?sound=0`. A window taller than wide (or a phone) gets the phone layout, switched by the board's shape like the real games.
- **Sound:** the sketch host is silent, so `play.html` wraps the host's `sfx` with short beeps: a low tick for 3·2·1 and every repeated "1", a higher tone for 0!, a click for a right photo, a low tone for a wrong one. A stall can only be judged with the tick.
- **No timer bar** (loophole 1). The rocket crossing the frame is the only clock.
- **Checked headless** (Edge, scripted presses on the real button), Lv3: press on "3" → empty ✕; press the instant 0! appears → nose-only photo ✓ (26% of the rocket visible); press at 99% of the window → tail-only photo ✓ (5%); no press → empty ✕ "늦었어요"; press while a meteor crosses → meteor photo with no rocket ✕ "로켓이 아니에요 · 별똥별". Rocket and decoy visibility were checked as above.
- **Game length** (headless, pressing at 40% of every window, every stall sat through): Lv1 18.4 s, Lv3 15.4 s, Lv5 14.4 s, Lv8 13.9 s.
- **Round 2 checks:** lanes changed every question (e.g. Lv1 played lanes 0-2-3-0-1); Lv1 had no stalls and no decoys; Lv8 ran with a 0.35 s window.

## Constraint check
- [ ] **Under 10 s per game: over, by design** (14–15 s at Lv3–8, 18 s at Lv1, measured). Five questions were chosen over the budget because an inhibition game needs several trials. If rounds feel long, cut the pause after each photo (0.6 s / 0.9 s), not the countdown.
- [x] Taps only: one fixed button, 88 px or more on every device.
- [x] Not colour alone: 0! is a green bubble with "0!" plus the rocket; a stall is the digit "1"; decoys differ in shape and path. Photos carry ✓ / ✕.
- [x] Reading: one or two characters in the bubble; the instruction line is short.
- [x] One right answer per question: press while the rocket is visible. The generator (later) only places stalls, gaps and decoys.
- [x] Intro diagram in two steps: ① **0!** + rocket → press ② "1" with a comet passing → don't

## Loopholes
1. **The timer bar gives it away.** The host shows the question-timer bar as soon as `host.timer` starts (`startQuestionTimer`, `js/main.js`), which would turn the bar into the go signal. **Fix at build time:** let `host.timer` run without its bar (an option like `{ bar: false }`), keeping `questionLimitMs` for the speed axis.
2. **Sounds.** 0! has its own sound, so a player can wait for it. That's still fine because stalls and decoy beats get **the same tick as 3·2·1**: the press is planned on the beat, and the tick doesn't say whether to release it.
3. **Watching only the viewfinder.** Fixed by decoys on "1" beats: movement alone no longer means 0!.
4. **Waiting.** The window shrinks by level, and a late photo costs as much as an early one.
5. **Spamming the button** fails at once: the first press takes the photo.
6. **Counting.** With exactly one repeat (Lv1–4), the second "1" means the next beat is 0!. That's acceptable on the easy levels; from Lv5 the repeat count varies.

## Playtest checklist (what to watch when an older player tries it)
- **Lv1 without help:** after the intro, do they wait through 3·2·1 and press on 0!?
- **Lv2, the first fakeouts:** do they hold on the repeated "1" and the comet, or press at the first thing that moves? There's no intro step for the jump from Lv1's "just press" to Lv2's "hold back" except the Lv2 intro.
- **Is the rocket obvious as "the thing to photograph"** next to the comet, meteor and asteroid at full speed? Does anyone hesitate on the comet, which is the most rocket-like of the three (a bright head with a trail)?
- **Partial photos:** a nose-only or tail-only photo is a small sliver in the 96 px thumbnail (about 50 px on the phone). Do players accept it as "got the rocket", or does it feel like a miss that was counted right? If it confuses them, the window could start a little later and end a little earlier, inside the fully visible part.
- **Stalls:** do they notice the repeated "1" as a new beat (pop + tick)? Or does the stall read as "the count froze", so they simply wait?
- **Habit:** does the quick beat build "press on the next beat" (the point of the game), or does everyone wait for the rocket every time?
- **Lv7–8 windows (0.43 s, 0.35 s):** older adults' simple reaction time is often 0.3–0.45 s, and here they must also check that it is 0! and not a stall or decoy. Lv8 may only be reachable by anticipating the beat, which is exactly what the stalls punish. Expect few players to clear it; the adaptive difficulty should keep most at Lv5–6.
- **Lanes:** with the rocket coming from any side, does anyone lose track of where to look? (The bubble stays put, so it remains the anchor.)
- **Tablet shutter:** is the 88 px button inside the viewfinder easy to hit while pedalling?
- **Length:** ~15 s per game. Too long next to the other games?

## Open questions for review
1. **Play Lv1, Lv3, Lv5 and Lv8:** a smooth climb? Beats or windows too fast or too slow anywhere?
2. **Decoys on the real "1":** keep (recommended: without them, an object flying in on a repeated "1" means "stall" for sure), or decoys only on stalls?
3. **The comet:** keep it, or swap it for something less rocket-like (a tumbling ice chunk, a drifting planet)?
4. **Title:** 로켓 사진 찍기 (recommended), 찰칵! 로켓, or 0에 찰칵?
5. **New tag `Tag.REACT`** (recommended) or no tag?

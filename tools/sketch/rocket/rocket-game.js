// 로켓 사진 찍기 (스케치 3단계). 앱에 들어간 진짜 게임은 js/games/rocket.js (이 파일은 설계 기록으로 남긴다). 설계 카드: docs/games/drafts/rocket.md
// 뷰파인더의 신호 방울이 3 · 2 · 1 을 빠른 박자로 센다. 0! 이 나오면 로켓이 날아 들어오고, 로켓이 보이는 동안 셔터를 누르면 로켓 사진이 찍힌다.
// 미끼: 1 다음 박자에 0! 대신 '1' 이 한 번 더 나온다 (카운트가 멈칫한다). 박자에 맞춰 준비한 누르기를 참아야 한다.
// '1' 박자(되풀이도, 진짜 '1' 도)에는 혜성 · 별똥별 · 소행성이 휙 지나가기도 한다. 그래서 '뭔가 날아 들어왔다' 만으로는 0! 이 아니다:
// 신호 방울을 보든 뷰파인더를 보든, 그것이 0! 인지 로켓인지 가려야 한다 (뷰파인더만 보고 기다리는 지름길을 막는다).
// 0! 전에 누르면 빈 사진 (너무 빠름) 또는 미끼 사진 (로켓이 아니에요), 로켓이 다 빠져나갈 때까지 안 누르면 저절로 빈 사진 (늦음). 모두 틀린 것.
// 로켓이 보이는 동안 = 누를 때: 0! 순간 코끝이 이미 보이고, 마지막 조각이 빠져나가는 순간 끝난다 (board.js flightOf). 레인은 문제마다 바뀐다 (LANES).
// 그래서 로켓이 반만 걸린 사진도 맞힌 것이고, 틀린 사진에는 로켓이 조금도 없다.
// 한 판에 문제 5개. 필름 띠 5칸이 진행 표시를 겸한다. 제한 시간 막대는 없다 (막대가 0! 과 함께 나타나면 그것이 신호가 된다).
//   beat   — 3·2·1 한 박자 (초)
//   window — 로켓이 뷰파인더를 가로지르는 시간 = 누를 수 있는 시간 (초)
// 문제(GAMES)는 손으로 쓴 것: repeats = '1' 을 몇 번 더 보이나 · late = 첫 되풀이가 0.3 박 늦게 · gap = 마지막 '1' 에서 0! 까지 (박)
//   decoys = '1' 박자마다 지나갈 미끼 [진짜 '1', 첫 되풀이, …] (null = 없음)
import { Util } from '../../../js/config.js';
import { Diagram } from '../../../js/diagram.js';
import { Sfx } from '../../../js/sfx.js';
import { Phase, pointsPer, resultOf, abortedResult } from '../../../js/games/kit.js';
import { drawBoard, setBubble, moveRocket, moveDecoy, layoutFor, ROUNDS, ROCKET, DECOYS, LANES } from './board.js';

const LEAD_MS = 350;        // 문제를 띄운 뒤 '3' 까지
const LATE_SHIFT = 0.3;     // 늦은 되풀이: 박자에서 이만큼(박) 늦게
const NEXT_RIGHT_MS = 600;  // 사진이 필름 띠에 든 뒤 다음 문제까지 (맞혔을 때)
const NEXT_WRONG_MS = 900;  // 틀렸을 때 (안내 문구를 읽을 여유)
const WATCH = '0!에 로켓을 찍으세요';
const DECOY_BEATS = 0.85; // 미끼가 뷰파인더를 지나가는 시간 (박). 다음 박자 전에 다 빠져나간다

// 누를 수 있는 시간은 Lv3 의 1초에서 Lv8 의 0.35초까지 레벨마다 같은 비율(약 0.81 배)로 줄어든다
export const LEVELS = [
  { beat: 0.7, window: 1.5 },
  { beat: 0.6, window: 1.25 },
  { beat: 0.5, window: 1.0 },
  { beat: 0.48, window: 0.81 },
  { beat: 0.45, window: 0.66 },
  { beat: 0.43, window: 0.53 },
  { beat: 0.42, window: 0.43 },
  { beat: 0.4, window: 0.35 },
];

// 문제 하나. repeats = '1' 되풀이 횟수 · late = 첫 되풀이가 늦나 · gap = 마지막 '1' → 0! (박) · decoys = '1' 박자마다의 미끼
const step = ({ repeats = 0, late = false, gap = 1, decoys = [] } = {}) => ({ repeats, late, gap, decoys });
const plain = step();
const COMET = 'comet';
const METEOR = 'meteor';
const ROCK = 'asteroid';
// 레벨마다 손으로 쓴 판 둘 (판마다 문제 5개). 카드의 레벨 표를 따른다
export const GAMES = {
  1: [[plain, plain, plain, plain, plain]], // 속임수 없음: 0! 에 찍는 것만 익힌다
  2: [[plain, step({ repeats: 1, decoys: [null, COMET] }), plain, plain, plain],
    [plain, plain, plain, step({ repeats: 1, decoys: [null, ROCK] }), plain]],
  3: [[step({ decoys: [ROCK] }), step({ repeats: 1, decoys: [null, COMET] }), plain, plain, step({ repeats: 1, decoys: [METEOR, null] })],
    [plain, step({ repeats: 1, decoys: [null, METEOR] }), step({ decoys: [COMET] }), step({ repeats: 1, decoys: [ROCK, COMET] }), plain]],
  4: [[step({ decoys: [METEOR] }), step({ repeats: 1, decoys: [null, ROCK] }), step({ repeats: 1, decoys: [COMET, null] }), plain, step({ decoys: [ROCK] })],
    [step({ repeats: 1, decoys: [null, COMET] }), plain, step({ decoys: [METEOR] }), plain, step({ repeats: 1, decoys: [ROCK, METEOR] })]],
  5: [[step({ repeats: 1, decoys: [COMET, ROCK] }), step({ decoys: [METEOR] }), step({ repeats: 2, late: true, decoys: [null, COMET, METEOR] }), plain, step({ decoys: [ROCK] })],
    [step({ decoys: [COMET] }), step({ repeats: 1, late: true, decoys: [null, METEOR] }), plain, step({ decoys: [ROCK] }), step({ repeats: 2, decoys: [METEOR, null, ROCK] })]],
  6: [[step({ decoys: [ROCK] }), step({ repeats: 1, gap: 0.5, decoys: [null, COMET] }), step({ decoys: [METEOR] }), step({ repeats: 2, late: true, gap: 1.5, decoys: [COMET, ROCK, METEOR] }), plain],
    [step({ repeats: 2, gap: 1.5, decoys: [METEOR, null, COMET] }), step({ decoys: [ROCK] }), plain, step({ repeats: 1, late: true, gap: 0.5, decoys: [COMET, METEOR] }), step({ decoys: [METEOR] })]],
  7: [[step({ repeats: 1, late: true, gap: 0.5, decoys: [ROCK, COMET] }), step({ decoys: [METEOR] }), step({ repeats: 3, gap: 1.5, decoys: [null, METEOR, ROCK, COMET] }), plain, step({ repeats: 2, late: true, decoys: [COMET, ROCK, null] })],
    [step({ decoys: [COMET] }), step({ repeats: 2, late: true, gap: 1.5, decoys: [METEOR, COMET, ROCK] }), plain, step({ repeats: 1, gap: 0.5, decoys: [ROCK, METEOR] }), step({ decoys: [ROCK] })]],
  8: [[step({ repeats: 2, late: true, gap: 0.5, decoys: [COMET, METEOR, ROCK] }), step({ decoys: [ROCK] }), step({ repeats: 1, gap: 0.3, decoys: [METEOR, COMET] }), step({ repeats: 3, late: true, gap: 1.5, decoys: [ROCK, null, COMET, METEOR] }), step({ decoys: [COMET] })],
    [step({ decoys: [METEOR] }), step({ repeats: 3, gap: 0.3, decoys: [COMET, ROCK, METEOR, null] }), step({ repeats: 1, late: true, gap: 1.5, decoys: [null, ROCK] }), step({ decoys: [COMET] }), step({ repeats: 2, late: true, gap: 0.5, decoys: [METEOR, COMET, ROCK] })]],
};

export class RocketGame {
  static id = 'rocket';
  static tags = ['react']; // 새 꼬리표 Tag.REACT (신호에 맞춰 바로 누른다) 를 만들 자리. 스케치는 js/ 를 바꾸지 않으므로 글자로 둔다
  static title = '로켓 사진 찍기';
  // Lv1 은 속임수가 없어 0! 에 찍는 것만 말한다
  static hint(level = 1) {
    return level === 1 ? '3 · 2 · 1 다음에 0!이 나오면<br>바로 로켓을 찍으세요' : '0!이 나오면 바로 로켓을 찍으세요<br>그 전에 무엇이 지나가도 참으세요';
  }
  static levels = LEVELS;
  static maxLevel = LEVELS.length;
  static ROUNDS = ROUNDS;
  // 진짜 게임에서는 0! 에 막대 없이 host.timer 를 건다 (답하는 속도 축). load = 초. 스케치는 막대가 보이므로 쓰지 않는다
  static questionTime = { base: 0, per: 1 };

  // 소개 그림: Lv1 ① 3·2·1 기다리기 → ② 0! + 로켓이면 찍기 · Lv2~ ① 0! + 로켓이면 찍기 → ② '1' 에 혜성이 지나가도 참기
  static diagram(level = 2) {
    const view = (inner) => `<rect x="4" y="8" width="150" height="84" rx="9" fill="#151b38"/><g transform="translate(4 8) scale(0.469)">${inner}</g>`;
    const bubble = (label, isZero) => `<circle cx="30" cy="31" r="15" fill="${isZero ? 'var(--good)' : '#f4f6fb'}"/>` +
      `<text x="30" y="32" font-size="${isZero ? 13 : 16}" font-weight="900" fill="${isZero ? '#fff' : '#151b38'}" text-anchor="middle" dominant-baseline="central">${label}</text>`;
    const shutter = '<circle cx="134" cy="74" r="10.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="134" cy="74" r="8" fill="#fff"/>' +
      '<path d="M129.5 72 h2 l1 -1.6 h3 l1 1.6 h2 v5 h-9 z" fill="#151b38"/>';
    const rocket = `<g transform="translate(150 80) rotate(-11)">${ROCKET}</g>`;
    const again = '<circle cx="30" cy="31" r="18.5" fill="none" stroke="#f4f6fb" stroke-opacity="0.4" stroke-width="3"/>';
    const shoot = { svg: Diagram.svg('0 0 158 100', view(rocket) + bubble('0!', true) + shutter + Diagram.tap(134, 74, 13)), caption: '0!이면 바로 찍기' };
    if (level === 1) return [{ svg: Diagram.svg('0 0 158 100', view('') + bubble('1', false) + shutter), caption: '3 · 2 · 1 기다리기' }, shoot];
    return [
      shoot,
      { svg: Diagram.svg('0 0 158 100', view(`<g transform="translate(196 74) rotate(-12)">${DECOYS.comet.svg}</g>`) + bubble('1', false) + again + shutter +
          '<path d="M120 60 L148 88 M148 60 L120 88" stroke="var(--bad)" stroke-width="5" stroke-linecap="round"/>'), caption: '0! 전에는 무엇이 지나가도 참기' },
    ];
  }

  /** @param {import('../../../js/games/host.js').GameHost} host */
  constructor(host) {
    this.host = host;
    this.spec = RocketGame.levels[host.level - 1];
    const games = GAMES[host.level];
    this.plan = games[Util.randomBelow(games.length)];
    this.answered = 0;
    this.correct = 0;
    this.photos = [];
    this.token = 0; // 문제마다 늘린다. 지난 문제의 박자 예약(host.after)은 이 값이 달라 그냥 지나간다
    this.phase = Phase.SHOW;
  }

  start() {
    const { stage, level } = this.host;
    this.message = Util.element('div', 'stage-msg', '');
    const { body } = Util.frame(stage, `${RocketGame.title} · Lv.${level}`, this.message, 0); // 진행 점 대신 필름 띠
    this.body = body;
    this.body.addEventListener('pointerdown', (event) => {
      if (event.target.closest('.rk-shutter')) this.press();
    });
    // 판 모양이 바뀌어 배치가 달라지면 다시 그린다 (로켓·방울은 지금 상태 그대로)
    this.resizeObserver = new ResizeObserver(() => {
      if (this.state && layoutFor(this.body.clientWidth, this.body.clientHeight) !== this.state.layout) this.render();
    });
    this.resizeObserver.observe(this.body);
    this.ask();
  }

  render() {
    const layout = layoutFor(this.body.clientWidth || 1, this.body.clientHeight || 1);
    this.state = { ...this.state, layout };
    this.board = drawBoard(this.body, { level: this.host.level, ...this.state }, { live: true });
    this.board.querySelector('.rk-flash')?.classList.add('fade');
  }

  ask() {
    if (this.phase === Phase.END) return;
    const token = ++this.token;
    const question = this.plan[this.answered];
    // 로켓 레인: 문제마다 바꾼다 (바로 앞 문제와 같은 레인은 피한다)
    this.lane = this.pickLane(this.lane);
    this.state = { bubble: null, rocket: null, lane: this.lane, decoy: null, photos: this.photos };
    this.decoy = null;
    this.render();
    Util.say(this.message, WATCH, 'look');
    this.phase = Phase.SHOW; // 0! 전에도 누를 수 있다 (그러면 너무 빠름)
    this.host.question({ nth: this.answered + 1, ...question, beat: this.spec.beat, window: this.spec.window }, false);

    // 박자 예약: 3 · 2 · 1 · (되풀이 '1' …) · 0!
    const beatMs = this.spec.beat * 1000;
    const schedule = (delayMs, action) => this.host.after(delayMs, () => token === this.token && action());
    let time = LEAD_MS;
    const steps = [['3', time], ['2', (time += beatMs)], ['1', (time += beatMs), question.decoys[0]]];
    for (let i = 0; i < question.repeats; i++) {
      time += beatMs * (i === 0 && question.late ? 1 + LATE_SHIFT : 1);
      steps.push(['1', time, question.decoys[i + 1]]);
    }
    time += beatMs * (question.repeats ? question.gap : 1);
    for (const [value, when, decoy] of steps) schedule(when, () => this.beat(value, decoy || null, token));
    schedule(time, () => this.launch(token));
  }

  pickLane(avoid) {
    const choices = LANES.map((_, i) => i).filter((lane) => lane !== avoid);
    return choices[Util.randomBelow(choices.length)];
  }

  beat(value, decoy, token) {
    this.state.bubble = value;
    setBubble(this.board, value);
    this.host.sfx(Sfx.COUNT);
    if (decoy) this.flyDecoy(decoy, token);
  }

  // 미끼 하나가 뷰파인더를 휙 지나간다 (DECOY_BEATS 박). 지나가는 동안 누르면 그것이 찍힌다
  flyDecoy(kind, token) {
    const startedAt = this.host.now();
    const durationMs = DECOY_BEATS * this.spec.beat * 1000;
    const lane = this.pickLane(null); // 미끼도 아무 레인으로. 로켓이 곧 쓸 레인과 같을 수도 있다
    this.decoy = { kind, startedAt, durationMs, lane };
    const fly = () => {
      if (token !== this.token || this.decoy?.startedAt !== startedAt) return;
      const progress = (this.host.now() - startedAt) / durationMs;
      if (progress >= 1) {
        this.decoy = null;
        moveDecoy(this.board, null);
        return;
      }
      moveDecoy(this.board, kind, progress, lane);
      requestAnimationFrame(fly);
    };
    fly();
  }

  // 지금 뷰파인더에 있는 미끼 { kind, progress } (없으면 null)
  decoyNow() {
    if (!this.decoy) return null;
    const progress = (this.host.now() - this.decoy.startedAt) / this.decoy.durationMs;
    return progress < 1 ? { kind: this.decoy.kind, progress, lane: this.decoy.lane } : null;
  }

  // 0!: 로켓이 들어오고, 보이는 동안이 누를 때. 다 빠져나가면 늦음.
  // 지나가던 미끼는 지우지 않고 제 길을 마저 간다 (0! 직전 간격이 짧으면 로켓과 함께 보인다. 그때 찍으면 둘 다 든 사진, 맞힌 것)
  launch(token) {
    this.state.bubble = '0!';
    setBubble(this.board, '0!');
    this.host.sfx(Sfx.START);
    this.phase = Phase.INPUT;
    this.openedAt = this.host.now();
    this.host.open();
    const fly = () => {
      if (token !== this.token || this.phase !== Phase.INPUT) return;
      const progress = this.progressNow();
      if (progress >= 1) return this.settle('late', null, this.decoyNow());
      moveRocket(this.board, progress, this.lane);
      requestAnimationFrame(fly);
    };
    fly();
  }

  progressNow() {
    return (this.host.now() - this.openedAt) / (this.spec.window * 1000);
  }

  press() {
    if (this.phase === Phase.SHOW) {
      const decoy = this.decoyNow();
      return decoy ? this.settle('decoy', null, decoy) : this.settle('early');
    }
    if (this.phase !== Phase.INPUT) return;
    const progress = this.progressNow();
    this.settle(progress < 1 ? 'good' : 'late', progress, this.decoyNow());
  }

  // 한 문제를 끝낸다. result = good | early | decoy | late, progress = 찍은 순간 로켓의 자리 (good 일 때),
  // decoy = 찍은 순간 뷰파인더에 있던 미끼 (사진에 그대로 든다. 로켓과 함께 들어도 맞힌 것)
  settle(result, progress = null, decoy = null) {
    this.phase = Phase.WAIT;
    this.token++; // 남은 박자 예약과 움직임을 끊는다
    this.decoy = null;
    const good = result === 'good';
    const rocket = good ? Math.min(progress, 1) : null;
    this.photos = [...this.photos, { rocket, lane: this.lane, decoy, result }];
    this.host.answer({
      correct: good, timedOut: result === 'late', early: result === 'early' || result === 'decoy', decoyInPhoto: decoy?.kind ?? null,
      reactionMs: good ? Math.round(progress * this.spec.window * 1000) : null,
    });
    const pressed = result !== 'late'; // 늦음은 저절로 찍힌 사진 (셔터를 누르지 않았다)
    this.state = { ...this.state, rocket, decoy, photos: this.photos, flash: pressed, pressed };
    this.render();
    this.state = { ...this.state, decoy: null, flash: false, pressed: false };
    const frame = this.board.querySelectorAll('.rk-frame')[this.answered];
    if (good) {
      this.correct++;
      Util.say(this.message, '로켓을 찍었어요', 'good');
      this.host.award(pointsPer(this.host, ROUNDS), frame);
      this.host.sfx(Sfx.GOOD);
    } else {
      const why = { early: '너무 빨랐어요', decoy: `로켓이 아니에요 · ${DECOYS[decoy?.kind]?.name}`, late: '늦었어요' };
      Util.say(this.message, why[result], 'bad');
      this.host.sfx(Sfx.BAD);
    }
    this.answered++;
    this.host.after(good ? NEXT_RIGHT_MS : NEXT_WRONG_MS, () => (this.answered >= ROUNDS ? this.finish() : this.ask()));
  }

  finish() {
    this.phase = Phase.END;
    this.resizeObserver.disconnect();
    this.host.done(this.result());
  }

  result() {
    return resultOf(this.correct, ROUNDS);
  }

  // 점수는 맞힐 때마다 바로 주므로 중단될 때 따로 줄 것이 없다
  abort() {
    this.phase = Phase.END;
    this.token++;
    this.resizeObserver?.disconnect();
    return abortedResult(this.correct, this.answered);
  }
}

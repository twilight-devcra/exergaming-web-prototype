// 로켓 사진 찍기
// 뷰파인더의 신호 방울이 3 · 2 · 1 을 빠른 박자로 센다. 0! 이 나오면 로켓이 날아 들어오고, 로켓이 보이는 동안 셔터를 누르면 로켓 사진이 찍힌다.
// 미끼(Lv2~): 1 다음 박자에 0! 대신 '1' 이 한 번 더 나온다 (카운트가 멈칫한다). 박자에 맞춰 준비한 누르기를 참아야 한다.
// '1' 박자에는 혜성 · 별똥별 · 소행성이 휙 지나가기도 한다. 그래서 '뭔가 날아 들어왔다' 만으로는 0! 이 아니다.
// 로켓도 미끼도 문제마다 여섯 레인 가운데 하나로 지나가 (rocket-sky.js), 들어오는 쪽만 보고 로켓을 알 수 없다.
// 0! 전에 누르면 빈 사진 (너무 빠름) 또는 미끼 사진 (로켓이 아니에요), 로켓이 다 빠져나갈 때까지 안 누르면 저절로 빈 사진 (늦음). 모두 틀린 것.
// 로켓이 보이는 동안 = 누를 때: 그래서 로켓이 반만 걸린 사진도 맞힌 것이고, 틀린 사진에는 로켓이 조금도 없다.
// 지나가던 미끼는 0! 에도 지우지 않는다: 0! 직전 간격이 짧으면 로켓과 함께 보이고, 그때 찍으면 둘 다 든 사진 (맞힌 것).
// 한 판에 문제 5개. 필름 띠 5칸이 진행 표시를 겸한다. 제한 시간 막대는 없다 (막대가 0! 과 함께 나타나면 그것이 신호가 된다):
// 누를 수 있는 시간은 host.limit 로 알려 답하는 속도에만 쓴다.
// 설계와 검토 기록: docs/games/drafts/rocket.md
//   beat        — 3·2·1 한 박자 (초)
//   window      — 로켓이 뷰파인더를 가로지르는 시간 = 누를 수 있는 시간 (초). Lv3 1초에서 Lv8 0.35초까지 같은 비율로 준다
//   stalls      — 한 판 5문제 가운데 '1' 이 되풀이되는 문제 수 (소수 부분은 그 확률로 하나 더)
//   repeats     — 되풀이 문제에서 '1' 을 더 보이는 횟수의 끝 (1 ~ 이 값 가운데 무작위)
//   late        — 첫 되풀이가 박자보다 0.3 박 늦게 나올 확률
//   gapMin      — 마지막 '1' 에서 0! 까지의 가장 짧은 간격 (박, 되풀이 문제만)
//   gapMax      — 가장 긴 간격 (박)
//   decoyOne    — 진짜 '1' 박자에 미끼가 지나갈 확률
//   decoyRepeat — 되풀이 '1' 박자마다 미끼가 지나갈 확률
import { Util } from '../config.js';
import { Diagram } from '../diagram.js';
import { Sfx } from '../sfx.js';
import { Tag } from './tags.js';
import { Phase, pointsPer, resultOf, abortedResult } from './kit.js';
import { DECOYS, ROCKET_SVG, VIEW_WIDTH, VIEW_HEIGHT, makeGame, sceneMarkup, transformOf } from './rocket-sky.js';

const LEAD_MS = 350;        // 문제를 띄운 뒤 '3' 까지
const LATE_SHIFT = 0.3;     // 늦은 되풀이: 박자에서 이만큼(박) 늦게
const DECOY_BEATS = 0.85;   // 미끼가 뷰파인더를 지나가는 시간 (박)
const NEXT_RIGHT_MS = 600;  // 사진이 필름 띠에 든 뒤 다음 문제까지 (맞혔을 때)
const NEXT_WRONG_MS = 900;  // 틀렸을 때 (안내 문구를 읽을 여유)
const TABLET_SIZE = [706, 326]; // 태블릿 설계 크기 (필름 띠 + 뷰파인더, --u = 1px). style.css 의 .rk-wrap 와 맞춘다
const PHONE_SIZE = [330, 380];  // 휴대폰 설계 크기 (뷰파인더 · 필름 띠 · 셔터)
const TABLET_MAX_SCALE = 1.35;  // 넓은 판에서 키울 수 있는 끝
const WATCH = '0!에 로켓을 찍으세요';
const BADGE = { good: '✓', early: '✕', decoy: '✕', late: '✕' };
const CAMERA_ICON = '<svg class="rk-cam" viewBox="0 0 48 40"><path d="M4 13 Q4 9 8 9 H15 L19 4 H29 L33 9 H40 Q44 9 44 13 V32 Q44 36 40 36 H8 Q4 36 4 32 Z" fill="currentColor"/>' +
  '<circle cx="24" cy="22" r="9" fill="var(--rk-lens)"/><circle cx="24" cy="22" r="5" fill="currentColor"/></svg>';
const sceneSvg = (scene, className) => `<svg class="${className}" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" preserveAspectRatio="xMidYMid slice">${sceneMarkup(scene)}</svg>`;

export class RocketGame {
  static id = 'rocket';
  static tags = [Tag.REACT];
  static title = '로켓 사진 찍기';
  // Lv1 은 속임수가 없어 0! 에 찍는 것만 말한다
  static hint(level = 1) {
    return level === 1 ? '3 · 2 · 1 다음에 0!이 나오면<br>바로 로켓을 찍으세요' : '0!이 나오면 바로 로켓을 찍으세요<br>그 전에 무엇이 지나가도 참으세요';
  }
  static levels = [
    // 속임수 없음: 0! 에 찍는 것만 익힌다
    { beat: 0.7, window: 1.5, stalls: 0, repeats: 0, late: 0, gapMin: 1, gapMax: 1, decoyOne: 0, decoyRepeat: 0 },
    // 되풀이 '1' 이 한 번 (첫 문제는 아님). 미끼는 되풀이에만
    { beat: 0.6, window: 1.25, stalls: 1, repeats: 1, late: 0, gapMin: 1, gapMax: 1, decoyOne: 0, decoyRepeat: 1 },
    { beat: 0.5, window: 1.0, stalls: 2, repeats: 1, late: 0, gapMin: 1, gapMax: 1, decoyOne: 0.4, decoyRepeat: 0.6 },
    // Lv4 부터 누를 수 있는 시간이 준다 (약 0.81 배씩)
    { beat: 0.48, window: 0.81, stalls: 2, repeats: 1, late: 0, gapMin: 1, gapMax: 1, decoyOne: 0.5, decoyRepeat: 0.6 },
    // 되풀이가 두 번까지, 늦게도 나온다
    { beat: 0.45, window: 0.66, stalls: 2, repeats: 2, late: 0.5, gapMin: 1, gapMax: 1, decoyOne: 0.7, decoyRepeat: 0.8 },
    // 마지막 '1' 에서 0! 까지의 간격이 흔들린다
    { beat: 0.43, window: 0.53, stalls: 2, repeats: 2, late: 0.5, gapMin: 0.5, gapMax: 1.5, decoyOne: 0.75, decoyRepeat: 0.8 },
    { beat: 0.42, window: 0.43, stalls: 2.5, repeats: 3, late: 0.5, gapMin: 0.5, gapMax: 1.5, decoyOne: 0.8, decoyRepeat: 0.8 },
    { beat: 0.4, window: 0.35, stalls: 3, repeats: 3, late: 0.5, gapMin: 0.3, gapMax: 1.5, decoyOne: 0.9, decoyRepeat: 0.9 },
  ];
  static maxLevel = RocketGame.levels.length;
  static ROUNDS = 5;

  // 소개 그림: Lv1 ① 3·2·1 기다리기 → ② 0!이면 바로 찍기 · Lv2~ ① 0!이면 바로 찍기 → ② '1' 에 혜성이 지나가도 참기
  static diagram(level = 2) {
    const view = (inner) => `<rect x="4" y="8" width="150" height="84" rx="9" fill="#151b38"/><g transform="translate(4 8) scale(0.469)">${inner}</g>`;
    const bubble = (label, isZero) => `<circle cx="30" cy="31" r="15" fill="${isZero ? 'var(--good)' : '#f4f6fb'}"/>` +
      `<text x="30" y="32" font-size="${isZero ? 13 : 16}" font-weight="900" fill="${isZero ? '#fff' : '#151b38'}" text-anchor="middle" dominant-baseline="central">${label}</text>`;
    const shutter = '<circle cx="134" cy="74" r="10.5" fill="none" stroke="#fff" stroke-width="2"/><circle cx="134" cy="74" r="8" fill="#fff"/>' +
      '<path d="M129.5 72 h2 l1 -1.6 h3 l1 1.6 h2 v5 h-9 z" fill="#151b38"/>';
    const rocket = `<g transform="translate(150 80) rotate(-11)">${ROCKET_SVG}</g>`;
    const again = '<circle cx="30" cy="31" r="18.5" fill="none" stroke="#f4f6fb" stroke-opacity="0.4" stroke-width="3"/>';
    const shoot = { svg: Diagram.svg('0 0 158 100', view(rocket) + bubble('0!', true) + shutter + Diagram.tap(134, 74, 13)), caption: '0!이면 바로 찍기' };
    if (level === 1) return [{ svg: Diagram.svg('0 0 158 100', view('') + bubble('1', false) + shutter), caption: '3 · 2 · 1 기다리기' }, shoot];
    return [
      shoot,
      { svg: Diagram.svg('0 0 158 100', view(`<g transform="translate(196 74) rotate(-12)">${DECOYS.comet.svg}</g>`) + bubble('1', false) + again + shutter +
          '<path d="M120 60 L148 88 M148 60 L120 88" stroke="var(--bad)" stroke-width="5" stroke-linecap="round"/>'), caption: '0! 전에는 무엇이 지나가도 참기' },
    ];
  }

  /** @param {import('./host.js').GameHost} host */
  constructor(host) {
    this.host = host;
    this.spec = RocketGame.levels[host.level - 1];
    this.plan = makeGame(this.spec, RocketGame.ROUNDS);
    this.answered = 0;
    this.correct = 0;
    this.photos = [];
    this.token = 0; // 문제마다 늘린다. 지난 문제의 박자 예약(host.after)과 움직임은 이 값이 달라 그냥 지나간다
    this.decoy = null;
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
    // 판 모양이 바뀌면 배치(태블릿/휴대폰)를 다시 고르고 크기를 맞춘다
    this.resizeObserver = new ResizeObserver(() => {
      if (!this.wrap) return;
      if (this.layoutName() !== this.layout) this.render();
      else this.fit();
    });
    this.resizeObserver.observe(this.body);
    this.ask();
  }

  layoutName() {
    return this.body.clientHeight > this.body.clientWidth ? 'phone' : 'tablet';
  }

  ask() {
    if (this.phase === Phase.END) return;
    const token = ++this.token;
    const question = this.plan[this.answered];
    this.lane = question.lane;
    this.decoy = null;
    this.bubble = null;
    this.render();
    Util.say(this.message, WATCH, 'look');
    this.phase = Phase.SHOW; // 0! 전에도 누를 수 있다 (그러면 너무 빠름)
    this.host.question({
      nth: this.answered + 1, repeats: question.repeats, late: question.late, gap: question.gap,
      decoys: question.decoys, decoyLanes: question.decoyLanes, lane: question.lane, beat: this.spec.beat, window: this.spec.window,
    }, false);

    // 박자 예약: 3 · 2 · 1 · (되풀이 '1' …) · 0!
    const beatMs = this.spec.beat * 1000;
    const schedule = (delayMs, action) => this.host.after(delayMs, () => token === this.token && action());
    let time = LEAD_MS;
    const steps = [['3', time, null], ['2', (time += beatMs), null], ['1', (time += beatMs), 0]];
    for (let i = 0; i < question.repeats; i++) {
      time += beatMs * (i === 0 && question.late ? 1 + LATE_SHIFT : 1);
      steps.push(['1', time, i + 1]);
    }
    time += beatMs * (question.repeats ? question.gap : 1);
    for (const [value, when, decoyIndex] of steps) {
      const kind = decoyIndex == null ? null : question.decoys[decoyIndex];
      schedule(when, () => this.beat(value, kind && { kind, lane: question.decoyLanes[decoyIndex] }, token));
    }
    schedule(time, () => this.launch(token));
  }

  // ---------- 그리기 ----------
  // 판을 새로 그린다. flash = 방금 셔터를 눌렀다 (뷰파인더가 번쩍인다)
  render({ flash = false } = {}) {
    this.layout = this.layoutName();
    const phone = this.layout === 'phone';
    this.wrap = Util.element('div', `rk-wrap ${this.layout}`);
    const view = Util.element('div', 'rk-view',
      `<svg class="rk-scene" viewBox="0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}" preserveAspectRatio="xMidYMid slice">${sceneMarkup()}` +
      `<g class="rk-decoy-live" style="display:none"></g><g class="rk-live" style="display:none">${ROCKET_SVG}</g></svg>` +
      (flash ? '<div class="rk-flash"></div>' : ''));
    view.append(this.bubbleElement(this.bubble ?? null, false));
    const shutter = Util.element('button', `rk-shutter${flash ? ' pressed' : ''}`, `<i>${CAMERA_ICON}</i>`);
    shutter.setAttribute('aria-label', '찍기');
    if (phone) this.wrap.append(view, this.strip(), shutter);
    else {
      view.append(shutter);
      this.wrap.append(this.strip(), view);
    }
    this.body.replaceChildren(this.wrap);
    if (flash) requestAnimationFrame(() => this.wrap.querySelector('.rk-flash')?.classList.add('fade'));
    this.fit();
  }

  // 설계 크기(--u = 1px)를 판 자리에 맞게 늘이거나 줄인다. 휴대폰은 키우지 않는다
  fit() {
    const [designWidth, designHeight] = this.layout === 'phone' ? PHONE_SIZE : TABLET_SIZE;
    const most = this.layout === 'phone' ? 1 : TABLET_MAX_SCALE;
    const scale = Math.min(most, this.body.clientWidth / designWidth, this.body.clientHeight / designHeight);
    if (scale > 0) this.wrap.style.setProperty('--u', `${scale.toFixed(3)}px`);
  }

  bubbleElement(value, pop) {
    const className = ['rk-bubble', value == null && 'idle', value === '0!' && 'go', pop && 'pop'].filter(Boolean).join(' ');
    return Util.element('div', className, value != null ? `<b>${value}</b>` : '');
  }

  // 필름 띠 5칸: 찍은 사진(작은 뷰파인더 그림 + ✓/✕) · 지금 문제 칸 · 빈 칸
  strip() {
    const box = Util.element('div', 'rk-strip');
    for (let i = 0; i < RocketGame.ROUNDS; i++) {
      const photo = this.photos[i];
      const state = photo ? (photo.result === 'good' ? 'good' : 'bad') : i === this.answered ? 'cur' : '';
      const frame = Util.element('div', `rk-frame ${state}`.trim());
      if (photo) frame.innerHTML = `${sceneSvg(photo.scene, 'rk-thumb')}<span class="rk-badge">${BADGE[photo.result]}</span>`;
      box.append(frame);
    }
    return box;
  }

  // ---------- 진행 ----------
  // 박자마다 신호 방울을 새로 넣어 톡 튀어 나오게 한다 (같은 '1' 이 되풀이되어도 새 박자임이 보인다)
  beat(value, decoy, token) {
    this.bubble = value;
    this.wrap.querySelector('.rk-bubble').replaceWith(this.bubbleElement(value, true));
    this.host.sfx(Sfx.COUNT);
    if (decoy) this.flyDecoy(decoy, token);
  }

  // 미끼 하나가 뷰파인더를 휙 지나간다 (DECOY_BEATS 박). 지나가는 동안 누르면 그것이 찍힌다
  flyDecoy({ kind, lane }, token) {
    const startedAt = this.host.now();
    const durationMs = DECOY_BEATS * this.spec.beat * 1000;
    this.decoy = { kind, lane, startedAt, durationMs };
    const element = this.wrap.querySelector('.rk-decoy-live');
    element.innerHTML = DECOYS[kind].svg;
    const fly = () => {
      if (token !== this.token || this.decoy?.startedAt !== startedAt) return;
      const live = this.wrap.querySelector('.rk-decoy-live'); // 판을 다시 그렸을 수 있다
      const progress = (this.host.now() - startedAt) / durationMs;
      if (progress >= 1) {
        this.decoy = null;
        live.style.display = 'none';
        return;
      }
      if (!live.firstChild) live.innerHTML = DECOYS[kind].svg;
      live.style.display = '';
      live.setAttribute('transform', transformOf(kind, lane, progress));
      requestAnimationFrame(fly);
    };
    fly();
  }

  // 지금 뷰파인더에 있는 미끼 { kind, lane, progress } (없으면 null)
  decoyNow() {
    if (!this.decoy) return null;
    const progress = (this.host.now() - this.decoy.startedAt) / this.decoy.durationMs;
    return progress < 1 ? { kind: this.decoy.kind, lane: this.decoy.lane, progress } : null;
  }

  // 0!: 로켓이 들어오고, 보이는 동안이 누를 때. 다 빠져나가면 늦음 (지나가던 미끼는 제 길을 마저 간다)
  launch(token) {
    this.bubble = '0!';
    this.wrap.querySelector('.rk-bubble').replaceWith(this.bubbleElement('0!', true));
    this.host.sfx(Sfx.START);
    this.phase = Phase.INPUT;
    this.openedAt = this.host.now();
    this.host.open();
    this.host.limit(this.spec.window);
    const fly = () => {
      if (token !== this.token || this.phase !== Phase.INPUT) return;
      const progress = this.progressNow();
      if (progress >= 1) return this.settle('late', null, this.decoyNow());
      const rocket = this.wrap.querySelector('.rk-live');
      rocket.style.display = '';
      rocket.setAttribute('transform', transformOf('rocket', this.lane, progress));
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
    const scene = { rocket: good ? { lane: this.lane, progress: Math.min(progress, 1) } : null, decoy };
    this.photos.push({ scene, result });
    // 다시 보기용으로 찍힌 사진의 svg 를 함께 남긴다 (1KB 안팎)
    this.host.answer({
      correct: good, timedOut: result === 'late', early: result === 'early' || result === 'decoy', result,
      decoyInPhoto: decoy?.kind ?? null, rocketAt: scene.rocket ? Math.round(scene.rocket.progress * 100) / 100 : null,
      photo: sceneSvg(scene, 'photo'),
    });
    this.bubble = null;
    this.render({ flash: result !== 'late' }); // 늦음은 저절로 찍힌 사진 (셔터를 누르지 않았다)
    const frame = this.wrap.querySelectorAll('.rk-frame')[this.answered];
    if (good) {
      this.correct++;
      Util.say(this.message, '로켓을 찍었어요', 'good');
      this.host.award(pointsPer(this.host, RocketGame.ROUNDS), frame);
      this.host.sfx(Sfx.GOOD);
    } else {
      const why = { early: '너무 빨랐어요', decoy: `로켓이 아니에요 · ${DECOYS[decoy?.kind]?.name}`, late: '늦었어요' };
      Util.say(this.message, why[result], 'bad');
      this.host.sfx(Sfx.BAD);
    }
    this.answered++;
    this.host.after(good ? NEXT_RIGHT_MS : NEXT_WRONG_MS, () => (this.answered >= RocketGame.ROUNDS ? this.finish() : this.ask()));
  }

  finish() {
    this.phase = Phase.END;
    this.resizeObserver.disconnect();
    this.host.done(this.result());
  }

  result() {
    return resultOf(this.correct, RocketGame.ROUNDS);
  }

  // 점수는 맞힐 때마다 바로 주므로 중단될 때 따로 줄 것이 없다
  abort() {
    this.phase = Phase.END;
    this.token++;
    this.resizeObserver?.disconnect();
    return abortedResult(this.correct, this.answered);
  }
}

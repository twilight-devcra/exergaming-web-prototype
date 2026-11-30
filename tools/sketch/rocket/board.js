// 로켓 사진 찍기 — 판 그리기 (스케치). 설계: docs/games/drafts/rocket.md
// 한 상태(state)를 받아 판 하나를 그린다. 목업(index.html)은 손으로 쓴 상태를, 눌러 보는 스케치(rocket-game.js)는 진행 중인 상태를 넘긴다.
// 눌러 보는 스케치는 판을 문제마다 다시 그리고, 그 사이의 박자·로켓 움직임은 setBubble · moveRocket 으로 바꾼다.
//
// state
//   level
//   layout: 'tablet' | 'phone'   (layoutFor 가 판 모양으로 고른다)
//       tablet — 필름 띠(세로) | 뷰파인더. 신호 방울은 뷰파인더 왼쪽 위, 셔터는 오른쪽 아래 (둘 다 뷰파인더 안)
//       phone  — 뷰파인더(신호 방울 안) · 필름 띠 · 둥근 셔터를 위에서 아래로. --u 의 배수로 그리고 판에 맞춰 줄인다
//   bubble: '3' | '2' | '1' | '0!' | null   — 신호. 미끼는 '1' 이 한 번 더 나오는 것 (카운트가 1 에서 멈칫한다)
//   again: 1, 2 …        — 목업 설명용: 이 '1' 이 되풀이라는 표시 (고리). 눌러 보기에서는 박자마다 방울이 다시 톡 튀어 나온다
//   rocket: 0~1 | null   — 로켓이 뷰파인더를 가로지른 정도. 0 = 0! 순간 (코끝이 이미 보인다), 1 = 마지막 조각이 막 빠져나감
//   lane: 0~5            — 로켓의 레인 (LANES)
//   decoy: { kind: 'comet' | 'meteor' | 'asteroid', progress: 0~1, lane } | null — '1' 박자에 휙 지나가는 것 (자연의 것만. 비행 물체처럼 보이는 것은 쓰지 않는다)
//   photos: [{ rocket: 0~1 | null, lane, decoy, result: 'good' | 'early' | 'decoy' | 'late' }] — 필름 띠 (5칸)
//   flash: true          — 막 찍은 순간
//   pressed: true        — 셔터가 눌린 모습
export const ROUNDS = 5;

const element = (tag, cls, html = '') => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  node.innerHTML = html;
  return node;
};

// 판 모양으로 배치를 고른다: 높이가 너비보다 크면 휴대폰
export const layoutFor = (width, height) => (height > width ? 'phone' : 'tablet');

// ---------- 그림 (320×180 뷰파인더 좌표, 납작한 단색) ----------
export const ROCKET = `<g class="rk-rocket">
  <path d="M-30 0 L-46 -6 L-46 6 Z" fill="#ff9f43"/>
  <path d="M-24 -9 L-36 -20 L-14 -9 Z M-24 9 L-36 20 L-14 9 Z" fill="#ff6b6b"/>
  <path d="M-30 -9 H12 Q30 -9 38 0 Q30 9 12 9 H-30 Z" fill="#f4f6fb"/>
  <circle cx="6" cy="0" r="4.5" fill="#1b2140"/></g>`;
// ---------- 지나가는 길 (레인) ----------
// 로켓도 미끼도 문제마다 아래 레인 가운데 하나로 지나간다. 들어오는 쪽만 보고 '로켓이다' 를 알 수 없게.
// 레인은 뷰파인더를 가로지르는 직선(from → toward). 신호 방울(왼쪽 위)과 태블릿 셔터(오른쪽 아래) 자리는 되도록 비켜 간다.
export const LANES = [
  { from: [0, 132], toward: [320, 40] },    // 왼쪽 아래 → 오른쪽 위
  { from: [320, 104], toward: [0, 126] },   // 오른쪽 → 왼쪽
  { from: [176, 180], toward: [206, 0] },   // 아래 → 위
  { from: [306, 0], toward: [36, 180] },    // 오른쪽 위 → 왼쪽 아래
  { from: [136, 0], toward: [112, 180] },   // 위 → 아래
  { from: [0, 104], toward: [320, 92] },    // 왼쪽 → 오른쪽
];

// 그림의 테두리 점 (앞 = +x). 들어오고 나가는 때를 이 점들로 셈한다
const circlePoints = (radius, count = 12) => Array.from({ length: count }, (_, i) => [radius * Math.cos((i / count) * 2 * Math.PI), radius * Math.sin((i / count) * 2 * Math.PI)]);
const OUTLINES = {
  rocket: [[-46, -6], [-46, 6], [-36, -20], [-36, 20], [-24, -9], [-24, 9], [-14, -9], [-14, 9], [-30, -9], [-30, 9], [12, -9], [12, 9], [30, -7], [30, 7], [38, 0]],
  comet: [...circlePoints(10), [-74, -3], [-74, 3], [-40, -6], [-40, 6]],
  meteor: [...circlePoints(4.5, 8), [-70, -1], [-70, 1], [-35, -2], [-35, 2]],
  asteroid: circlePoints(13), // 굴러가므로 돌 안쪽에 드는 원으로 잡는다 (이 원이 보이면 돌도 꼭 보인다)
};
// 0~1 의 시작에 얼마나 들어와 있나 (레인 방향으로의 거리). 로켓은 0! 순간 코끝이 이미 보이게
const SHOWN_AT_START = { rocket: 18, comet: 3, meteor: 3, asteroid: 4 };

// 한 그림이 한 레인을 지날 때: 보이기 시작하는 t 와 다 빠져나가는 t (t = from 에서 레인 방향으로 간 거리)
const flights = new Map();
export function flightOf(kind, lane) {
  const key = `${kind}:${lane}`;
  if (flights.has(key)) return flights.get(key);
  const { from, toward } = LANES[lane];
  const length = Math.hypot(toward[0] - from[0], toward[1] - from[1]);
  const dirX = (toward[0] - from[0]) / length;
  const dirY = (toward[1] - from[1]) / length;
  const angle = Math.atan2(dirY, dirX);
  let enter = Infinity;
  let leave = -Infinity;
  for (const [localX, localY] of OUTLINES[kind]) {
    // 점의 자리 = from + 돌린 점 + 방향 × t. x · y 마다 화면 안에 드는 t 구간을 겹친다
    const pointX = from[0] + localX * Math.cos(angle) - localY * Math.sin(angle);
    const pointY = from[1] + localX * Math.sin(angle) + localY * Math.cos(angle);
    let low = -Infinity;
    let high = Infinity;
    for (const [position, direction, size] of [[pointX, dirX, 320], [pointY, dirY, 180]]) {
      if (Math.abs(direction) < 1e-9) {
        if (position < 0 || position > size) { low = Infinity; break; }
        continue;
      }
      const first = (0 - position) / direction;
      const second = (size - position) / direction;
      low = Math.max(low, Math.min(first, second));
      high = Math.min(high, Math.max(first, second));
    }
    if (low < high) {
      enter = Math.min(enter, low);
      leave = Math.max(leave, high);
    }
  }
  // 0 에서 SHOWN_AT_START 만큼 들어와 있고, 1 에서 마지막 점이 막 나가려 한다 (0.5 남김). 그 뒤로는 아무것도 안 보인다
  const flight = { from, dirX, dirY, degrees: (angle * 180) / Math.PI, start: enter + SHOWN_AT_START[kind], end: leave - 0.5 };
  flights.set(key, flight);
  return flight;
}

const SPIN = { asteroid: -200 }; // 지나가는 동안 도는 각도
function transformOf(kind, lane, progress) {
  const { from, dirX, dirY, degrees, start, end } = flightOf(kind, lane);
  const distance = start + progress * (end - start);
  const x = from[0] + dirX * distance;
  const y = from[1] + dirY * distance;
  return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(degrees + (SPIN[kind] || 0) * progress).toFixed(1)})`;
}

// 미끼: '1' 박자에 휙 지나가는 자연의 것 (혜성 · 별똥별 · 소행성). 로켓과 헷갈릴 비행 물체(위성 · UFO · 비행기)는 쓰지 않는다
export const DECOYS = {
  comet: {
    name: '혜성',
    svg: `<g><path d="M-8 -9 L-74 -3 L-74 3 L-8 9 Z" fill="#bfe3ff" opacity="0.45"/><path d="M-6 -5 L-44 -1.5 L-44 1.5 L-6 5 Z" fill="#e6f4ff" opacity="0.8"/>
      <circle r="10" fill="#e6f4ff"/></g>`,
  },
  meteor: {
    name: '별똥별',
    svg: '<g><path d="M0 -2.5 L-70 -1 L-70 1 L0 2.5 Z" fill="#fff6c9" opacity="0.7"/><circle r="4.5" fill="#fffbe6"/></g>',
  },
  asteroid: {
    name: '소행성',
    svg: `<g><path d="M-16 -4 Q-14 -15 -3 -16 Q10 -18 15 -7 Q19 4 11 12 Q2 18 -8 14 Q-18 9 -16 -4 Z" fill="#8d8a99"/>
      <circle cx="-5" cy="-5" r="4" fill="#6e6b7a"/><circle cx="6" cy="6" r="3" fill="#6e6b7a"/><circle cx="7" cy="-8" r="2" fill="#6e6b7a"/></g>`,
  },
};
const decoyMarkup = (decoy, live) => {
  if (!decoy && !live) return '';
  if (!decoy) return '<g class="rk-decoy-live" style="display:none"></g>';
  return `<g class="rk-decoy-live" data-kind="${decoy.kind}" transform="${transformOf(decoy.kind, decoy.lane ?? 3, decoy.progress)}">${DECOYS[decoy.kind].svg}</g>`;
};

// 별: 몇 개만, 늘 같은 자리
const STARS = (() => {
  let seed = 11;
  const random = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 22 }, () => ({ x: random() * 320, y: random() * 180, radius: 0.7 + random() * 0.8 }));
})();
const STARFIELD = STARS.map((star) => `<circle cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${star.radius.toFixed(2)}" fill="#fff" opacity="0.5"/>`).join('');

// rocket = 0~1 이면 그 자리에 로켓, null 이면 빈 하늘. live 면 로켓 자리를 늘 두고 moveRocket 으로 옮긴다
export function sceneSvg({ rocket = null, lane = 0, decoy = null } = {}, cls = 'rk-scene', live = false) {
  const hasRocket = rocket != null;
  const rocketMarkup = live || hasRocket
    ? `<g class="rk-live" transform="${transformOf('rocket', lane, hasRocket ? rocket : 0)}"${hasRocket ? '' : ' style="display:none"'}>${ROCKET}</g>` : '';
  return `<svg class="${cls}" viewBox="0 0 320 180" preserveAspectRatio="xMidYMid slice"><rect width="320" height="180" fill="#151b38"/>${STARFIELD}${decoyMarkup(decoy, live)}${rocketMarkup}</svg>`;
}

function bubble(state, pop = false) {
  const value = state.bubble;
  const cls = ['rk-bubble', value == null && 'idle', value === '0!' && 'go', state.again && 'again', pop && 'pop'].filter(Boolean).join(' ');
  return element('div', cls, value != null ? `<b>${value}</b>` : '');
}

// 셔터: 카메라 앱처럼 고리 + 원, 그 안에 카메라 그림
const CAMERA_ICON = '<svg class="rk-cam" viewBox="0 0 48 40"><path d="M4 13 Q4 9 8 9 H15 L19 4 H29 L33 9 H40 Q44 9 44 13 V32 Q44 36 40 36 H8 Q4 36 4 32 Z" fill="currentColor"/><circle cx="24" cy="22" r="9" fill="var(--rk-lens)"/><circle cx="24" cy="22" r="5" fill="currentColor"/></svg>';
const shutter = (state) => element('button', `rk-shutter${state.pressed ? ' pressed' : ''}`, `<i>${CAMERA_ICON}</i>`);

function viewfinder(state, withShutter, live) {
  const box = element('div', 'rk-view', `${sceneSvg(state, 'rk-scene', live)}${state.flash ? '<div class="rk-flash"></div>' : ''}`);
  box.append(bubble(state));
  if (withShutter) box.append(shutter(state));
  return box;
}

const BADGE = { good: '✓', early: '✕', decoy: '✕', late: '✕' };
function strip(state) {
  const box = element('div', 'rk-strip');
  const photos = state.photos || [];
  for (let i = 0; i < ROUNDS; i++) {
    const photo = photos[i];
    const frame = element('div', `rk-frame${photo ? ` ${photo.result === 'good' ? 'good' : 'bad'}` : ''}${!photo && i === photos.length ? ' cur' : ''}`);
    if (photo) frame.innerHTML = `${sceneSvg(photo, 'rk-thumb')}<span class="rk-badge">${BADGE[photo.result]}</span>`;
    box.append(frame);
  }
  return box;
}

// live = 눌러 보는 스케치: 로켓 자리를 늘 두어 moveRocket 으로 옮길 수 있게
export function drawBoard(body, state, { live = false } = {}) {
  const layout = state.layout || 'tablet';
  const wrap = element('div', `rk-wrap ${layout}`);
  if (layout === 'phone') wrap.append(viewfinder(state, false, live), strip(state), shutter(state));
  else wrap.append(strip(state), viewfinder(state, true, live));
  body.replaceChildren(wrap);
  body.skFit?.disconnect();
  if (layout === 'phone') fitPhone(body, wrap);
  return wrap;
}

// 박자마다: 신호 방울을 새로 넣어 톡 튀어 나오게 한다 (같은 '1' 이 되풀이되어도 새 박자임이 보인다)
export function setBubble(wrap, value) {
  wrap.querySelector('.rk-bubble').replaceWith(bubble({ bubble: value }, true));
}

// 로켓을 lane 레인의 progress(0~1) 자리로. null 이면 숨긴다
export function moveRocket(wrap, progress, lane = 0) {
  const rocket = wrap.querySelector('.rk-view .rk-live');
  if (!rocket) return;
  rocket.style.display = progress == null ? 'none' : '';
  if (progress != null) rocket.setAttribute('transform', transformOf('rocket', lane, progress));
}

// 미끼를 kind 로 lane 레인의 progress(0~1) 자리에. kind 가 null 이면 숨긴다
export function moveDecoy(wrap, kind, progress, lane = 3) {
  const decoy = wrap.querySelector('.rk-view .rk-decoy-live');
  if (!decoy) return;
  decoy.style.display = kind ? '' : 'none';
  if (!kind) return;
  if (decoy.dataset.kind !== kind) {
    decoy.dataset.kind = kind;
    decoy.innerHTML = DECOYS[kind].svg;
  }
  decoy.setAttribute('transform', transformOf(kind, lane, progress));
}

// 휴대폰: 설계 크기(--u = 1px)로 놓고 재어 판 자리에 들어가게 --u 를 줄인다. 키우지는 않는다 (safe/board.js 와 같다)
function fitPhone(body, wrap) {
  const fit = () => {
    wrap.style.setProperty('--u', '1px');
    const scale = Math.min(1, body.clientWidth / wrap.offsetWidth, body.clientHeight / wrap.offsetHeight);
    wrap.style.setProperty('--u', `${scale}px`);
  };
  body.skFit = new ResizeObserver(fit);
  body.skFit.observe(body);
  document.fonts?.ready.then(fit);
  fit();
}

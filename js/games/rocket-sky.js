// 로켓 사진 찍기 (rocket.js) 의 그림 · 지나가는 길 · 문제 만들기. 화면(DOM)을 쓰지 않아 Node 에서도 돌린다 (tools/rocket-check.js).
// 뷰파인더는 320×180 좌표. 로켓과 미끼(혜성 · 별똥별 · 소행성)는 문제마다 레인(LANES) 하나를 골라 가로지른다.
// 한 번 지나가는 동안(progress 0 → 1)과 화면에 보이는 동안이 같다 (flightOf):
//   0 = 막 들어와 일부가 보인다 (로켓은 코끝이 18 만큼 들어와 있다) · 1 = 마지막 조각이 막 빠져나간다.
// 그래서 로켓이 지나가는 동안 찍은 사진에는 로켓이 조금이라도 꼭 들고, 그 밖에 찍은 사진에는 조금도 들지 않는다.
// 설계와 검토 기록: docs/games/drafts/rocket.md

export const VIEW_WIDTH = 320;
export const VIEW_HEIGHT = 180;

// ---------- 그림 (앞 = +x, 납작한 단색) ----------
export const ROCKET_SVG = `<g class="rk-rocket">
  <path d="M-30 0 L-46 -6 L-46 6 Z" fill="#ff9f43"/>
  <path d="M-24 -9 L-36 -20 L-14 -9 Z M-24 9 L-36 20 L-14 9 Z" fill="#ff6b6b"/>
  <path d="M-30 -9 H12 Q30 -9 38 0 Q30 9 12 9 H-30 Z" fill="#f4f6fb"/>
  <circle cx="6" cy="0" r="4.5" fill="#1b2140"/></g>`;

// 미끼: '1' 박자에 휙 지나가는 자연의 것. 로켓과 헷갈릴 비행 물체(위성 · UFO · 비행기)는 쓰지 않는다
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
export const DECOY_KINDS = Object.keys(DECOYS);

// 별: 몇 개만, 늘 같은 자리
const STARS = (() => {
  let seed = 11;
  const random = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  return Array.from({ length: 22 }, () => ({ x: random() * VIEW_WIDTH, y: random() * VIEW_HEIGHT, radius: 0.7 + random() * 0.8 }));
})();
const STARFIELD = STARS.map((star) => `<circle cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${star.radius.toFixed(2)}" fill="#fff" opacity="0.5"/>`).join('');
export const SKY = `<rect width="${VIEW_WIDTH}" height="${VIEW_HEIGHT}" fill="#151b38"/>${STARFIELD}`;

// ---------- 지나가는 길 ----------
// 레인은 뷰파인더를 가로지르는 직선(from → toward). 들어오는 쪽만 보고 '로켓이다' 를 알 수 없게 여러 쪽에서 들어온다.
// 신호 방울(왼쪽 위)과 태블릿 셔터(오른쪽 아래, 뷰파인더의 가로 73~96% · 세로 52~93%) 자리는 비켜 간다:
// 로켓이 셔터 뒤에서 들어오거나 셔터 뒤로 나가면 찍을 수 있는 동안에도 보이지 않는다
export const LANES = [
  { from: [0, 132], toward: [320, 40] },  // 왼쪽 아래 → 오른쪽 위
  { from: [320, 66], toward: [0, 118] },  // 오른쪽 → 왼쪽 (오른쪽은 셔터 위로)
  { from: [176, 180], toward: [206, 0] }, // 아래 → 위
  { from: [306, 0], toward: [36, 180] },  // 오른쪽 위 → 왼쪽 아래
  { from: [136, 0], toward: [112, 180] }, // 위 → 아래
  { from: [0, 100], toward: [320, 64] },  // 왼쪽 → 오른쪽 (오른쪽은 셔터 위로)
];

// 그림의 테두리 점 (앞 = +x). 들어오고 나가는 때를 이 점들로 셈한다. 모두 그림 안에 드는 점이라, 이 점이 보이면 그림도 꼭 보인다
const circlePoints = (radius, count = 12) =>
  Array.from({ length: count }, (_, i) => [radius * Math.cos((i / count) * 2 * Math.PI), radius * Math.sin((i / count) * 2 * Math.PI)]);
const OUTLINES = {
  rocket: [[-46, -6], [-46, 6], [-36, -20], [-36, 20], [-24, -9], [-24, 9], [-14, -9], [-14, 9], [-30, -9], [-30, 9], [12, -9], [12, 9], [30, -7], [30, 7], [38, 0]],
  comet: [...circlePoints(10), [-74, -3], [-74, 3], [-40, -6], [-40, 6]],
  meteor: [...circlePoints(4.5, 8), [-70, -1], [-70, 1], [-35, -2], [-35, 2]],
  asteroid: circlePoints(13), // 굴러가므로 돌 안쪽에 드는 원으로 잡는다
};
// progress 0 에 레인 방향으로 얼마나 들어와 있나. 로켓은 0! 순간 코끝이 이미 보이게
const SHOWN_AT_START = { rocket: 18, comet: 3, meteor: 3, asteroid: 4 };
const SPIN = { asteroid: -200 }; // 지나가는 동안 도는 각도

const flights = new Map();
// kind 가 lane 을 지날 때: 보이기 시작하는 거리(start)와 마지막 점이 막 나가는 거리(end). 거리는 from 에서 레인 방향으로 잰다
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
    // 점의 자리 = from + 돌린 점 + 방향 × 거리. x · y 마다 화면 안에 드는 거리 구간을 겹친다
    const pointX = from[0] + localX * Math.cos(angle) - localY * Math.sin(angle);
    const pointY = from[1] + localX * Math.sin(angle) + localY * Math.cos(angle);
    let low = -Infinity;
    let high = Infinity;
    for (const [position, direction, size] of [[pointX, dirX, VIEW_WIDTH], [pointY, dirY, VIEW_HEIGHT]]) {
      if (Math.abs(direction) < 1e-9) {
        if (position < 0 || position > size) low = Infinity;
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
  // 1 에서 마지막 점이 막 나가려 한다 (0.5 남김). 그 뒤로는 숨긴다
  const flight = { from, dirX, dirY, angle, degrees: (angle * 180) / Math.PI, start: enter + SHOWN_AT_START[kind], end: leave - 0.5 };
  flights.set(key, flight);
  return flight;
}

// kind 가 lane 의 progress(0~1) 자리에 있을 때의 svg transform
export function transformOf(kind, lane, progress) {
  const { from, dirX, dirY, degrees, start, end } = flightOf(kind, lane);
  const distance = start + progress * (end - start);
  const x = from[0] + dirX * distance;
  const y = from[1] + dirY * distance;
  return `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${(degrees + (SPIN[kind] || 0) * progress).toFixed(1)})`;
}

// kind 가 lane 의 progress 자리에 있을 때 테두리 점들의 화면 자리 [[x, y], …] (검사용)
export function outlineAt(kind, lane, progress) {
  const { from, dirX, dirY, angle, start, end } = flightOf(kind, lane);
  const distance = start + progress * (end - start);
  const turn = angle + (((SPIN[kind] || 0) * progress) * Math.PI) / 180;
  return OUTLINES[kind].map(([localX, localY]) => [
    from[0] + dirX * distance + localX * Math.cos(turn) - localY * Math.sin(turn),
    from[1] + dirY * distance + localX * Math.sin(turn) + localY * Math.cos(turn),
  ]);
}

// 테두리 점 가운데 화면 안에 든 점의 수 (검사용: 0 이면 하나도 안 보인다). hidden(x, y) 가 참인 점(셔터에 가린 점 등)은 빼고 센다
export function pointsInView(kind, lane, progress, hidden = () => false) {
  return outlineAt(kind, lane, progress).filter(([x, y]) => x >= 0 && x <= VIEW_WIDTH && y >= 0 && y <= VIEW_HEIGHT && !hidden(x, y)).length;
}

// 뷰파인더 한 장면 (사진도 같은 그림): rocket = { lane, progress } · decoy = { kind, lane, progress } (없으면 null)
export function sceneMarkup({ rocket = null, decoy = null } = {}) {
  const decoyMarkup = decoy ? `<g class="rk-decoy" transform="${transformOf(decoy.kind, decoy.lane, decoy.progress)}">${DECOYS[decoy.kind].svg}</g>` : '';
  const rocketMarkup = rocket ? `<g class="rk-ship" transform="${transformOf('rocket', rocket.lane, rocket.progress)}">${ROCKET_SVG}</g>` : '';
  return `${SKY}${decoyMarkup}${rocketMarkup}`;
}

// ---------- 문제 만들기 ----------
// 한 판(문제 5개)의 문제들. random = 0~1 을 돌려주는 함수 (게임은 Math.random)
//   문제 하나 = { repeats, late, gap, decoys: ['1' 박자마다 미끼 kind 또는 null], decoyLanes, lane }
//   repeats — 진짜 '1' 다음에 '1' 을 몇 번 더 보이나 (0 = 바로 0!)
//   late    — 첫 되풀이가 박자보다 LATE_SHIFT 박 늦게 나오나
//   gap     — 마지막 '1' 에서 0! 까지 (박, spec.gapMin~gapMax 에서 0.1 단위). 되풀이가 없으면 1
//   decoys  — [진짜 '1', 첫 되풀이, …] 마다 지나갈 미끼 (null = 없음) · decoyLanes 는 그 레인
//   lane    — 로켓의 레인 (바로 앞 문제와 다르다)
export function makeGame(spec, rounds, random = Math.random) {
  const below = (count) => Math.floor(random() * count);
  // 되풀이 문제 수: stalls 의 정수 부분 + 소수 부분의 확률로 하나 더 (센 수로 '이제 안전하다' 를 알 수 없게)
  const stallCount = Math.min(rounds, Math.floor(spec.stalls) + (random() < spec.stalls % 1 ? 1 : 0));
  // 되풀이가 한 번뿐인 단계(Lv2)는 첫 문제를 비운다: 처음 한 번은 그냥 0! 을 보여 준다
  const open = [...Array(rounds).keys()].filter((index) => !(spec.stalls <= 1 && index === 0));
  const stalled = new Set();
  while (stalled.size < stallCount && open.length) stalled.add(open.splice(below(open.length), 1)[0]);
  let lastLane = null;
  let lastKind = null;
  const pickKind = () => {
    const kinds = DECOY_KINDS.filter((kind) => kind !== lastKind);
    lastKind = kinds[below(kinds.length)];
    return lastKind;
  };
  return [...Array(rounds).keys()].map((index) => {
    const stall = stalled.has(index);
    const repeats = stall ? 1 + below(spec.repeats) : 0;
    const late = stall && random() < spec.late;
    const gap = stall ? Math.round((spec.gapMin + random() * (spec.gapMax - spec.gapMin)) * 10) / 10 : 1;
    const decoys = [random() < spec.decoyOne ? pickKind() : null];
    for (let i = 0; i < repeats; i++) decoys.push(random() < spec.decoyRepeat ? pickKind() : null);
    const decoyLanes = decoys.map((kind) => (kind ? below(LANES.length) : null));
    const lanes = [...LANES.keys()].filter((lane) => lane !== lastLane);
    const lane = lanes[below(lanes.length)];
    lastLane = lane;
    return { repeats, late, gap, decoys, decoyLanes, lane };
  });
}

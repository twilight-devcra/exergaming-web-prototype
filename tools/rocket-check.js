// 로켓 사진 찍기 확인: node tools/rocket-check.js [판 수]
// 1. 레인마다 로켓과 미끼 셋이 지나가는 동안(progress 0 ~ 0.999) 늘 조금이라도 보이고, 1 에서 1 만큼만 더 가면 하나도 안 보이는지
//    (테두리 점으로 센다. 게임은 1 에 이르면 숨긴다. 그래서 맞힌 사진에는 로켓이 꼭 들고, 늦은 사진에는 들지 않는다)
//    태블릿에서는 뷰파인더 오른쪽 아래의 셔터(style.css .rk-view .rk-shutter)에 가린 점을 빼고도 늘 보이는지
// 2. 레벨마다 여러 판을 만들어: 로켓 레인이 바로 앞 문제와 다른지, Lv1 에 되풀이 · 미끼가 없는지,
//    되풀이 수 · 간격 · 미끼가 레벨표 안인지, 미끼가 연달아 같은 것이 아닌지.
//    그리고 레벨마다 되풀이 문제 수 · 미끼 수의 평균과 한 판의 길이(늘 40% 에 누른다고 칠 때)를 적는다.
const path = require('path');
const { pathToFileURL } = require('url');

const ROOT = path.resolve(__dirname, '..');
globalThis.document = { documentElement: { dataset: {} }, querySelector: () => null, createElement: () => ({}) };
globalThis.localStorage = { getItem: () => null, setItem() {}, removeItem() {} };
globalThis.matchMedia = () => ({ matches: false, addEventListener() {} });
globalThis.location = { pathname: '/', search: '', hash: '', hostname: 'localhost' };

(async () => {
  const { RocketGame } = await import(pathToFileURL(path.join(ROOT, 'js/games/rocket.js')));
  const { LANES, DECOY_KINDS, makeGame, pointsInView, flightOf } = await import(pathToFileURL(path.join(ROOT, 'js/games/rocket-sky.js')));
  const count = Number(process.argv[2]) || 2000;
  let bad = 0;
  const fail = (message) => {
    if (bad++ < 20) console.log(`  ✗ ${message}`);
  };

  console.log('지나가는 길 (레인마다 0 · 0.5 · 0.999 · 1 에서 1 더 간 자리에서 보이는 테두리 점 수)');
  for (const kind of ['rocket', ...DECOY_KINDS]) {
    const row = LANES.map((_, lane) => {
      const { start, end } = flightOf(kind, lane);
      const seen = [0, 0.5, 0.999, 1 + 1 / (end - start)].map((progress) => pointsInView(kind, lane, progress));
      for (let step = 0; step <= 999; step++) if (pointsInView(kind, lane, step / 1000) === 0) fail(`${kind} 레인 ${lane}: ${step / 1000} 에서 안 보인다`);
      if (seen[3] > 0) fail(`${kind} 레인 ${lane}: 지나간 뒤에도 보인다`);
      return seen.join('/');
    });
    console.log(`  ${kind.padEnd(8)} ${row.join('  ')}`);
  }

  // 태블릿 셔터: 뷰파인더 580 중 지름 132, 오른쪽 · 아래에서 4% · 7% (320×180 좌표로 바꾼다)
  const shutterRadius = ((132 / 580) * 320) / 2;
  const shutterX = 320 * 0.96 - shutterRadius;
  const shutterY = 180 * 0.93 - shutterRadius;
  const behindShutter = (x, y) => Math.hypot(x - shutterX, y - shutterY) <= shutterRadius;
  console.log('태블릿 셔터에 가려도 보이는지 (0 ~ 0.999 에서 가장 적게 보이는 점 수)');
  for (const kind of ['rocket', ...DECOY_KINDS]) {
    const row = LANES.map((_, lane) => {
      let fewest = Infinity;
      for (let step = 0; step <= 999; step++) fewest = Math.min(fewest, pointsInView(kind, lane, step / 1000, behindShutter));
      if (fewest === 0) fail(`${kind} 레인 ${lane}: 셔터 뒤에 숨는 때가 있다`);
      return fewest;
    });
    console.log(`  ${kind.padEnd(8)} ${row.join('  ')}`);
  }

  console.log(`레벨마다 ${count}판`);
  const LEAD = 0.35;
  const NEXT = 0.6;
  RocketGame.levels.forEach((spec, index) => {
    const level = index + 1;
    let stalls = 0;
    let decoys = 0;
    let seconds = 0;
    for (let game = 0; game < count; game++) {
      const plan = makeGame(spec, RocketGame.ROUNDS);
      let lastKind = null;
      plan.forEach((question, nth) => {
        if (nth > 0 && question.lane === plan[nth - 1].lane) fail(`Lv${level}: 레인이 이어진다`);
        if (question.repeats) stalls++;
        if (question.repeats > spec.repeats) fail(`Lv${level}: 되풀이 ${question.repeats}`);
        if (question.repeats && (question.gap < spec.gapMin - 1e-9 || question.gap > spec.gapMax + 1e-9)) fail(`Lv${level}: 간격 ${question.gap}`);
        if (spec.stalls <= 1 && nth === 0 && question.repeats) fail(`Lv${level}: 첫 문제가 되풀이`);
        if (question.decoys.length !== question.repeats + 1) fail(`Lv${level}: 미끼 칸 수`);
        question.decoys.forEach((kind) => {
          if (!kind) return;
          decoys++;
          if (kind === lastKind) fail(`Lv${level}: 같은 미끼가 연달아`);
          lastKind = kind;
        });
        const beats = 2 + question.repeats + (question.late ? 0.3 : 0) + (question.repeats ? question.gap : 1);
        seconds += LEAD + beats * spec.beat + 0.4 * spec.window + NEXT;
      });
      if (level === 1 && plan.some((question) => question.repeats || question.decoys.some(Boolean))) fail('Lv1: 속임수가 있다');
    }
    console.log(`  Lv${level}: 되풀이 문제 ${(stalls / count).toFixed(2)} · 미끼 ${(decoys / count).toFixed(2)} (판마다 평균) · 한 판 약 ${(seconds / count).toFixed(1)}초 · 누를 시간 ${spec.window}초`);
  });
  console.log(bad ? `✗ ${bad}건` : '✓ 모두 통과');
  process.exitCode = bad ? 1 : 0;
})();

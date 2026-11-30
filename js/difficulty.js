// 라운드 난이도: 다음 인지 게임을 몇 레벨로 낼지 정한다 (config.difficulty).
//  adaptive — 게임 하나가 끝날 때마다 계기판(value)을 한 번 옮긴다. 레벨 = 계기판의 정수 부분.
//             그 게임에서 맞힌 몫만큼 config.diffUp, 틀린 몫만큼 config.diffDown 을 셈해 ANSWERS_PER_GAME(2.5) 배 한다:
//             문제 수와 상관없이 게임 하나가 같은 무게다 (점수처럼). 문제 5개짜리 게임이 계기판을 크게 흔들지 않는다
//  cycle    — 켜 둔 게임을 한 바퀴 돌 때마다 +1
import { Util } from './config.js';
import { GAME_TYPES } from './games/index.js';

// 게임들 가운데 가장 높은 레벨 (설정 화면의 시작·최고 난이도 칸의 위 끝)
export function maxGameLevel() {
  return Math.max(...GAME_TYPES.map((gameType) => gameType.maxLevel));
}

// 이번 라운드에서 오를 수 있는 최고 난이도 (config.maxLevel, 라운드 난이도 프리셋이 정한다)
export function levelCapOf(config) {
  return Math.min(maxGameLevel(), config.maxLevel || Infinity);
}

// 게임 하나가 답 몇 개만큼 계기판을 옮기나. diffUp · diffDown 은 답 하나의 폭으로 적혀 있고 (설정 화면 · 세션 설정의 식),
// 답마다 옮기던 때(2026-11-30 전) 게임 하나가 낸 답 수의 평균으로 둔다. 그래서 모든 게임을 고루 도는 라운드 · 세션에서
// 계기판이 오르내리는 빠르기는 전과 거의 같다. 정답 · 오답 소리를 내는 답 수:
//   3 — arith blank coin count cover fit pipe seek compare follow novel pair symbol · 2 — art chain slit
//   1 — path box recall safe · track 1~4 (레벨 평균 2.5) · rocket 5
//   rocket 전 21종 평균 2.45 (21종 한 바퀴: 예전 답 51.5개 → 이제 52.5개만큼) · rocket 까지 22종 2.57
export const ANSWERS_PER_GAME = 2.5;

export class Difficulty {
  // gameCount = 이번 라운드에 켜 둔 게임 수. config 는 라운드 중에 고쳐질 수 있으므로 그때그때 읽는다
  constructor(config, gameCount) {
    this.config = config;
    this.gameCount = gameCount;
    this.value = Math.min(config.startLevel, levelCapOf(config));
  }

  get adaptive() {
    return this.config.difficulty === 'adaptive';
  }

  // 계기판 한 걸음의 배율: 켜 둔 게임이 많을수록 작게 (config.diffGamesRef 참고)
  stepScale() {
    return Math.min(1, (this.config.diffGamesRef || Infinity) / this.gameCount);
  }

  // 게임 하나가 끝났다: right / total = 그 게임에서 맞힌 답 / 모든 답 (정답·오답 소리를 낸 답).
  // 계기판의 위 끝은 최고 난이도 바로 아래까지 — 최고 레벨에서 한 번 틀려도 바로 내려가지 않는다.
  // 돌려주는 값 = 이번 걸음의 배율 (세션 로그용). adaptive 가 아니거나 답이 없으면 null
  gameDone(right, total) {
    if (!this.adaptive || !total) return null;
    const { diffUp, diffDown } = this.config;
    const scale = this.stepScale();
    const share = right / total;
    const step = ANSWERS_PER_GAME * (share * diffUp - (1 - share) * diffDown) * scale;
    this.value = Util.clamp(this.value + step, 1, levelCapOf(this.config) + 0.99);
    return scale;
  }

  // 라운드의 gameIndex 번째(0부터) 게임 gameType 을 낼 레벨
  levelFor(gameType, gameIndex) {
    const top = Math.min(gameType.maxLevel, levelCapOf(this.config));
    if (this.adaptive) return Util.clamp(Math.floor(this.value), 1, top);
    const cycle = Math.floor(gameIndex / this.gameCount);
    return Math.min(cycle + this.config.startLevel, top);
  }
}

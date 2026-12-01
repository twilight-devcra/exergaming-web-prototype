# 세션 서버 (`api/`)

[docs/SERVER.md](../docs/SERVER.md) 의 업로드·회원 기록 서버와, 밸런스 시험용 관리 화면입니다. Node 22.13 이상, 의존성 없음 (내장 `node:sqlite`).

| 주소 | 하는 일 |
|---|---|
| `POST /sessions` | 세션 로그 하나 받기. `meta.device` + `meta.id` 로 덮어쓴다. 형식이 이상해도 2xx |
| `GET /history?user=<번호 또는 아이디>` | 회원 기록 (항목의 필드·형은 `js/history-entry.js`, 태블릿과 같은 파일). IP 마다 1분에 30번까지 |
| `GET /users?prefix=<접두어>` | 그 접두어의 아이디 목록 (`users` 표 + 그 아이디로 올라온 세션). IP 마다 1분에 60번까지 |
| `POST /users` | 새 아이디 `{ "id": "<접두어>_<아이디>" }`. 만들면 201, 이미 있으면(영문 대소문자 무시) 409, 꼴이 틀리면 400. IP 마다 1분에 20번까지. 규칙은 `js/member-id.js`, 태블릿과 같은 파일 |
| `GET /health` | 살아 있는지 |
| `/admin` | 관리 화면 (비밀번호). 세션 목록, 게임 × 레벨 정답률, 게임별 통계, CSV, 원본 내려받기, 세션 재생 |

두 주소 모두 `?env=dev` 를 붙이면 따로 저장·조회합니다. dev 브랜치 미리 보기(`/dev/`)의 설정에는 `?env=dev` 를 붙인 주소를 적어, 운영 데이터와 섞이지 않게 합니다. 미리 보기는 운영 서버가 아니라 dev 서버에 올립니다 (아래 '서버 둘').

## 실행과 시험

```bash
node api/test.js          # 빈 임시 폴더로 서버를 띄워 SERVER.md 의 규칙을 확인한다
node api/test.js --keep   # 시험 데이터를 남기고 서버를 계속 띄운다 → http://127.0.0.1:18787/admin (비밀번호 test-admin)
node api/server.js        # 직접 실행 (아래 환경 변수)
node api/server.js --reindex   # 원본(raw/)에서 색인(SQLite)을 다시 만든다. 색인 형식을 바꾼 뒤에
```

| 환경 변수 | 기본값 | |
|---|---|---|
| `PORT`, `HOST` | `8787`, `127.0.0.1` | 앞에 Caddy 를 두므로 바깥에 열지 않는다 |
| `DATA_DIR` | `api/data` | 원본 `raw/<env>/<device>/<id>.json.gz` + 색인 `exergame.db` |
| `UPLOAD_KEY` | 없음 | 있으면 업로드·회원 기록에 `Authorization: Bearer <키>` 를 요구. 태블릿에 그대로 들어가므로 비밀이 아니다 |
| `ADMIN_PASSWORD` | 없음 | 관리 화면 비밀번호 (사용자 이름은 아무거나). 없으면 관리 화면이 닫힌다 |
| `USERS_NEW_PER_MIN` | 20 | IP 하나가 1분에 아이디를 만들 수 있는 횟수 (`POST /users`, 틀린 꼴도 센다) |
| `ALLOW_ORIGINS` | 배포 주소, `localhost:5173` | CORS 로 허락할 출처 (쉼표로) |

## 관리 화면 읽는 법

- **게임 × 레벨 정답률**: 색은 '적응형 난이도가 머무는 정답률'과의 차이입니다. 그 정답률은 세션 설정의 `diffDown / (diffUp + diffDown)` 이라 보통 60%, 휴식 75%, 도전 50% 입니다. 빨강은 그 레벨이 기준보다 어렵다, 파랑은 쉽다는 뜻입니다. 문제가 20개 미만인 칸은 빗금으로 두어 판단하지 않습니다.
- 칸에 마우스를 올리면 시간 초과율, 걸린 시간(중앙값·90%), 제한 시간을 얼마나 썼는지가 나옵니다. 표로 보기에도 같은 값이 있습니다.
- 게임 이름 앞의 작은 그림은 그 게임 소개 화면의 첫 그림입니다. 이름에 마우스를 올리면 소개 그림 두 단계, 꼬리표, 설명이 나옵니다. 게임 코드(`js/games/*.js` 의 `diagram` · `hint` · `tags`)에서 서버가 처음 한 번 만들어 두므로 (`api/game-cards.mjs`), 게임을 더하거나 고치면 서버를 다시 띄울 때 따라 바뀝니다.
- 시각과 날짜(최근 세션의 시작, 날짜별 막대, 시작일·종료일 거르기)는 모두 한국 시간(KST)입니다. 저장과 CSV 의 `started_at` 은 UTC 그대로입니다.
- 거르기(환경·버전·난이도·태블릿·날짜)는 모든 표와 CSV 에 함께 걸립니다. 중단한 판(`abandoned`)은 기본으로 뺍니다.
- 더 깊이 볼 때는 CSV(`questions` 는 문제 하나가 한 줄)를 내려받거나, 최근 세션의 **원본** 으로 세션 로그 전체를 받습니다 ([docs/SESSION_LOG.md](../docs/SESSION_LOG.md)).
- 최근 세션의 **재생** 은 그 세션을 다시 봅니다 (`api/replay.html`): 페달 RPM 과 목표 구역, 게임 띠, 게임마다 낸 레벨(adaptive 면 난이도 계기판 값도 점선으로), 문제마다 결과가 한 타임라인에 있고, 고른 문제의 판을 세션 로그에서 다시 그려 누른 차례와 생각한 시간(첫 입력까지 · 답까지 · 제한 시간)을 보여 줍니다. 모든 게임의 판을 그립니다 (예전 사다리 타기 기록 포함). 고른 것은 맞으면 초록 · 틀리면 빨강 실선, 고르지 않은 정답은 초록 점선입니다. 그림이 없는 게임(새로 더한 게임 등)은 기록된 문제 내용을 글로 보여 주므로, 게임을 더하면 `api/replay.html` 의 `DRAW` 에도 하나를 더합니다. 내려받은 원본이나 내보낸 `.jsonl` 도 그 화면에서 열 수 있습니다.

## AWS 에 올리기

처음 한 번 (관리자 권한 aws CLI, 서울 리전):

```bash
bash api/deploy/provision.sh
# 바꿀 수 있는 값: DOMAIN(기본 exergame-api.devcra.com) DEV_DOMAIN(기본 exergame-api-dev.devcra.com)
#                 BRANCH(기본 main) DEV_BRANCH(기본 dev) TYPE(기본 t4g.small) UPLOAD_KEY(기본 무작위)
```

IAM 역할, 보안 그룹(80·443 만), EC2(Ubuntu 24.04 ARM, 20 GB 암호화 디스크), 탄력적 IP, Route 53 레코드 둘, 매일 스냅샷(7개 보관)을 만들고, 인스턴스가 처음 켜질 때 [deploy/setup.sh](deploy/setup.sh) 가 Node·Caddy 를 깔고 저장소를 받아 서버 둘을 띄웁니다. HTTPS 인증서는 Caddy 가 주소마다 알아서 받고 갱신합니다. 끝나면 업로드 키와 태블릿에 적을 주소를 출력합니다.

### 서버 둘 (운영 · dev)

한 인스턴스에 서버가 둘 돕니다. 코드·데이터·설정·관리 비밀번호가 따로이고, 업로드 키만 같습니다 (태블릿의 `js/config.js` 에 키가 하나뿐이다).

| | 운영 | dev |
|---|---|---|
| 주소 | `https://exergame-api.devcra.com` | `https://exergame-api-dev.devcra.com` |
| 따르는 브랜치 | `main` | `dev` |
| 누가 올리나 | 운영 태블릿(`main` 배포) | dev 미리 보기(`/dev/`, `?env=dev`), 로컬 서버(`localhost`, `?env=local`) — `js/config.js` 의 `API_DEV` |
| 서비스 · 포트 | `exergame-api` · 8787 | `exergame-api-dev` · 8788 |
| 저장소 · 데이터 · 설정 | `/opt/exergame` · `/var/lib/exergame-api` · `/etc/exergame-api.env` | `/opt/exergame-dev` · `/var/lib/exergame-api-dev` · `/etc/exergame-api-dev.env` |

**왜 둘인가**: 운영 태블릿이 쓰는 서버에 아직 내보내지 않은 서버 변경을 올리면 안 됩니다 (업로드가 실패하면 그 태블릿의 업로드가 멈추고, 회원 기록은 로그인 화면에 쓰인다). 그렇다고 운영 서버만 있으면 서버 변경을 `main` 에 합치기 전에는 실제 태블릿으로 시험할 수 없습니다. 데이터 폴더도 따로라, dev 에서 색인 형식을 바꿔도 운영 데이터는 그대로입니다.

**고치는 흐름**:

1. `dev` 에서 고치고 `node api/test.js` (화면까지 보려면 `--keep`) 로 확인한다
2. `dev` 에 push → `TARGET=dev bash api/deploy/deploy.sh` → 미리 보기(`/dev/`)로 실제 태블릿에서 시험한다
3. `main` 에 합쳐 push → `bash api/deploy/deploy.sh` (운영)

```bash
bash api/deploy/deploy.sh               # 운영 서버를 그 브랜치(main)의 최신으로 맞추고 다시 띄운다
TARGET=dev bash api/deploy/deploy.sh    # dev 서버 (dev 브랜치)
BRANCH=main bash api/deploy/deploy.sh   # 브랜치 바꾸기 (예전 기본값 dev 로 만든 운영 서버를 main 으로 옮길 때 한 번)
```

지금 서버가 어느 브랜치인지는 서버에 들어가 `git -C /opt/exergame branch --show-current` (dev 서버: `/opt/exergame-dev`) 로 봅니다.

**dev 서버가 없는 예전 인스턴스에 더하기** (이 구성 전에 `provision.sh` 로 만든 서버, 한 번):

1. 운영 서버의 코드를 `main` 으로: `dev` 를 `main` 에 합쳐 push 한다. `add-dev.sh` 는 운영 서버도 `main` 으로 맞추므로, `main` 의 서버 코드(`api/` · `js/history-entry.js` · `js/member-id.js` · `js/games/`)가 `dev` 와 다르면 멈춘다
2. `bash api/deploy/add-dev.sh` — Route 53 에 `exergame-api-dev` 를 더하고, 서버에서 `setup.sh` 를 다시 돌려 dev 서버를 띄운다. 운영 서버는 몇 초 다시 켜지고, 데이터·설정은 그대로다
3. `curl https://exergame-api-dev.devcra.com/health` 가 답하면 `js/config.js` 의 `API_DEV` 를 쓰는 커밋을 `dev` 에 push 한다 (그 전에 올리면 미리 보기의 업로드가 실패한다. 세션은 태블릿에 남아 나중에 다시 올라간다)
4. 예전에 운영 서버의 `?env=dev` 로 올라간 미리 보기 세션은 운영 서버에 그대로 남는다 (관리 화면의 환경 칸에서 dev). dev 서버로 옮기려면 운영의 `/var/lib/exergame-api/raw/dev` 를 dev 서버의 같은 자리로 복사하고 `--reindex` 한다

### 고정 IP

계정의 탄력적 IP 한도가 차 있으면 `provision.sh` 는 인스턴스의 자동 공인 IP 로 DNS 를 맞춥니다. 이 IP 는 재부팅해도 같지만 **인스턴스를 중지했다 시작하면 바뀝니다**. 그때는 Route 53 의 `exergame-api.devcra.com` · `exergame-api-dev.devcra.com` A 레코드를 새 IP 로 고칩니다.
한도를 늘린 뒤 탄력적 IP 로 옮기려면:

```bash
ALLOC=$(aws ec2 allocate-address --domain vpc --tag-specifications 'ResourceType=elastic-ip,Tags=[{Key=Project,Value=exergaming},{Key=Name,Value=exergame-api}]' --query AllocationId --output text)
aws ec2 associate-address --instance-id <인스턴스 id> --allocation-id $ALLOC
# 그다음 Route 53 의 A 레코드 둘을 새 IP 로 (공인 IP 가 바뀌므로 몇 분 끊긴다)
```

### 서버에 들어가기 (SSH 대신 Session Manager)

22번 포트는 닫혀 있습니다. 이 AWS 계정에 IAM 로그인이 있으면 어디서든 들어갈 수 있습니다 (IP 목록 없음).

```bash
# 한 번: Session Manager 플러그인 설치 — https://docs.aws.amazon.com/systems-manager/latest/userguide/session-manager-working-with-install-plugin.html
aws ssm start-session --region ap-northeast-2 --target <인스턴스 id>
sudo grep ADMIN /etc/exergame-api.env        # 관리 화면 비밀번호 (dev 서버: /etc/exergame-api-dev.env)
sudo journalctl -u exergame-api -n 100       # 서버 로그 (dev 서버: -u exergame-api-dev)
```

팀원에게는 IAM 사용자를 만들고 `ssm:StartSession`(이 인스턴스) 권한을 줍니다. 관리 화면만 볼 사람은 AWS 권한 없이 비밀번호만 있으면 됩니다.

| 위치 (서버) | |
|---|---|
| `/opt/exergame` · `/opt/exergame-dev` | 저장소 (git). 운영 `main`, dev `dev` |
| `/var/lib/exergame-api` · `/var/lib/exergame-api-dev` | 데이터 (원본 + SQLite). 매일 디스크 스냅샷 |
| `/etc/exergame-api.env` · `/etc/exergame-api-dev.env` | 설정 (업로드 키, 관리 비밀번호) |
| `/etc/caddy/Caddyfile` | HTTPS · 프록시 (주소 둘) |

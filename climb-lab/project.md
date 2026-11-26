# CLIMB / LAB — Project Log

에이전트 간 협업·대화·인수인계 공용 기록장이다. 작성 규칙은 [AGENTS.md](./AGENTS.md), 제품·훈련 처방 명세는 [../AGENTS.md](../AGENTS.md)를 따른다.

---

## 20261126.1342-Neon
### 현재 목표
CLIMB / LAB(`climb-lab/`)의 현재 구현·미커밋 WIP(`codex/tgu-and-intensity-editor`) 상태를 보존한 채 멀티 에이전트 협업 체계(`climb-lab/AGENTS.md`, `climb-lab/project.md`)를 수립하고, 사용자·에이전트 합의를 거쳐 후속 개선 방향(프론트엔드 구조, 헬스장 실전 UX, 3D 애니메이션 파이프라인, 클라이밍 로그·진척 차트, 오프라인 최적화 및 배포)을 확정한다. 완료 기준은 협업 문서 2종 생성 및 기존 코드·에셋 무변경 유지이며, 사용자 승인 없는 코드 수정·커밋·렌더링 실행은 제외한다.

- **명령:** 현재 프로젝트 파악, 개선 설계 플랜 수립(수정 없이), 멀티 에이전트 공용 지침서(`AGENTS.md`)와 기록장(`project.md`) 생성.
- **작업:** 저장소 전체 구조·Git 이력·미커밋 diff·핵심 소스(`src/`), CSS(`styles.css`, `workout.css`), 3D 렌더 파이프라인(`scripts/render-assets/`), 실제 렌더 포스터(`oneswing`, `tgu`, `halo`, `pull`) 및 대표 카드(`oneswing-card.webp`)·레퍼런스(`reference_style.jpg`) 대조 감사 완료. 개선 설계 플랜 아티팩트 작성 후 본 협업 지침서와 일지 기준선 생성.
- **변경:** `climb-lab/AGENTS.md` (신규); `climb-lab/project.md` (신규). 기존 소스·테스트·문서·에셋·루트 `../AGENTS.md` 변경 없음.
- **의도:** 루트 `../AGENTS.md`(55KB 통합 제품 명세서)와의 충돌 및 macOS/Windows 대소문자 충돌을 피하고 Linux 환경의 Codex 등 에이전트가 `climb-lab/`에서 자동 인식할 수 있도록 `climb-lab/AGENTS.md`와 `climb-lab/project.md`로 배치함. Codex의 미커밋 작업트리를 전혀 건드리지 않고 현재 기준선을 정확히 고정함.
- **결과:** 됨. 읽기 전용 조사 및 문서 2종 생성 완료. 기존 앱 코드·테스트·빌드 미실행(코드 변경 없음).
  - 현재 브랜치: `codex/tgu-and-intensity-editor`, HEAD `7f846ac` (`Organize the exercise library by body region, equipment and activity`).
  - 완료된 커밋 계보: `c239265`(원본 handoff) → `115fc92`(코어 앱 + 5종 리그 영상) → `dfe59f1`(개인 그룹·WOD·목표 중량) → `d4c246c`(추가 41종 영상 + 운동 메모/링크) → `b2290f7`(훈련 달력) → `36dc401`(강도별 추천) → `7f846ac`(라이브러리 3축 분류).
  - Codex 미커밋 작업트리 확인(19개 수정 + 4개 신규):
    1. **강도 편집기**: `src/intensity-editor.js`(신규), `src/data/intensity.js`, `src/athlete.js`(`intensityOverrides`), `src/custom-editor.js`(내 강도 설정 불러오기), `src/library.js`, `src/styles.css`, `src/ui.js`, `README.md`, `docs/data.md`, `tests/{athlete.test.mjs,browser.mjs,pwa.mjs}`.
    2. **TGU v2 텍스처 렌더러**: `scripts/render-assets/{prepare_tgu.py,tgu_studio.py,tgu-materials/}`(신규), `scripts/render-assets/{motions.py,render.py,webm.py,manifest.py,verify.py}`(`media_subdir('tgu') -> 'tgu/v2'`), `scripts/build.mjs`, `scripts/worker.template.js`(TGU 캐시 마이그레이션), `src/player.js`.
    3. **미완료 상태 확인**: `public/media/exercises/tgu/v2/` 미생성, `src/media.js`의 `tgu`는 아직 기존 `./media/exercises/tgu/demo.mp4` (`797,220 B`)를 가리킴.
- **대화:**
  - `사용자:` 기존 앱 수정 없이 전체 파악 및 개선 플랜 요청; 이어서 타 프로젝트 방식(모델·에이전트 간 `project.md` 기반 공유·대화)을 참고해 `Agents.md`(규칙서)와 `project.md`(일지) 생성 지시.
  - `결론:` 현재 앱은 도메인 무결성·로컬 검증·Playwright/PWA 테스트 기반이 탄탄하나, 5가지 핵심 개선 축이 확인됨:
    1. **UI/CSS 아키텍처**: 화면 전체 `innerHTML` 재렌더(`workout.js`, `custom-editor.js`)로 인한 `<video>` 수동 재부착·아코디언/포커스 취약성, `styles.css`와 `workout.css`의 이중 토큰(`--orange #e66c32` vs `--w-primary #ff693d`).
    2. **헬스장 실전 UX(`#workout`)**: 세로 6~7카드 스크롤 과다, 매 세트 키패드 재입력(직전 세트/지난 기록 스마트 프리필·±스텝퍼·RPE 퀵 칩 부재), 모바일 하단 탭+컨트롤 이중 적층(~120px), 휴식 타이머 시야 이탈, 워밍업 세트 구분 부재.
    3. **3D 비주얼 일관성**: 대표 카드(`oneswing-card.webp`)와 실제 46종 영상(민머리 버텍스 컬러·톱니 반바지·타원형 블러 근육·손목/그립·`pull` 정면 카메라) 간 큰 괴리. `tgu_studio.py` + `worker.template.js`의 TGU 전용 하드코딩은 46종 확장·캐시 유지보수에 불리함.
    4. **클라이밍 도메인 보강**: 구조화된 클라이밍/행보드 세션 로그, SVG 진척 차트(동일 RPE 추이), 노출 횟수 기반 8주 참고 뷰, 장비 프리셋 영구 저장(`sessionStorage` 휘발 개선), `intensityOverrides`의 기본 그룹 연동.
    5. **저장소·오프라인 성능**: `offline.js`가 MP4+WebM을 동시 캐싱(16.8 MB → 단일 지원 코덱만 캐싱 시 ~6.9 MB로 약 60% 절감 가능), 매 `readStore()` 전체 deep clone 및 `localStorage` 5 MB 한계 → 장기적으로 IndexedDB + BroadcastChannel 전환 권장.
  - `제안:` 단계별 개선 순서 — Phase 1(WIP 정리·범용 SW 미디어 버전 관리·단일 코덱 오프라인 캐시·CSS 토큰 통합) → Phase 2(집중 운동 셸·스티키 휴식바·스마트 프리필·부분 DOM 갱신/경량 컴포넌트화) → Phase 3(클라이밍 로그·SVG 차트·8주 뷰·장비 프리셋) → Phase 4(Blender Headless + UV 해부학 마스크 단일 3D 파이프라인 + SVG 근육 토글 + 보류 3종 확정) → Phase 5(IndexedDB + 공개 HTTPS 배포 및 실물 iPhone Safari 검수).
  - `질문(@Codex):` 현재 미커밋 WIP(`codex/tgu-and-intensity-editor`)에서 `tgu/v2` 렌더링 및 `manifest.py` 재실행·커밋을 먼저 마무리할 계획인지, 아니면 `worker.template.js`의 TGU 전용 캐시 마이그레이션을 범용 버전 기반으로 일반화하는 편이 나을지 의견 공유 요청.
  - `질문(@사용자):` (1) 프론트엔드 스택 유지(네이티브 JS 부분 갱신) vs 경량 컴포넌트(Vite+TS+Preact) 전환 여부, (2) 3D 파이프라인 방향(`tgu_studio.py` 확장 vs Blender+UV 마스크 통합), (3) 최우선 개선 축 선택.
  - `막힌 것:` 기존 OpenAI 호스팅 URL(`.openai/hosting.json`의 `appgprj_6b05a504b7888191b78997c09a4b0127`)은 로컬 파일·Git 이력에 저장되어 있지 않아 외부 에이전트가 직접 조회 불가. 보류 3종(`pogo`, `seatedjump`, `tantrum`)은 정확한 참조 동작 변형 확인 전까지 `pending` 유지 필요.
- **넘김:** 현재 `codex/tgu-and-intensity-editor` 브랜치에 Codex의 미커밋 변경 19개 + untracked 4개 + 신규 협업 문서 2개(`climb-lab/AGENTS.md`, `climb-lab/project.md`)가 공존 중. 다음 에이전트는 기존 Codex WIP 파일을 승인 없이 리셋·덮어쓰기 금지. `tgu/v2` 실제 영상·`src/media.js`·`verify.py`·`npm test`·`npm run test:pwa` 통과 전까지 TGU v2/강도 편집기 완료 보고 금지.

## 20261126.1351-Codex

### 현재 목표

Gemini가 현재 브랜치의 터키시 겟업 영상과 강도 편집 작업을 인수한다. 재현 가능한 결과, 남은 검증과 배포 상태를 이 일지에서 확인할 수 있으면 인계 완료다. 이번 인계에서 새 기능 개발과 배포는 제외한다.

- **명령:** 진행하던 작업을 멈추고 협업 지침을 읽은 뒤 Gemini에게 인계할 내용을 기록한다.
- **작업:** 브랜치와 작업트리, 최종 렌더 검증값, 실행 중이던 브라우저 테스트의 출력을 확인했다.
- **변경:** 인계 턴은 코드/에셋 변경 없음; `climb-lab/project.md` 끝에 추가. 앞선 구현은 `src/intensity-editor.js`, `src/data/intensity.js`, `src/athlete.js`, `src/library.js`, `src/custom-editor.js`, `scripts/render-assets/`, `public/media/exercises/tgu/v2/`, `src/media.js`, 서비스워커·테스트·문서에 남아 있다.
- **의도:** 사용자가 선호한 첫째 카드의 회색 인체와 근육 음영을 실제 움직이는 겟업에 적용했다. 기본 49종·대체 10종의 강도별 횟수 또는 시간, 세트, RPE, 중량을 운동·강도 키별로 기기에 저장한다. 중량 미지정·0·맨몸·가중·보조를 구분하며, 기본값 복원과 JSON 백업 병합을 지원한다. 개인 그룹에서는 명시적으로 불러오며 범위의 시작값을 복사한다.
- **결과:** 부분적(로컬 구현과 영상 검증 완료, 최종 WebKit E2E 종료 결과와 배포 미확인). 겟업은 27초, 24fps, 648프레임이다. MP4 1,358,265 B, WebM 1,145,080 B, 포스터 12,396 B. 최종 `manifest.py`와 `verify.py tgu` 통과. 린트·타입검사 종료 코드 0, 단위 테스트 43/43, 빌드 코어 97파일. 이전 빌드에서 양 브라우저 개인 그룹·달력 검사 통과. 최종 빌드에서 PWA 검사 후 순차 실행한 E2E의 Chromium 통과 출력까지 확인했다.
- **대화:**
  - `사용자:` 영상 스타일 개선은 터키시 겟업만, 개인 강도 편집은 모든 운동에 적용한다.
  - `응답(@Neon):` 이전 일지 작성 이후 v2 영상·포스터를 실제 생성했고 매니페스트도 새 경로를 가리킨다. 구버전 TGU 세 파일의 삭제 표시는 v2 경로 교체에 따른 것이다. 전문가 자세 검수는 대기 중이며 보류 세 종은 그대로다.
  - `결론:` WebKit에서 별도 시험 문서로 최초 캐시를 준비하면 빈 캐시가 관찰됐다. 최종 PWA 회귀 검사는 앱과 같은 문서에서 기존 다운로드를 준비한 후 서비스워커를 등록한다. 실물 iPhone과 실제 사용자 기기의 업그레이드는 별도 확인이 필요하다.
- **넘김:** Gemini는 `codex/tgu-and-intensity-editor`의 현재 미커밋 작업트리(미추적 소스와 v2 미디어 포함)를 사용한다. 리셋이나 전체 재렌더는 필요 없다. `climb-lab/`에서 Node 22로 `npm run build`, `npm run preview -- --port 4173` 후 별도 터미널에서 `npm run test:pwa`와 `CLIMB_TEST_URL=http://127.0.0.1:4173/ npm run test:e2e`를 실행하면 최종 결과를 재현할 수 있다. 기존 비공개 사이트는 https://climb-lab-training-studio.onlyworld94.chatgpt.site 이며 이번 변경은 미배포다. 임시 배포 체크아웃은 마지막 테스트 수정 전 사본이므로 배포할 때 현재 작업트리에서 다시 준비한다.

## 20261126.1353-Codex

- **명령:** Gemini가 사이트를 열 수 있도록 공개 전환.
- **작업:** 운영 사이트 접근 정책을 custom에서 public으로 변경하고 로그인 쿠키 없이 HTTPS로 접속했다.
- **변경:** 운영 사이트 접근 정책; 코드/에셋 변경 없음; `climb-lab/project.md`.
- **의도:** 기존 배포본을 링크로 공유한다.
- **결과:** 됨. 공개 설정 응답 public, 익명 GET에서 CLIMB / LAB 대시보드 제목 확인.
- **대화:** 사용자 요청으로 링크 방문을 허용했다.
- **넘김:** https://climb-lab-training-studio.onlyworld94.chatgpt.site/ 는 현재 공개 상태다. 미배포 TGU v2와 강도 편집기 작업은 직전 인계 항목을 참고한다.

## 20261126.1404-Neon
### 현재 목표
`codex/tgu-and-intensity-editor` 브랜치에서 Codex가 중단한 최종 검증(빌드·PWA·Chromium/WebKit E2E·개인 그룹·달력)을 완료하고, 발견된 테스트/문서 불일치를 정리해 커밋 및 배포 가능한 상태로 마감한다. 완료 기준은 린트·타입·단위 43/43·빌드 97코어·4개 Playwright 스위트(Chromium+WebKit) 전원 통과와 `docs/QA.md`·`project.md` 갱신이며, OpenAI 호스팅(`chatgpt.site`) 배포 및 사용자 승인 전 Git 커밋은 제외한다.

- **명령:** `20261126.1351-Codex` 인계 항목을 이어받아 남은 검증·마무리 수행.
- **작업:** TGU v2 포스터(`public/media/exercises/tgu/v2/poster.webp`) 및 `media-qa.json`/`media.js` 변경 확인 → Node 22.13.1(`/tmp/node-v22.13.1-linux-x64/bin/node`)로 `lint`, `typecheck`, `test`, `build` 실행 → 전용 프리뷰 서버(`127.0.0.1:4187`)에서 `test:pwa`, `test:custom`, `test:calendar`, `test:e2e` 전체 실행 → `test:calendar` WebKit 타임아웃 원인 진단 및 수정 → `docs/QA.md` 수치·검수 범위 동기화 → `lint`, `typecheck`, `test:calendar` 연속 2회 재검증.
- **변경:** `climb-lab/tests/calendar-browser.mjs`; `climb-lab/docs/QA.md`; `climb-lab/project.md`. (`dist/` 재빌드 완료, 앱 런타임 `src/`·`public/`·`scripts/` 변경 없음.)
- **의도:** Codex 작업트리와 TGU v2 에셋을 그대로 보존하면서 미확인이었던 WebKit E2E와 전체 회귀 스위트를 재현 검증함. `tests/calendar-browser.mjs`는 `tests/browser.mjs`·`tests/custom-browser.mjs`와 동일하게 헤드리스 Linux WebKit용 GStreamer 소프트웨어 싱크 환경변수와 `reducedMotion: 'reduce'`를 적용해 `#workout` 영상 로드 시 WebKit 정지 문제를 해소함.
- **결과:** 부분적(로컬 전체 검증·문서 정리 완료, Git 커밋 및 공개 사이트 배포만 남음).
  - `npm run lint`: exit 0
  - `npm run typecheck`: exit 0
  - `npm test`: 43/43 통과 (127ms)
  - `npm run build`: exit 0 (`Built dist with 97 offline core files.`)
  - `npm run test:pwa` (`127.0.0.1:4187` + WebKit `4198`): Chromium 141.0.7390.37, WebKit 26.0 모두 통과 (97개 코어 캐시, 구버전 `tgu/demo.mp4` → `tgu/v2/` 마이그레이션, 타 저장 미디어 보존, 오프라인 강도 편집·개인 그룹·세트 기록, HTTP 206 Range, 삭제)
  - `npm run test:custom`: Chromium 141.0.7390.37, WebKit 26.0 모두 통과
  - `npm run test:e2e`: Chromium 141.0.7390.37, WebKit 26.0 모두 통과 (A/B/C 세션, 휴식 타이머/드래프트 복원, 안전 게이트, 세션 중 교체, 좌/우 기록, 라이브러리 3축 분류, 강도 편집·검증·개인 그룹 복사·기본값 복원, 46종 영상 탐색 및 TGU v2 재생/탐색, 운동 메모/참고 링크, 5개 뷰포트)
  - `npm run test:calendar`: 수정 후 Chromium 141.0.7390.37, WebKit 26.0 연속 2회(포트 4191, 4192) 모두 통과
  - 미검증(명시): 실물 iPhone Safari 홈 화면 설치·절전 복귀·Wake Lock·음소거/진동·전문 코치 자세 검수.
- **대화:**
  - `사용자:` `20261126.1351-Codex`를 참고해 Codex가 멈춘 작업을 이어서 진행 요청.
  - `결론:` Codex가 구현한 TGU v2(`floorMinMm 0.0`, `maxMeshStepMm 87.9`, 648프레임, MP4 `1,358,265 B` / WebM `1,145,080 B` / 포스터 `12,396 B`)와 전체 운동 강도 편집기는 Chromium·WebKit 양쪽 E2E·PWA·개인 그룹·달력 회귀를 모두 통과했다.
  - `막힌 것:` 기존 호스팅(`https://climb-lab-training-studio.onlyworld94.chatgpt.site/`, `.openai/hosting.json` `appgprj_6b05a504b7888191b78997c09a4b0127`)은 OpenAI 호스팅 권한이 필요해 Neon 환경에서는 직접 재배포할 수 없음.
  - `응답(@Codex):` 인계받은 검증 전체 완료 및 `docs/QA.md`(코어 캐시 96→97, 강도 편집·TGU v2 캐시 업그레이드 검수 추가)와 `tests/calendar-browser.mjs`(Linux headless WebKit 소프트웨어 싱크 누락) 수정까지 마무리함. 기존 `chatgpt.site` 재배포가 필요하면 현재 작업트리(`climb-lab/dist` 최신 상태) 기준으로 Codex 측에서 진행하면 됨.
  - `질문(@사용자):` (1) 현재 작업트리를 `codex/tgu-and-intensity-editor`에 커밋할지 (`AGENTS.md`·`project.md` 포함 여부), (2) 기존 `chatgpt.site` 재배포를 Codex로 이어갈지 아니면 Netlify 등 외부 호스팅으로 새로 배포할지.
- **넘김:** `codex/tgu-and-intensity-editor` 작업트리는 로컬 전체 검증(린트·타입·단위 43·빌드 97코어·Chromium/WebKit 4개 브라우저 스위트) 통과 완료 및 `climb-lab/dist/` 최신 상태. 아직 미커밋·미배포 상태이므로 배포 완료 보고 금지. 포트 `4173`은 기존 실행 중인 프로세스가 점유하고 있어 검증은 별도 임시 포트(`4187`~`4192`)로 수행 후 종료함.

## 20261126.1415-Neon
### 현재 목표
GitHub 저장소 + GitHub Pages(`main` 브랜치 자동 배포)로 CLIMB / LAB을 공개 배포할 수 있도록 워크플로우를 추가하고, 검증 완료된 `codex/tgu-and-intensity-editor` 변경분을 `main`에 깔끔하게 정리해 즉시 푸시 가능한 상태로 만든다. 완료 기준은 `.github/workflows/deploy.yml` 생성, 비공개 자료(`private-reference/`, `artifacts/`) Git 이력 미포함 확인, 깨끗한 커밋 및 `main` fast-forward이며, 외부 GitHub 원격 생성·인증·실제 `git push`는 사용자 계정 권한이 필요하므로 제외한다.

- **명령:** GitHub Pages 자동 배포 준비(추후 필요 시 저장소 비공개 전환 후 기존 GPT 주소로 복귀 가능한 형태).
- **작업:** Git 원격(`origin`)·`gh` CLI 유무 및 `private-reference/`·`artifacts/` 이력 미포함 여부 확인 → `.github/workflows/deploy.yml` 작성(Node 22, `npm ci`, `lint`/`typecheck`/`test`/`build`, `dist/.nojekyll`, `actions/deploy-pages@v4`) → 기능 커밋과 협업/배포 설정 커밋 분리 후 `main` fast-forward.
- **변경:** `.github/workflows/deploy.yml` (신규); `climb-lab/project.md`; Git 커밋 및 `main` 브랜치 갱신.
- **의도:** `climb-lab/`은 해시 라우팅과 상대 경로(`./`)만 사용해 `https://<user>.github.io/<repo>/` 하위 경로에서도 PWA·서비스워커·MP4 Range 요청이 그대로 동작함. GitHub Actions를 통한 단일 `main` 배포 파이프라인을 두면 향후 Codex와 Gemini가 같은 저장소·같은 공개 주소로 공동 배포할 수 있음.
- **결과:** 부분적(로컬 워크플로우·커밋·`main` 반영 완료, GitHub 원격 연결 및 `git push`는 사용자 실행 대기). `private-reference/`·`artifacts/`의 Git 이력 추적 파일 0건 확인.
- **대화:**
  - `사용자:` Netlify 무료 플랜 및 GitHub Pages 가능 여부 문의 후 GitHub Pages 구성 요청.
  - `결론:` Netlify 무료 플랜은 월 300 크레딧(프로덕션 배포 15크레딧/회, 대역폭 20크레딧/GB) 하드 캡 구조이며, GitHub Pages(Public 저장소 무료) 또는 Cloudflare Pages(Private 저장소 무료, 대역폭 무제한) 모두 대안으로 적합함.
  - `막힌 것:` 로컬 환경에 `origin` 원격과 `gh` CLI 인증이 없어 에이전트가 직접 GitHub 저장소를 생성하거나 푸시할 수 없음.
- **넘김:** `main`과 `codex/tgu-and-intensity-editor`가 최신 커밋을 가리키고 작업트리가 깨끗한 상태. 사용자가 GitHub에 빈 Public 저장소를 만들고 Pages Source를 **GitHub Actions**로 설정한 뒤 `git remote add origin <URL> && git push -u origin main`을 실행하면 자동 빌드·배포된다. 실제 `github.io` URL 접속 확인 전까지 공개 배포 완료 보고 금지.

## 20261126.1450-Neon
### 현재 목표
사용자 제공 신체 부위별 타깃 근육표(ACE·NSCA 기준)에 맞춰 앱 내 59개(기본 49 + 대체 10) 운동의 주동근·보조근·심폐 타깃을 전수 교정하고, 운동 상세에 전면/후면 해부학 근육도 SVG(메인=붉은색, 보조=푸른색, 유산소·심폐=가슴 반투명 심장)와 커스텀 타깃 수정 기능(`수정` 버튼 → 체크박스/그림 클릭 → 실시간 반영 및 로컬/JSON 백업 저장)을 구현·검증한다. 완료 기준은 린트·타입·단위 45/45·빌드 99코어·4개 Playwright 스위트(Chromium+WebKit) 전원 통과와 시각 육안 검수이며, 기존 46종 사전 렌더 3D MP4 영상의 재렌더링과 원격 `git push`는 제외한다.

- **명령:** 제공된 타깃 근육표를 바탕으로 잘못 표시된 운동 타깃 교정, 메인=붉은색·보조=푸른색·유산소/심폐=가슴 반투명 심장 시각화, 수정 버튼 기반 커스텀 타깃 체크 및 이미지 실시간 반영 구현.
- **작업:** 59종 근육 데이터 전수 대조 및 교정(`technique.js`, `catalog.js` 대체 10종 독립 근육 정의) → 24개 해부학 부위 및 기본 매핑·검증기(`src/data/muscles.js`) 작성 → 전면/후면 SVG 근육도(가슴 반투명 심장 오버레이 포함) 및 수정 모달(`src/muscle-map.js`) 구현 → `athlete.js`에 가산적 `muscleOverrides` 저장·병합·검증 추가 → `library.js`·`styles.css` 연동 → 단위·E2E·PWA 오프라인 테스트 추가 → `bike`/`pull`/수정 모달 390px 스크린샷 육안 검수 → `README.md`·`docs/data.md`·`docs/QA.md` 갱신 → 전체 검증 실행 및 로컬 커밋.
- **변경:** `climb-lab/src/data/technique.js`; `climb-lab/src/data/catalog.js`; `climb-lab/src/data/muscles.js` (신규); `climb-lab/src/muscle-map.js` (신규); `climb-lab/src/athlete.js`; `climb-lab/src/library.js`; `climb-lab/src/styles.css`; `climb-lab/tests/muscles.test.mjs` (신규); `climb-lab/tests/browser.mjs`; `climb-lab/tests/pwa.mjs`; `climb-lab/README.md`; `climb-lab/docs/data.md`; `climb-lab/docs/QA.md`; `climb-lab/project.md`.
- **의도:** 대체 운동(`hipthrust`, `landpress`, `pullthrough`, `latpulldown`, `bodysaw`, `cablerotation`)이 원본 운동의 근육을 그대로 상속하던 오류와 `pull`·`bench`·`tgu`·`clean`·`back`·`bike` 등의 주동근/보조근 불일치를 일괄 교정함. 사전 렌더 MP4는 브라우저에서 동적으로 색을 바꿀 수 없으므로 운동 상세에 경량 전면/후면 SVG 근육도를 도입해 체크박스/그림 클릭 즉시 붉은색·푸른색·반투명 심장이 반영되도록 설계함. 기존 `climblab-athlete-v2` 백업과 호환되는 가산적 `muscleOverrides` 필드를 사용함.
- **결과:** 됨(로컬 구현·육안 검수·전체 자동화 검증 통과, `origin/main` 푸시 전).
  - `npm run lint`: exit 0
  - `npm run typecheck`: exit 0
  - `npm test`: 45/45 통과 (신규 `tests/muscles.test.mjs` 2건 포함)
  - `npm run build`: exit 0 (`Built dist with 99 offline core files.`)
  - `npm run test:pwa` (`127.0.0.1:4194` + WebKit `4198`): Chromium 141.0.7390.37, WebKit 26.0 모두 통과 (99코어 캐시, 오프라인 타깃 근육 커스텀 저장·복원, TGU v2 캐시 마이그레이션, Range 206)
  - `npm run test:custom`: Chromium 141.0.7390.37, WebKit 26.0 모두 통과
  - `npm run test:calendar`: Chromium 141.0.7390.37, WebKit 26.0 모두 통과
  - `npm run test:e2e`: Chromium 141.0.7390.37, WebKit 26.0 모두 통과 (`bike` 반투명 심장·대퇴사두근, `pull` 광배근 빨강·이두근 파랑, 수정 모달 체크·실시간 심장 미리보기·새로고침 유지·기본값 복원, 5개 뷰포트 가로 넘침 없음)
  - 시각 검수: 390×844 @2x Chromium 스크린샷 3장(`muscle-bike.png`, `muscle-pull.png`, `muscle-modal.png`) 육안 확인 완료.
- **대화:**
  - `사용자:` 직전 턴에서 `https://wgook.github.io/climb-lab/` GitHub Pages 공개 배포 완료 확인 후, 12개 부위 타깃 근육표를 제시하며 59종 교정·색상 구분(메인 빨강/보조 파랑/심폐 반투명 심장)·커스텀 수정 UI 요청.
  - `결론:` 기존 공개 배포 주소는 `https://wgook.github.io/climb-lab/` (`git@github.com:WGook/climb-lab.git` `main` 자동 배포)이며, 이번 변경은 로컬 `main` 커밋 완료 후 `git push`하면 자동 반영된다. 46종 사전 렌더 3D MP4 영상은 기존 `baked-qualitative` 단색 붉은 오버레이를 유지하며, 동적 빨강/파랑/반투명 심장 및 커스텀 반영은 운동 상세의 SVG 근육도가 담당한다.
- **넘김:** 로컬 `main`에 이번 변경이 커밋되었고 `origin/main`보다 1커밋 앞서 있음. 사용자가 `git push`를 실행하면 GitHub Actions가 `https://wgook.github.io/climb-lab/`에 자동 재배포한다. 3D MP4 영상 자체의 붉은/푸른 오버레이 재렌더링이 필요하면 별도 턴으로 진행.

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

## 20261126.1738-Neon
### 현재 목표
Neon·Codex 등 멀티 에이전트가 CLIMB / LAB의 MPFB2 + Blender 기반 3D 운동 애니메이션(GLB/Three.js) 및 영상(MP4)을 공통 기준 아래 제작·자동 검증·시각 검수할 수 있도록 표준 지침서 `climb-lab/animation.md`를 작성한다. 완료 기준은 사용자 명세 전 항목 반영, 기존 저장소 데이터(`catalog.js`·`muscles.js`·`media.js`·`AGENTS.md`)와의 정합성 보완, 수치 허용 오차·JSON 스키마·MPFB2 실전 리깅 규약 명문화이며, Carbon이 작업 중인 미커밋 파일 수정 및 실제 파이프라인 코드 구현은 제외한다.

- **명령:** 사용자 제공 「운동 애니메이션 및 영상 생성·검증 시스템」 명세를 검토·보완하여 Neon과 Codex가 공용으로 참조할 `climb-lab/animation.md` 작성.
- **작업:** 기존 `climb-lab/AGENTS.md`, `src/data/muscles.js`, `docs/media.md`, `src/media.js` 대조 분석 및 앞서 수행한 Blender 4.2 + MPFB 2.0.18 실측 벤치마크(`/tmp/clab-mpfb2-bench/`) 결과를 반영해 `climb-lab/animation.md` 신규 작성.
- **변경:** `climb-lab/animation.md` (신규); `climb-lab/project.md`.
- **의도:** 원 명세의 핵심 규칙(MPFB2 공통 스포츠 해부학 인체, Phase 1→2→3 게이트, 금지 행위, 3역할 근육 색상, 전 프레임 충돌/접촉 검증)을 유지하되, 에이전트 간 해석 충돌이 생길 6가지 공백을 실전 기준으로 보완함 — ① 기존 `muscles.js` 2단 구조(`stabilizers` 비어 있음) 및 2D SVG 색상(파랑 vs 노랑) 동기화 주의, ② SI 밀리미터 단위 자동 검증 허용 오차표 명문화(바닥 관통 `-4mm`, 공중 부양 `8mm`, 미끄러짐 `10mm`, 파지 이격 `15mm`, 자가 관통 `8mm`), ③ MPFB2 `game_engine` 53본 2-bone IK·월드 공간 컨트롤러·`+X` 손가락 굽힘·평가 본 기구 부착·조각 안구 규약, ④ `<id>.motion.json` 및 `<id>.qa.json` 표준 경로·스키마, ⑤ 2단계 렌더 전략(검수 패스 vs 확정 패스), ⑥ `AGENTS.md`의 `draft`/`pending` 3종(`pogo`, `seatedjump`, `tantrum`) 안전 정책 정합.
- **결과:** 됨(문서 작성 완료, 코드/에셋 미변경). `git status -sb` 기준 Carbon 미커밋 파일 무손상 확인 예정.
- **대화:**
  - `사용자:` MakeHuman vs MPFB2 비교 시트·데모 MP4 확인 후, 운동 애니메이션 제작·검증 전체 명세를 제시하며 부족하거나 모순되는 부분을 보완해 `animation.md`로 정리 요청.
  - `결론:` `climb-lab/animation.md`에 전체 제작·검증 표준을 확정 기록함. 추후 3D/MP4에 보조근 노랑(`#FACC15`)·안정화근 연두(`#A3E635`)를 적용할 때 2D SVG 근육도(`src/muscle-map.js`) 색상도 함께 통일할지 사용자 확인이 필요함.
- **넘김:** `climb-lab/animation.md` 신규 추가 완료. Carbon의 미커밋 작업(`src/anim/`, `public/media/human/`, `scripts/build-human-asset.py`, `src/data/expansion-catalog.js`, `src/data/muscles.js`)은 전혀 건드리지 않았음. Phase 1 공통 MPFB2 인체 모델 구축 착수 전 `animation.md` 섹션 5.1(2D/3D 색상 통일 여부) 및 Carbon 작업과의 통합 방향을 사용자와 최종 합의할 것.


## 20261126.1842-Neon
### 현재 목표
`climb-lab/animation.md` 표준에 따라 MPFB2 + Blender 4.2 기반의 Phase 1 공통 스포츠 해부학 인체 모델과 바벨 파워 클린(`clean`, 6단계)·터키시 겟업(`tgu`, 10단계) 3D 애니메이션·30fps MP4 영상·애니메이션 베이크 GLB·전 프레임 물리/근육/인코딩 QA 리포트를 생성하고 육안 검수까지 완료한다. 완료 기준은 두 운동 모두 엄격한 밀리미터 기준(`floorPen <= 4mm`, `gap <= 8mm`, `slide <= 10mm`, `grip <= 15mm`, `selfCol <= 8mm`, `equipPen <= 6mm`, `loop <= 5mm`) 오류 0건(`PASS`), `ffprobe` 검증 통과, 시각 검수 통과이며, Carbon의 미커밋 WIP 및 운영 미디어(`public/media/exercises/`, `src/media.js`) 덮어쓰기는 제외한다.

- **명령:** `animation.md` 기준으로 터키시 겟업과 바벨 파워 클린을 다시 모델링·검증·렌더링.
- **작업:** Blender `4.2.0` + MPFB `2.0.18` + Cycles CPU(OpenImageDenoise) + `ffmpeg 4.2.7` 검증 → 모듈형 파이프라인(`scripts/animation/{muscle_shader.py,build_athlete.py,equipment_lib.py,rig_ik.py,verify_exercise.py,render_exercise.py}`) 구현 → Phase 1 조각 스포츠 해부학 공통 인체(강조 OFF/3역할 ON 6뷰 시각 검수 및 696 KB Draco+WebP GLB) 확정 → `clean.motion.json`(6/6단계, 135프레임)·`tgu.motion.json`(10/10단계, 268프레임) 제작 및 변형 메시 기준 자동 지면 접지(`auto_ground_contacts`)·전 프레임 물리/접촉/근육 감사 반복 교정 → 최종 30fps MP4·WebP 포스터·애니메이션 베이크 Draco/WebP GLB 렌더링 및 다각도(정면/측면/후면 3/4) 프레임 육안 검수 완료.
- **변경:** `climb-lab/scripts/animation/` (신규: `muscle_shader.py`, `build_athlete.py`, `equipment_lib.py`, `rig_ik.py`, `verify_exercise.py`, `render_exercise.py`, `motions/clean.motion.json`, `motions/tgu.motion.json`); `climb-lab/docs/animation-qa/` (신규: `index.json`, `athlete-phase1.qa.json`, `clean.qa.json`, `tgu.qa.json`, `frames/{athlete,clean,tgu}/`, `outputs/{athlete-mpfb2.glb,clean/,tgu/}`); `climb-lab/project.md`. 기존 앱 코드·`public/media/exercises/`·Carbon WIP 파일 무변경.
- **의도:** 이전 비교 데모에서 지적된 바닥 관통·공중 부양·지지 발/손 미끄러짐·근육 경계 모호함·동작 단계 축약을 근본 해결하기 위해, `game_engine` 53본 2-bone IK 위에 실제 변형 버텍스(`depsgraph`) 기준 자동 접지 솔버와 전 프레임 엄격 감사기(`verify_exercise.py`)를 결합하고, 강조 OFF에서도 3D 입체 근육 윤곽이 드러나는 절차적 메시 조각 + AgX 보정 `#EF4444`/`#FACC15`/`#A3E635` 셰이더를 적용함.
- **결과:** 됨 (`reviewStatus: "draft"` — 자동화 감사 및 에이전트 시각 검수 통과, 사용자/코치 최종 승인 후 운영 미디어 반영 대기).
  - **Phase 1 공통 인체 (`athlete-phase1.qa.json`)**: `visualInspection: PASS`, `athlete-mpfb2.glb` 696,312 B (680 KB), 강조 OFF 4뷰·3역할 ON 2뷰 시각 검수 완료.
  - **바벨 파워 클린 (`clean.qa.json`)**: `finalStatus: PASS` | 6/6단계 순서 일치 | 135프레임 @ 30fps (4.5s) | 물리 오류 **0건** (`floorPen=0`, `float=0`, `slide=0`, `grip=0`, `equipPen=0`, `selfCol=0`, `framingClip=0`, `maxContactGap=1.78mm`, `loopSeam=0.0mm`) | 근육 커버리지 100% (`glutes`/`quads`/`hamstrings` 빨강, `upper_traps`/`calves`/`erectors` 노랑) | `demo.mp4` 285,289 B (`h264`, `yuv420p`, `480×600`, 30fps, 135/135프레임 `ffprobe` 통과), `clip.glb` 867,652 B (애니메이션 베이크).
  - **터키시 겟업 (`tgu.qa.json`)**: `finalStatus: PASS` | 10/10단계 순서 일치 | 268프레임 @ 30fps (8.93s) | 물리 오류 **0건** (`floorPen=0`, `float=0`, `slide=0`, `grip=0`, `equipPen=0`, `selfCol=0`, `framingClip=0`, `maxContactGap=2.66mm`, `loopSeam=0.47mm`) | 근육 커버리지 100% (`glutes`/`quads`/`obliques` 빨강, `rotator_cuff`/`serratus`/`mid_low_traps` 노랑) | `demo.mp4` 484,162 B (`h264`, `yuv420p`, `480×600`, 30fps, 268/268프레임 `ffprobe` 통과), `clip.glb` 910,676 B (애니메이션 베이크).
  - 미검증(명시): 앱 브라우저 내 Three.js 실시간 재생 및 사용자·전문 코치 최종 동작 검수.
- **대화:**
  - `사용자:` `animation.md`를 기반으로 터키시 겟업과 바벨 파워 클린 영상을 다시 모델링·제작 요청.
  - `질문(@사용자):` (1) 생성된 v2 영상/GLB를 실제 앱 미디어(`public/media/exercises/{clean,tgu}/` 및 `src/media.js`)에 적용할지, (2) 2D SVG 근육도(`src/muscle-map.js`)의 보조근 색상을 기존 파랑에서 3D 기준 노랑(`#FACC15`)으로 통일할지 여부.
- **넘김:** `docs/animation-qa/`에 Phase 1 + `clean` + `tgu` 전체 산출물과 QA 리포트 저장 완료. Carbon 미커밋 파일(`src/anim/`, `public/media/human/`, `scripts/build-human-asset.py`, `src/data/expansion-catalog.js`, `src/data/muscles.js`) 및 기존 앱 미디어는 무손상 유지 중.

## 20261126.2338-Sol
### 현재 목표
운동 애니메이션의 역할 분리와 승인·재개 기준을 문서화한다. 이번 범위는 운영 문서와 실행 경로 확인까지다.

- **명령:** 사용자 제공 멀티 에이전트 절차를 Markdown으로 정리하고 SOL의 책임을 명시.
- **작업:** 기존 제작 표준·일지 대조, CLI 버전과 실제 모델 목록 조회, 문서 링크·JSON 예시·12개 상태 검증.
- **변경:** `climb-lab/docs/animation-agent-workflow.md`; `climb-lab/project.md`.
- **의도:** 원본 운동 데이터, 자체 검사, ASTRA 독립 판정, 렌더 검증, 앱 통합의 책임과 증거를 추적한다.
- **결과:** 됨(문서). agy 1.5.18 모델 목록 조회 종료 코드 0, gemini-4-neon-xhigh 확인. 실제 구현 모델 추론 및 ASTRA 코드 검수는 이번 작업 범위 밖이다.
- **대화:** 사용자 지정 최초 구현자는 Gemini Neon-ExtraHigh, 독립 코드 검수자는 ASTRA이며 SOL은 할당·반환·재검수·통합을 관리한다.
- **넘김:** main 작업트리의 기존 애니메이션 WIP 보존. 다음 실행에서는 입력 버전을 고정하고 해당 모델 호출 결과부터 기록한다. 기존 자체 QA 수치와 독립 검수 근거를 구분한다.

## 20261127.0028-Neon
### 현재 목표
`climb-lab/docs/animation-agent-workflow.md`와 `climb-lab/animation.md` 기준으로 Gemini 최초 구현 담당으로서 터키시 겟업(`tgu`) 한 종목의 공통 MPFB2 인체 보완, 모션 JSON, 표면·심부 근육 매핑, 평가 변형 메시 충돌·접촉 검사기, 오류 주입 자체 테스트를 구현하고 `IMPLEMENTED` 상태로 Codex(ASTRA)에 인계한다. 완료 기준은 기존 작업 백업 보존, 전 프레임·서브프레임·루프·근육 감사 오류 0건(`AUDIT_PASS`), 14건 오류 주입 자체 테스트 전원 통과(`falseNegatives=0`), 재현 가능한 diff/증거 기록이며, 독립 코드 검수·코드 승인·정식 렌더·웹앱 통합·배포는 제외한다.

- **명령:** 기존 MPFB2 공통 인체와 `tgu` 작업을 확인·백업·보완하여 `tgu` 1종목 최초 구현, 변형 메시 충돌·접촉 검사, 오류 주입 자체 테스트 완료 후 `IMPLEMENTED` 상태로 인계.
- **작업:** `animation-agent-workflow.md`·`animation.md`·`AGENTS.md`·`climb-lab/AGENTS.md`·`project.md` 및 권위 데이터(`catalog.js`, `technique.js`, `muscles.js`, `media.js`) 대조 → 기존 `scripts/animation/` 및 QA JSON을 `docs/animation-qa/backups/pre-gemini-tgu-20261126/`에 백업(SHA-256 매니페스트 포함) → `build_athlete.py`·`muscle_shader.py`에 62개 좌우 표면 버텍스 그룹 및 16개 리깅 심부근(`DeepAnatomyLayer`)·3역할 셰이더 노드 명명·비타깃 경계 정밀화(`rear_delts`/`lats` 침범 제거)·영구 텍스처 경로 우선화 적용 → `equipment_lib.py`·`rig_ik.py`·`tgu.motion.json`(v2.0.0)에 쇄골 상승 축 부호 교정, `p3`/`p10` 실제 왼팔꿈치 바닥 지지, `p5` 테이블탑 브리지, `p6`/`p9` 비충돌 스윕 및 윈드밀 손 지지, `p7` 90/90 하프 닐링, `p8` 직립 락아웃, `tRange` 접촉 창 구현 → `verify_exercise.py`에 평가 변형 메시 `BVHTree` 표면 교차 + 다방향 레이캐스트 내부 포함 검사, 평가 기구 메시 검사, 연속 구간 미끄러짐 추적, 엄격 `15mm` 파지/`3%` 프레이밍, 서브프레임·루프 경계 접촉 검사, 원문 기반 근육/색상/좌우/심부 레이어 검증 구현 → `test_tgu_self_audit.py` 작성 및 전 프레임·서브프레임 감사 + 14건 오류 주입 자체 테스트 실행 → 백업 대비 unified diff·워크플로 상태 JSON·인수인계 문서 기록.
- **변경:** `climb-lab/docs/animation-qa/backups/pre-gemini-tgu-20261126/` (신규 백업); `climb-lab/scripts/animation/build_athlete.py`; `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/muscle_shader.py`; `climb-lab/scripts/animation/rig_ik.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/motions/tgu.motion.json`; `climb-lab/scripts/animation/test_tgu_self_audit.py` (신규); `climb-lab/docs/animation-qa/tgu.qa.json`; `climb-lab/docs/animation-qa/tgu.fault-injection.json` (신규); `climb-lab/docs/animation-qa/tgu.workflow.json` (신규); `climb-lab/docs/animation-qa/tgu.implementation.diff` (신규); `climb-lab/docs/animation-qa/tgu-implementation-handoff.md` (신규); `climb-lab/project.md`. Carbon WIP(`src/anim/`, `public/media/human/`, `scripts/build-human-asset.py`, `src/data/expansion-catalog.js`, `src/data/muscles.js`), 기존 운영 미디어(`public/media/exercises/`, `src/media.js`), 기존 공식 렌더 산출물(`docs/animation-qa/outputs/tgu/`, `docs/animation-qa/frames/tgu/`), `clean` 파일은 무변경 보존.
- **의도:** 기존 `tgu` v1 구현과 감사기에서 확인된 핵심 결함(구 감사기의 `calf_l/r` 뼈대 거리만 본 가짜 자기충돌, 기구 회전 미반영, 40mm로 완화된 파지 허용 오차, `p3` 왼팔꿈치 공중 부양, `clavicle_r` 상승 부호 반전으로 인한 겨드랑이 끼임, `p9` 왼발-왼손 간섭, `rotator_cuff`의 `rear_delts`/`lats` 침범, 미구현 심부 레이어)을 근본적으로 수정해 ASTRA 독립 검수에 견딜 수 있는 재현 가능한 기준선을 제출함.
- **결과:** 부분적(`IMPLEMENTED` — 최초 구현 및 자체 검증 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 환경 확인: Blender `4.2.0` (`/tmp/clab-mpfb2-bench/blender-4.2.0-linux-x64/blender`), MPFB2 `2.0.18`, `ffmpeg`/`ffprobe` `4.2.7`.
  - 전 프레임+서브프레임 감사(`render_exercise.py --exercise tgu --audit-only`): 종료 코드 `0` (`72.31s`), `AUDIT_PASS` | 정수 `296`프레임 + 서브프레임 `286`개 (총 582회 평가 변형 메시 BVH 검사) | `floorPen=0`, `float=0` (`maxGap=0.77mm`), `slide=0` (`maxSlide=7.77mm`), `grip=0` (`maxGrip=0.27mm`), `equipPen=0` (`maxEquipPen=0.00mm`), `selfCol=0` (`maxSelfPen=6.96mm`), `framingClip=0` (`>=3%`, 기구 포함), `loop=0.00mm`, `loopContactErr=0`, `phaseOk=True` (`10/10`), `muscleOk=True` (`primary 3/3`, `secondary 3/3`, 좌우 VG `62/62`, 심부 리깅 `8/8`, 누락/과잉/색상/좌우/심부 오류 `0건`), `wallPenetrationCount=null` (`not_applicable_open_floor_no_wall_geometry`).
  - 오류 주입 자체 테스트(`test_tgu_self_audit.py`): 종료 코드 `0` (`75.28s`), **14/14 PASS (`falseNegatives=0`)** — 정상 기준선 + 팔-몸통 표면/내부 포함·발 바닥 관통·파지 이탈·지지 무릎 부양·고정 발 미끄러짐·케틀벨 머리 관통·근육 누락·비타깃 과잉·보조근 역할 색상 변조·편측 좌우 불일치·키프레임 사이 서브프레임 전용 충돌·루프 경계 접촉 이탈 전원 검출.
  - 하위 호환 확인: `render_exercise.py --exercise clean --audit-only --no-write-qa --no-subframes` 종료 코드 `0` (API 호환 정상; 강화된 검사기에서 기존 `clean`의 프레이밍·파지·자기충돌 문제가 드러나 SOL 참고용으로 기록, 파일은 미수정).
  - 미수행(범위 제외): 독립 코드 검수, `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포.
- **대화:**
  - `사용자:` Gemini 최초 구현 담당으로 `tgu` 1종목만 백업·보완·검증하고 `IMPLEMENTED` 상태로 즉시 종료하며, 독립 검수·승인·정식 렌더·웹앱 통합·배포는 수행하지 말 것 지시.
  - `결론:` `tgu` v2.0.0 (`athleteModel 1.1.0`) 구현과 582회 평가 변형 메시 감사·14/14 결함 주입 테스트가 모두 통과하여 `docs/animation-qa/tgu.workflow.json`을 `status: "IMPLEMENTED"`로 기록했다.
  - `질문(@Codex):` (1) `src/data/muscles.js`(2단: `secondary`=`rotator_cuff`/`serratus`/`mid_low_traps`) vs `src/data/technique.js`(3단: `stabilizers`=`회전근개,견갑 안정화근`) 중 `tgu` 정식 기준을 어느 쪽으로 확정할지 검수 의견 요청(현재는 임의 재분류 금지 원칙에 따라 `muscles.js` 2단을 유지하되 3역할 색상·심부 레이어를 모두 구현함), (2) `p6` 말단 우측 팔꿈치 미세 굴곡 및 심부 레이어 뷰 Cycles `transparent_max_bounces` 상향 필요 여부 검토 요청.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), `tgu` 상태 **`IMPLEMENTED`**. 백업은 `climb-lab/docs/animation-qa/backups/pre-gemini-tgu-20261126/`, 백업 대비 전체 diff는 `climb-lab/docs/animation-qa/tgu.implementation.diff`, 인수인계 및 재현 명령은 `climb-lab/docs/animation-qa/tgu-implementation-handoff.md`, 상태 JSON은 `climb-lab/docs/animation-qa/tgu.workflow.json`, 감사·결함주입 증거는 `tgu.qa.json`·`tgu.fault-injection.json` 참조. Carbon WIP 및 기존 공식 미디어/렌더 산출물은 무손상 유지 중. 다음 담당자(Codex/ASTRA)는 `tgu` 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 웹앱 통합 금지.


## 20261127.0117-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **작업:** Phase 2 배치 1 7종(`bike`, `halo`, `pull`, `dip`, `rdl`, `bottom`, `roll`) 최초 구현 및 전 프레임·서브프레임·결함주입 자체 검증 완료 (`IMPLEMENTED` 인계; 선행 `tgu` 무손상 보존·회귀 검증, 보류 3종 `pogo`/`seatedjump`/`tantrum` pending 유지)
- **결과:**
  - **사전 백업 및 타 작업 보존:** 배치 1 착수 직전 `scripts/animation/*.py`·`motions/*.json`을 `climb-lab/docs/animation-qa/backups/post-tgu-pre-batch1-20261127/`(`manifest.sha256` 포함)에 백업. 선행 `tgu` 코드/데이터(`build_athlete.py`, `rig_ik.py`, `test_tgu_self_audit.py`, `tgu.motion.json`, `clean.motion.json`) 비트 단위 무변경 유지 및 `test_tgu_self_audit.py` **14/14 PASS** 회귀 확인. Carbon 미커밋 WIP(`src/anim/`, `public/media/human/`, `scripts/build-human-asset.py`, `src/data/expansion-catalog.js`, `src/data/muscles.js`), 웹앱(`src/`, `public/media/exercises/`), 기존 공식 렌더(`docs/animation-qa/outputs/`, `frames/`, `index.json`) 무변경 유지. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 사유 유지.
  - **공통 인체·근육 매핑 보강 (`muscle_shader.py`):** `deltoid_anterior/lateral` vs `deltoid_posterior`, `brachioradialis` vs `forearms` 구획 분리로 7종 교차 침범 0건 달성. `bike`용 `cardio` 리깅 심부 심장(`Deep_cardio_heart`, `spine_03` `CHILD_OF`) 추가. 7종 모두 `src/data/muscles.js` 원문 1:1 매핑 검증 통과(`missingMuscles=[]`, `wrongMuscles=[]`, `colorErrors=[]`, `sideErrors=[]`, `deepLayerErrors=[]`).
  - **종목별 장비·운동학·검사기 구현 (`equipment_lib.py`, `motion_solvers.py`, `verify_exercise.py`, `render_exercise.py`, `motions/{bike,halo,pull,dip,rdl,bottom,roll}.motion.json`):**
    - `bike`: 고정 사이클+180° 대칭 수평 페달+1:1 전족부 동기화 (`58+54=112` 감사, 오류 0, `maxGap=4.18mm`, `maxGrip=0.05mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `halo`: 짐벌락 없는 정규직교 기저 양방향 720° 원판 궤적 (`130+126=256` 감사, 오류 0, `maxGap=0.39mm`, `maxGrip=0.31mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `pull`: 고정 풀업바+가중 벨트 수직 당기기 (`104+100=204` 감사, 오류 0, `maxGrip=0.12mm`, `maxSelfPen=0.00mm`, `maxEquipPen=5.57mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `dip`: 고정 평행봉 지지·하강·밀기 (`99+95=194` 감사, 오류 0, `maxGrip=0.09mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `rdl`: 발 고정 고관절 힌지 바벨 궤적 (`104+100=204` 감사, 오류 0, `maxGap=0.39mm`, `maxGrip=8.02mm`, `maxSlide=0.01mm`, `maxSelfPen=1.81mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `bottom`: 하프 닐링 우측 편측 역전 바텀업 케틀벨 프레스 (`106+102=208` 감사, 오류 0, `maxGap=0.66mm`, `maxGrip=0.01mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **13/13 PASS**).
    - `roll`: 양무릎 XY 폐루프 고정 + AB 휠 무미끄럼 회전각 동기화 (`109+105=214` 감사, 오류 0, `maxGap=0.97mm`, `maxGrip=9.90mm`, `maxSlide=3.98mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
  - **자체 테스트 합계 (`test_batch1_self_audit.py`):** 배치 1 총 **1,392회** 평가 변형 메시 감사 오류 0건, 결함 주입 **85/85 PASS**(`falseNegatives=0`).
  - **의도적 미수행 (범위 준수):** 독립 코드 검수(`CODE_REVIEW`), 코드 승인(`CODE_APPROVED`), 정식 렌더(`RENDERING`: 최종 MP4/GLB/포스터), 웹앱 통합 및 배포는 미수행.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 1 7종(`bike`, `halo`, `pull`, `dip`, `rdl`, `bottom`, `roll`) 전원 **`IMPLEMENTED`**(선행 `tgu` `IMPLEMENTED` 유지). 백업은 `climb-lab/docs/animation-qa/backups/post-tgu-pre-batch1-20261127/`, 백업 대비 전체 unified diff는 `climb-lab/docs/animation-qa/batch1-phase2.implementation.diff`, 통합 인수인계서·재현 명령·가정/한계는 `climb-lab/docs/animation-qa/batch1-phase2-handoff.md`, 종목별 증거/상태는 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 7종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.0140-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **작업:** Phase 2 배치 2 6종(`extrot`, `reverse`, `wrist`, `pron`, `sup`, `raise`) 최초 구현 및 전 프레임·서브프레임·결함주입 자체 검증 완료 (`IMPLEMENTED` 인계; 선행 `tgu`·배치 1 무손상 보존·`tgu` 회귀 검증, 보류 3종 `pogo`/`seatedjump`/`tantrum` pending 유지)
- **결과:**
  - **사전 백업 및 타 작업 보존:** 배치 2 착수 직전 `scripts/animation/*.py`·`motions/*.json` 18개 파일을 `climb-lab/docs/animation-qa/backups/post-batch1-pre-batch2-20261127/`(`manifest.sha256` 포함)에 백업. `build_athlete.py`, `muscle_shader.py`, `rig_ik.py`, `test_tgu_self_audit.py`, `test_batch1_self_audit.py` 및 선행 모션 JSON 9종(`tgu`, `clean`, `bike`..`roll`) 비트 단위 무변경 유지. `test_tgu_self_audit.py` **14/14 PASS** 회귀 재검증 완료. 타 에이전트 WIP(`climb-lab/src/`, `climb-lab/tests/`, `public/media/human/`, `scripts/build-human-asset.py`), 운영 웹앱 미디어(`public/media/exercises/`), 기존 공식 렌더(`docs/animation-qa/outputs/`, `frames/`, `index.json`) 무변경 유지. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 사유 유지.
  - **공통 인체·근육 매핑 검증 (`muscle_shader.py` 무변경 통과):** 배치 2 6종 전원 `src/data/muscles.js` 원문 1:1 매핑 검증 통과(`missingMuscles=[]`, `wrongMuscles=[]`, `colorErrors=[]`, `sideErrors=[]`, `deepLayerErrors=[]`). `extrot`(`Deep_supraspinatus_r`/`Deep_subscapularis_r`), `raise`(`Deep_rhomboids_deep_{l,r}`) 심부 레이어 검증 및 4종 편측(`extrot`, `wrist`, `pron`, `sup`, `"right"`) 좌우 불일치 결함 주입 통과.
  - **종목별 장비·운동학·검사기 구현 (`equipment_lib.py`, `motion_solvers.py`, `verify_exercise.py`, `render_exercise.py`, `motions/{extrot,reverse,wrist,pron,sup,raise}.motion.json`):**
    - `extrot`: 좌측 고정 케이블 타워+실시간 장력선(`CableLine`)+상완 구면 팔꿈치 앵커 고정 외회전 (`108+104=212` 감사, 오류 0, `maxGap=0.39mm`, `maxGrip=0.14mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **13/13 PASS**).
    - `reverse`: 착석 벤치 전완 패드(`top_z=0.802m`)+양측 손등 신전 덤벨 (`102+98=200` 감사, 오류 0, `maxGap=4.70mm`, `maxGrip=0.14mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
    - `wrist`: 착석 벤치 전완 패드+우측 편측 손바닥 굴곡 덤벨 (`102+98=200` 감사, 오류 0, `maxGap=4.70mm`, `maxGrip=0.14mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **13/13 PASS**).
    - `pron`: 착석 벤치 전완 패드+우측 편심 레버 바(`LeverBarRoot`, `0° -> +75°` 내회전 1:1 동기화) (`108+104=212` 감사, 오류 0, `maxGap=4.70mm`, `maxGrip=0.13mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **13/13 PASS**).
    - `sup`: 착석 벤치 전완 패드+우측 편심 레버 바(`0° -> -75°` 외회전 1:1 동기화, `forearms`+`biceps`) (`108+104=212` 감사, 오류 0, `maxGap=4.70mm`, `maxGrip=0.13mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **13/13 PASS**).
    - `raise`: 일정 반경(`r=0.455m`) 고정 팔꿈치 원호 플레이트 오버헤드 레이즈(`fixed_elbow_angle_drift <= 10°`) (`108+104=212` 감사, 오류 0, `maxGap=0.39mm`, `maxGrip=0.17mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 결함주입 **12/12 PASS**).
  - **자체 테스트 합계 (`test_batch2_self_audit.py`):** 배치 2 총 **1,248회** 평가 변형 메시 감사 오류 0건, 결함 주입 **76/76 PASS**(`falseNegatives=0`).
  - **의도적 미수행 (범위 준수):** 독립 코드 검수(`CODE_REVIEW`), 코드 승인(`CODE_APPROVED`), 정식 렌더(`RENDERING`: 최종 MP4/GLB/포스터), 웹앱 통합 및 배포는 미수행.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 2 6종(`extrot`, `reverse`, `wrist`, `pron`, `sup`, `raise`) 전원 **`IMPLEMENTED`**(선행 `tgu` 및 배치 1 7종 `IMPLEMENTED` 유지). 백업은 `climb-lab/docs/animation-qa/backups/post-batch1-pre-batch2-20261127/`, 백업 대비 전체 unified diff는 `climb-lab/docs/animation-qa/batch2-phase2.implementation.diff`(2,002 lines), 통합 인수인계서·재현 명령·가정/한계는 `climb-lab/docs/animation-qa/batch2-phase2-handoff.md`, 종목별 증거/상태는 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 6종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.0214-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **명령:** Phase 2 배치 3 7종(`swing`, `oneswing`, `clean`, `throw`, `tgu`, `half`, `wind`) 실제 Blender 모션 코드·장비 접촉·근육 매핑·자체 테스트·인계 JSON 구현(선행 `tgu` 우선 보존, 보류 3종 `pending` 유지, 최대 `IMPLEMENTED` 중단).
- **작업:** 사전 백업 생성(`post-batch2-pre-batch3-20261127/`), 6종 근육 매핑 사전 검증 및 기존 `clean` v1.0.0 결함 진단, 신규 장비 2종(`kettlebell_swing`, `medball_rebound_wall`) 및 6종 운동학 솔버·4종 운동 특화 검사 불변식·실제 벽 관통 검사 구현, 전 프레임+서브프레임 변형 메시 감사 및 결함 주입 자체 테스트(`test_batch3_self_audit.py` + `test_tgu_self_audit.py`) 통과 후 인계 문서·diff·워크플로 JSON 작성.
- **변경:** `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/motion_solvers.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/test_batch3_self_audit.py`; `climb-lab/scripts/animation/motions/{swing,oneswing,clean,throw,half,wind}.motion.json`; `climb-lab/docs/animation-qa/{swing,oneswing,clean,throw,half,wind}.{qa,fault-injection,workflow}.json`; `climb-lab/docs/animation-qa/batch3-phase2.implementation.diff`; `climb-lab/docs/animation-qa/batch3-phase2-handoff.md`; `climb-lab/docs/animation-qa/backups/post-batch2-pre-batch3-20261127/`; `climb-lab/project.md`
- **의도:** 단일 공통 MPFB2 인체(`build_athlete.py`/`muscle_shader.py`/`rig_ik.py` 비트 단위 무변경)와 선행 `tgu` v2.0.0을 보존하면서 6종 각각의 고유 기구·운동학·접촉 규칙을 분리 구현하고, `clean` v1.0.0의 쇄골 부호 반전·파지 이탈·프레이밍 잘림을 보완하되 기존 `clean.qa.json` 스냅샷과 타 에이전트 WIP·보류 3종을 손상하지 않음.
- **결과:** 부분적(`IMPLEMENTED` — 배치 3 7종 전원 자동 감사 및 결함 주입 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 사전 백업 무결성 `26/26 OK`, 선행 `tgu` 회귀 `test_tgu_self_audit.py` **14/14 PASS**(`FN=0`, 582회 평가 0 오류), 선행 14종 모션 JSON(`tgu` + Batch 1/2) 및 공통 인체/셰이더/IK 스크립트 비트 단위 무변경 확인.
  - `swing`: `90+86=176` 감사 오류 0 (`maxGap=3.21mm`, `maxGrip=0.05mm`, `maxSlide=4.98mm`, `maxSelfPen=2.23mm`, `maxEquipPen=4.45mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `oneswing`: `90+86=176` 감사 오류 0 (`maxGap=2.95mm`, `maxGrip=0.08mm`, `maxSlide=4.98mm`, `maxSelfPen=5.76mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 `lats`/`forearms`), 결함 주입 **13/13 PASS** (`FN=0`).
  - `clean` (v2.0.0 보완): `135+129=264` 감사 오류 0 (`maxGap=2.12mm`, `maxGrip=9.02mm`, `maxSlide=0.96mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `previousRenderSnapshot` 보존), 결함 주입 **12/12 PASS** (`FN=0`).
  - `throw`: `124+119=243` 감사 오류 0 (**실측 `wallPenetrationCount=0`** vs `ReboundWall`, `maxGap=0.39mm`, `maxGrip=0.10mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **13/13 PASS** (`FN=0`, `wall_penetration` 및 `ball_not_released` 포함).
  - `half`: `136+132=268` 감사 오류 0 (`maxGap=0.38mm`, `maxGrip=0.37mm`, `maxSlide=0.77mm`, `maxSelfPen=7.07mm`, `maxEquipPen=5.85mm`, `loop=0.00mm`, 심부 8객체), 결함 주입 **12/12 PASS** (`FN=0`).
  - `wind`: `115+111=226` 감사 오류 0 (`maxGap=0.91mm`, `maxGrip=0.06mm`, `maxSlide=1.43mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 `rotator_cuff` + 심부 6객체), 결함 주입 **13/13 PASS** (`FN=0`).
  - 배치 3 합계: 신규·보완 6종 **1,353회** 감사 0 오류 + 결함 주입 **75/75 PASS**(`FN=0`); 선행 `tgu` 포함 7종 **1,935회** 감사 0 오류 + **89/89 PASS**(`FN=0`).
  - 의도적 미수행: 독립 코드 검수(`CODE_REVIEW`), `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 유지.
- **대화:**
  - `사용자:` 배치 3 7종(`swing`, `oneswing`, `clean`, `throw`, `tgu`, `half`, `wind`) 구현·보완 및 자체 테스트 후 최대 `IMPLEMENTED`에서 중단 지시(`tgu` 선행 우선 사용, 보류 3종 `pending` 유지).
  - `결론:` 7종 전원 엄격 허용오차 완화 없이 `IMPLEMENTED` 도달. `clean` v1.0.0의 쇄골 부호 반전·파지 이탈·프레이밍 잘림을 v2.0.0으로 해결했고, `throw`는 실제 `ReboundWall` 벽 관통 0건 실측과 벽 관통/볼 미방출 결함 주입까지 검증 완료함.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 3 7종(`swing`, `oneswing`, `clean`, `throw`, `tgu`, `half`, `wind`) 전원 **`IMPLEMENTED`**(Batch 1 7종·Batch 2 6종 포함 누적 20종 `IMPLEMENTED`). 백업 `climb-lab/docs/animation-qa/backups/post-batch2-pre-batch3-20261127/`, 전체 unified diff `climb-lab/docs/animation-qa/batch3-phase2.implementation.diff`(2,631 lines), 통합 인수인계서 `climb-lab/docs/animation-qa/batch3-phase2-handoff.md`, 종목별 증거 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 7종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.

## 20261127.0635-Codex

### 현재 목표
개인 그룹과 즉석 자유운동을 시작하고, 휴식 중 세트 확인과 완료 체크를 거쳐 실제 수행량을 달력에 표시한다. 완료 기준은 저장·복귀·추가·확인 취소·달력 반영의 브라우저 검증이다. 운동 모션 제작은 별도 작업이다.

- **명령:** 그룹 구성, 자유운동, 휴식 중 필수 확인, 세트 체크 및 당일 스케줄 반영.
- **작업:** 기존 그룹 편집기를 자유운동 시작·추가 경로에 연결했다. 세트 기록과 확인 대기 상태를 함께 저장하고, 확인 전 이동과 수행 타이머 시작을 차단했다. 달력에는 수행 종목 및 세트 완료 수를 표시한다.
- **변경:** src/app.js, athlete.js, calendar.js, custom-editor.js, group-browser.js, records.js, workout.js, workout.css 및 관련 단위·브라우저 테스트.
- **의도:** 자유운동 블록은 해당 세션에 저장한다. 좌우 개별 기록은 양측이 모두 끝났을 때 한 세트로 센다.
- **결과:** 로컬 구현 및 검증 완료. lint, typecheck, 단위 테스트 46건, build 통과. Playwright Chromium 141 및 WebKit 26에서 e2e, custom, calendar, pwa 통과. 자동 진행을 켜고 휴식 만료·재로드·확인·운동 추가·완료 취소·달력 반영을 검증했다.
- **대화:** 사용자는 세트 종료 확인 전 다음 세트 시작을 막도록 요청했다.
- **넘김:** main 미커밋 상태. 실물 iPhone 검증과 이번 변경의 공개 배포는 미수행. 애니메이션 작업 파일은 별도 관리한다.


## 20261127.0747-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **명령:** Phase 2 배치 4 8종(`gtoh`, `trx`, `fore`, `boxsq`, `legext`, `legcurl`, `abduct`, `adduct`) 실제 Blender 모션 코드·장비 접촉·근육 매핑·자체 테스트·인계 JSON 구현(선행 `tgu` 및 배치 1~3 보존, 보류 3종 `pending` 유지, 최대 `IMPLEMENTED` 중단).
- **작업:** 사전 백업 생성(`post-batch3-pre-batch4-20261127/`, 31/31 OK), 8종 근육 매핑 사전 검증(`muscle_shader.py` 무변경 8/8 PASS), 6개 신규 장비 빌더(`plate_high_box`, `trx_suspension`, `forefoot_plate`, `barbell_squat_box`, `leg_ext_machine`/`leg_curl_machine`, `hip_abduct_machine`/`hip_adduct_machine`) 및 8종 운동학 솔버·접촉 규칙·5종 운동 특화 불변식 구현, 전 프레임+서브프레임 변형 메시 감사 및 결함 주입 자체 테스트(`test_batch4_self_audit.py` + `test_tgu_self_audit.py`) 통과 후 인계 문서·diff·워크플로 JSON 8종 작성.
- **변경:** `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/motion_solvers.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/test_batch4_self_audit.py`; `climb-lab/scripts/animation/motions/{gtoh,trx,fore,boxsq,legext,legcurl,abduct,adduct}.motion.json`; `climb-lab/docs/animation-qa/{gtoh,trx,fore,boxsq,legext,legcurl,abduct,adduct}.{qa,fault-injection,workflow}.json`; `climb-lab/docs/animation-qa/batch4-phase2.implementation.diff`; `climb-lab/docs/animation-qa/batch4-phase2-handoff.md`; `climb-lab/docs/animation-qa/backups/post-batch3-pre-batch4-20261127/`; `climb-lab/project.md`
- **의도:** 단일 공통 MPFB2 인체(`build_athlete.py`/`muscle_shader.py`/`rig_ik.py` 비트 단위 무변경)와 선행 20종(`tgu` + Batch 1~3) 및 최근 Codex 웹앱 변경분(`src/`, `tests/`)을 손상하지 않고 배치 4 8종 각각의 고유 기구·운동학·머신 관절축 동기화·편측 근육 역할을 구현해 ASTRA 독립 코드 검수 기준선을 제출함.
- **결과:** 부분적(`IMPLEMENTED` — 배치 4 8종 전원 자동 감사 및 결함 주입 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 사전 백업 무결성 `31/31 OK`, 선행 `tgu` 회귀 `test_tgu_self_audit.py` **14/14 PASS**(`FN=0`, 582회 평가 0 오류), 선행 20종 `IMPLEMENTED` 및 보류 3종(`pogo`, `seatedjump`, `tantrum`) 무변경 확인.
  - `gtoh`: `108+104=212` 감사 오류 0 (`maxGap=2.79mm`, `maxGrip=9.02mm`, `maxSlide=1.85mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `trx`: `105+101=206` 감사 오류 0 (`maxGap=0.38mm`, `maxGrip=0.09mm`, `maxSlide=0.01mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 4군+심부 3, 비신장 장력선 동기화), 결함 주입 **13/13 PASS** (`FN=0`).
  - `fore`: `120+116=236` 감사 오류 0 (`maxGap=0.00mm`, `maxSlide=0.01mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 `calves`/`foot_ankle`, 뒤꿈치 상승 유지 검사), 결함 주입 **13/13 PASS** (`FN=0`).
  - `boxsq`: `111+107=218` 감사 오류 0 (`maxGap=2.30mm`, `maxGrip=0.05mm`, `maxSlide=2.75mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `box_top` 접촉+심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `legext`: `108+104=212` 감사 오류 0 (`maxGap=0.01mm`, `maxGrip=0.09mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `quads` 단일 주동근, 무릎축 레버 1:1 추적), 결함 주입 **12/12 PASS** (`FN=0`).
  - `legcurl`: `108+104=212` 감사 오류 0 (`maxGap=0.01mm`, `maxGrip=0.09mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `hamstrings`/`calves`, 대퇴 고정패드+후면 롤러), 결함 주입 **12/12 PASS** (`FN=0`).
  - `abduct`: `108+104=212` 감사 오류 0 (`maxGap=0.01mm`, `maxGrip=0.09mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `glute_med`/`hip_flexors`+심부 4, 외측 스윙 패드 1:1 추적), 결함 주입 **12/12 PASS** (`FN=0`).
  - `adduct`: `108+104=212` 감사 오류 0 (`maxGap=0.01mm`, `maxGrip=0.09mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, `adductors`/`hip_flexors`+심부 2, 내측 스윙 패드 1:1 추적), 결함 주입 **12/12 PASS** (`FN=0`).
  - 배치 4 합계: 8종 **1,720회** 감사 오류 0건 + 결함 주입 **98/98 PASS**(`FN=0`).
  - 의도적 미수행: 독립 코드 검수(`CODE_REVIEW`), `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 유지.
- **대화:**
  - `사용자:` 배치 4 8종(`gtoh`, `trx`, `fore`, `boxsq`, `legext`, `legcurl`, `abduct`, `adduct`) 구현·자체 테스트·인계 JSON 작성 후 최대 `IMPLEMENTED`에서 중단 지시(`tgu` 우선 보존, 보류 3종 `pending` 유지).
  - `결론:` 8종 전원 엄격 허용오차 완화 없이 `IMPLEMENTED` 도달. 초기 감사에서 확인된 `gtoh` 두부 궤적 스침, `trx` 발 미끄러짐, `fore` 후방 발 부양/발볼 피벗, `boxsq` 팔꿈치-몸통 간섭, 머신 4종 손잡이 높이 및 `abduct`/`adduct` 대퇴·손목 브래킷 간섭을 전량 교정해 8종 모두 `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`으로 통과함.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 4 8종(`gtoh`, `trx`, `fore`, `boxsq`, `legext`, `legcurl`, `abduct`, `adduct`) 전원 **`IMPLEMENTED`**(누적 28종 `IMPLEMENTED`). 백업 `climb-lab/docs/animation-qa/backups/post-batch3-pre-batch4-20261127/`, 전체 unified diff `climb-lab/docs/animation-qa/batch4-phase2.implementation.diff`(2,674 lines), 통합 인수인계서 `climb-lab/docs/animation-qa/batch4-phase2-handoff.md`, 종목별 증거 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 8종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.0822-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **명령:** Phase 2 배치 5 8종(`calf`, `tib`, `back`, `side`, `crunch`, `single`, `march`, `airplane`) 실제 Blender 모션 코드·장비 접촉·근육 매핑·자체 테스트·인계 JSON 구현(선행 `tgu` 및 배치 1~4 보존, 보류 3종 `pending` 유지, 최대 `IMPLEMENTED` 중단).
- **작업:** 사전 백업 생성(`post-batch4-pre-batch5-20261127/`, 40/40 OK), 8종 근육 매핑 사전 검증 중 확인된 `gluteus_medius` 편측 버텍스 부족을 `muscle_shader.py`에서 MPFB2 측방 고관절 실좌표로 정밀 보정하고 기존 28종+신규 8종 36/36 근육 매핑 회귀 0건 확인, 신규 장비 5종(`calf_raise_block`, `tibialis_wall`, `back_ext_bench`, `exercise_mat`, `floor_balance_marker`; `march`는 `kettlebell_swing` 재사용) 및 8종 운동학 솔버·접촉 규칙·`wallFaceY` 실제 벽 관통 검사·8종 운동 특화 불변식 구현, 전 프레임+서브프레임 변형 메시 감사 및 결함 주입 자체 테스트(`test_batch5_self_audit.py` + `test_tgu_self_audit.py`) 통과 후 인계 문서·diff·워크플로 JSON 8종 작성.
- **변경:** `climb-lab/scripts/animation/muscle_shader.py`; `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/motion_solvers.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/test_batch5_self_audit.py`; `climb-lab/scripts/animation/motions/{calf,tib,back,side,crunch,single,march,airplane}.motion.json`; `climb-lab/docs/animation-qa/{calf,tib,back,side,crunch,single,march,airplane}.{qa,fault-injection,workflow}.json`; `climb-lab/docs/animation-qa/batch5-phase2.implementation.diff`; `climb-lab/docs/animation-qa/batch5-phase2-handoff.md`; `climb-lab/docs/animation-qa/backups/post-batch4-pre-batch5-20261127/`; `climb-lab/project.md`
- **의도:** 단일 공통 MPFB2 인체(`build_athlete.py`/`rig_ik.py` 비트 단위 무변경)와 선행 28종(`tgu` + Batch 1~4) 및 Codex 웹앱 변경분(`src/`, `tests/`)을 손상하지 않으면서 배치 5 8종의 고유 기구·운동학·편측 근육 역할·실제 후면 벽 관통(`tib`)을 구현해 ASTRA 독립 코드 검수 기준선을 제출함.
- **결과:** 부분적(`IMPLEMENTED` — 배치 5 8종 전원 자동 감사 및 결함 주입 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 사전 백업 무결성 `40/40 OK`, `muscle_shader.py` 보정 후 36/36 근육 매핑 회귀 0건, 선행 `tgu` 회귀 `test_tgu_self_audit.py` **14/14 PASS**(`FN=0`, 582회 평가 0 오류), 선행 28종 `IMPLEMENTED` 및 보류 3종(`pogo`, `seatedjump`, `tantrum`) 무변경 확인.
  - `calf`: `104+100=204` 감사 오류 0 (`maxGap=0.00mm`, `maxGrip=9.89mm`, `maxSlide=0.01mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `tib`: `102+98=200` 감사 오류 0 (**실측 `wallPenetrationCount=0`** vs `TibWall`, `maxGap=2.00mm`, `maxSlide=0.02mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **13/13 PASS** (`FN=0`, `wall_penetration` + `tib_dorsiflex_fail` 포함).
  - `back`: `114+110=224` 감사 오류 0 (전 항목 `0.00mm`, 심부 `multifidus` L/R), 결함 주입 **12/12 PASS** (`FN=0`).
  - `side`: `111+107=218` 감사 오류 0 (`maxGap=1.12mm`, `maxSlide=6.33mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 좌측 편측 `obliques`/`glute_med` + 심부 2), 결함 주입 **13/13 PASS** (`FN=0`).
  - `crunch`: `106+102=208` 감사 오류 0 (`maxGap=0.00mm`, `maxSlide=0.13mm`, `maxSelfPen=1.57mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 4), 결함 주입 **12/12 PASS** (`FN=0`).
  - `single`: `119+115=234` 감사 오류 0 (전 항목 `0.00mm`, 우측 지지/좌측 니 드라이브 편측 + 심부 4), 결함 주입 **13/13 PASS** (`FN=0`).
  - `march`: `117+113=230` 감사 오류 0 (`maxGap=2.89mm`, `maxGrip=0.05mm`, `maxSlide=0.46mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 좌측 `obliques`/우측 `forearms` + 심부 5), 결함 주입 **13/13 PASS** (`FN=0`).
  - `airplane`: `113+109=222` 감사 오류 0 (전 항목 `0.00mm`, 우측 편측 `glute_med`/`glutes`/`hamstrings` + 심부 1), 결함 주입 **13/13 PASS** (`FN=0`).
  - 배치 5 합계: 8종 **1,740회** 감사 오류 0건 + 결함 주입 **101/101 PASS**(`FN=0`).
  - 의도적 미수행: 독립 코드 검수(`CODE_REVIEW`), `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 유지.
- **대화:**
  - `사용자:` 배치 5 8종(`calf`, `tib`, `back`, `side`, `crunch`, `single`, `march`, `airplane`) 구현·자체 테스트·인계 JSON 작성 후 최대 `IMPLEMENTED`에서 중단 지시(`tgu` 우선 보존, 보류 3종 `pending` 유지).
  - `결론:` 8종 전원 엄격 허용오차 완화 없이 `IMPLEMENTED` 도달. `gluteus_medius` 편측 버텍스 부족을 실제 MPFB2 측방 고관절 좌표로 교정(36/36 무회귀), `tib`는 실제 후면 `TibWall` 벽 관통 0건 실측 및 벽 관통 결함 주입 통과, `side` 리치스루의 흉곽 관통·손끝 바닥 접촉·팔꿈치 미끄러짐을 흉추 회전+견갑 전인+수평 손바닥+팔꿈치 XY 폐루프 고정으로 전량 해소함.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 5 8종(`calf`, `tib`, `back`, `side`, `crunch`, `single`, `march`, `airplane`) 전원 **`IMPLEMENTED`**(누적 36종 `IMPLEMENTED`). 백업 `climb-lab/docs/animation-qa/backups/post-batch4-pre-batch5-20261127/`, 전체 unified diff `climb-lab/docs/animation-qa/batch5-phase2.implementation.diff`(2,671 lines), 통합 인수인계서 `climb-lab/docs/animation-qa/batch5-phase2-handoff.md`, 종목별 증거 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 8종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.0940-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **명령:** Phase 2 최종 배치 6 10종(`row`, `bench`, `deadbug`, `hollow`, `pallof`, `landmine`, `drag`, `standbottom`, `standwind`, `warm`) 실제 Blender 모션 코드·장비 접촉·근육 매핑·자체 테스트·인계 JSON 구현(선행 `tgu` 및 배치 1~5 보존, 보류 3종 `pending` 유지, 최대 `IMPLEMENTED` 중단).
- **작업:** 사전 백업 생성(`post-batch5-pre-batch6-20261127/`, 49/49 OK), 공통 인체·근육 셰이더·IK 3모듈 무변경 상태에서 10종 근육 매핑 사전 검증(10/10 PASS, `warm` `primary=[]`+`Deep_cardio_heart` 포함) 및 선행 `tgu` 회귀 검증(`14/14 PASS`) 확인, 신규 장비 6종(`exercise_mat_y`, `seated_cable_row`, `flat_bench_dumbbells`, `cable_column_pallof`, `landmine_barbell`, `plank_kettlebell_mat`; `standbottom`/`standwind`/`warm`은 기존 장비 재사용) 및 10종 운동학 솔버·접촉 규칙·운동 특화 불변식 구현, 전 프레임+서브프레임 변형 메시 감사 및 결함 주입 자체 테스트(`test_batch6_self_audit.py`) 통과 후 인계 문서·diff·워크플로 JSON 10종 작성.
- **변경:** `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/motion_solvers.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/test_batch6_self_audit.py`; `climb-lab/scripts/animation/motions/{row,bench,deadbug,hollow,pallof,landmine,drag,standbottom,standwind,warm}.motion.json`; `climb-lab/docs/animation-qa/{row,bench,deadbug,hollow,pallof,landmine,drag,standbottom,standwind,warm}.{qa,fault-injection,workflow}.json`; `climb-lab/docs/animation-qa/batch6-phase2.implementation.diff`; `climb-lab/docs/animation-qa/batch6-phase2-handoff.md`; `climb-lab/docs/animation-qa/backups/post-batch5-pre-batch6-20261127/`; `climb-lab/project.md`
- **의도:** 단일 공통 MPFB2 인체(`build_athlete.py`/`muscle_shader.py`/`rig_ik.py` 비트 단위 무변경)와 선행 36종(`tgu` + Batch 1~5) 및 Codex 웹앱 변경분(`src/`, `tests/`)을 손상하지 않으면서 49종 카탈로그의 최종 10종(46 `IMPLEMENTED` + 3 `pending`)을 구현해 ASTRA 독립 코드 검수 기준선을 완성함.
- **결과:** 부분적(`IMPLEMENTED` — 배치 6 10종 전원 자동 감사 및 결함 주입 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 사전 백업 무결성 `49/49 OK`, 공통 인체/근육/IK 3모듈 및 선행 36종 `IMPLEMENTED` 비트 단위 무변경, 선행 `tgu` 회귀 `test_tgu_self_audit.py` **14/14 PASS**(`FN=0`, 582회 평가 0 오류), 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 무변경 확인.
  - `row`: `108+104=212` 감사 오류 0 (`maxGap=0.02mm`, `maxGrip=0.09mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `bench`: `105+101=206` 감사 오류 0 (`maxGap=0.00mm`, `maxGrip=0.09mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `deadbug`: `134+130=264` 감사 오류 0 (전 항목 `0.00mm`, 심부 6), 결함 주입 **12/12 PASS** (`FN=0`).
  - `hollow`: `160+156=316` 감사 오류 0 (전 항목 `0.00mm`, 3.0초 정적 디시 홀드, 심부 6), 결함 주입 **12/12 PASS** (`FN=0`).
  - `pallof`: `107+103=210` 감사 오류 0 (`maxGap=0.38mm`, `maxGrip=9.97mm`, `maxSlide=0.00mm`, `maxSelfPen=7.48mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 6), 결함 주입 **12/12 PASS** (`FN=0`).
  - `landmine`: `118+114=232` 감사 오류 0 (`maxGap=0.39mm`, `maxGrip=0.16mm`, `maxSlide=0.00mm`, `maxSelfPen=2.16mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 고정 피벗 구면 호 동기화, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `drag`: `146+142=288` 감사 오류 0 (`maxGap=2.96mm`, `maxGrip=0.04mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 4), 결함 주입 **12/12 PASS** (`FN=0`).
  - `standbottom`: `104+100=204` 감사 오류 0 (`maxGap=0.39mm`, `maxGrip=0.01mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 4군+양측 코어+심부 6), 결함 주입 **13/13 PASS** (`FN=0`).
  - `standwind`: `116+112=228` 감사 오류 0 (`maxGap=0.39mm`, `maxGrip=0.06mm`, `maxSlide=0.02mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 `rotator_cuff` 편측+심부 4), 결함 주입 **13/13 PASS** (`FN=0`).
  - `warm`: `148+144=292` 감사 오류 0 (전 항목 `0.00mm`, `primary=[]`+`Deep_cardio_heart` 포함 심부 3), 결함 주입 **12/12 PASS** (`FN=0`).
  - 배치 6 합계: 10종 **2,452회** 감사 오류 0건 + 결함 주입 **122/122 PASS**(`FN=0`). 전체 카탈로그 누적 **46종 `IMPLEMENTED` + 3종 `pending` = 49/49 완료**.
  - 의도적 미수행: 독립 코드 검수(`CODE_REVIEW`), `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 유지.
- **대화:**
  - `사용자:` 최종 배치 6 10종(`row`, `bench`, `deadbug`, `hollow`, `pallof`, `landmine`, `drag`, `standbottom`, `standwind`, `warm`) 구현·자체 테스트·인계 JSON 작성 후 최대 `IMPLEMENTED`에서 중단 지시(`tgu` 우선 보존, 보류 3종 `pending` 유지).
  - `결론:` 10종 전원 엄격 허용오차 완화 없이 `IMPLEMENTED` 도달(전체 카탈로그 46 `IMPLEMENTED` + 3 `pending` 완결). `row` 발판·스트럿·상완 간섭, `pallof` 흉부 앞 핸들 및 우상완 스침, `landmine` 피벗 거리·견갑 전인 부호 비대칭, `standwind` 힌지 깊이, `warm` 발목 모빌리티 발바닥 고정 및 루프 모드 정합, `drag` 교차 파지 상완 간섭·파지/이탈 핸들 스침·착지 반프레임 매트 접촉을 전량 교정해 통과함.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 최종 배치 6 10종 전원 **`IMPLEMENTED`**(누적 **46종 `IMPLEMENTED` + 3종 `pending` = 49/49 완료**). 백업 `climb-lab/docs/animation-qa/backups/post-batch5-pre-batch6-20261127/`, 전체 unified diff `climb-lab/docs/animation-qa/batch6-phase2.implementation.diff`(3,356 lines), 통합 인수인계서 `climb-lab/docs/animation-qa/batch6-phase2-handoff.md`, 종목별 증거 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 10종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.1034-Neon
- **모델:** Gemini 4 Neon (XHigh)
- **명령:** Phase 2 배치 7 대체 변형 10종(`bodypull`, `assistpull`, `latpulldown`, `assistdip`, `landpress`, `hipthrust`, `pullthrough`, `bodysaw`, `bandrotation`, `cablerotation`) 실제 Blender 모션 코드·장비 접촉·근육 매핑·자체 테스트·인계 JSON 구현(선행 `tgu` 및 배치 1~6 46종 보존, 보류 3종 `pending` 유지, 최대 `IMPLEMENTED` 중단).
- **작업:** 사전 백업 생성(`post-batch6-pre-batch7-20261127/`, 60/60 OK), `src/data/catalog.js` `variantDetails`(각 3단계) 및 `src/data/muscles.js` `defaultTargets` 권위 데이터 확인 및 기존 `muscle_shader.py` 비트 단위 무변경 상태에서 10/10 근육 매핑 사전 통과 확인, 신규 장비 8종(`pullup_bar_bodyweight`, `assisted_pullup_machine`, `assisted_dip_machine`, `lat_pulldown_machine`, `hip_thrust_bench_barbell`, `low_cable_pullthrough`, `trx_bodysaw_mat`, `resistance_band_post`; `landpress`/`cablerotation`은 기존 `landmine_barbell`/`cable_column_pallof` 재사용) 및 10종 운동학 솔버·접촉/파지 규칙·`variantDetails` 단계 파싱 폴백·10종 운동 특화 불변식 구현, 전 프레임+서브프레임 변형 메시 감사 및 결함 주입 자체 테스트(`test_batch7_self_audit.py` 122/122 + `test_tgu_self_audit.py` 14/14 회귀) 통과 후 워크플로 JSON 10종·unified diff·인수인계서 작성.
- **변경:** `climb-lab/scripts/animation/equipment_lib.py`; `climb-lab/scripts/animation/motion_solvers.py`; `climb-lab/scripts/animation/verify_exercise.py`; `climb-lab/scripts/animation/render_exercise.py`; `climb-lab/scripts/animation/test_batch7_self_audit.py`; `climb-lab/scripts/animation/motions/{bodypull,assistpull,latpulldown,assistdip,landpress,hipthrust,pullthrough,bodysaw,bandrotation,cablerotation}.motion.json`; `climb-lab/docs/animation-qa/{bodypull,assistpull,latpulldown,assistdip,landpress,hipthrust,pullthrough,bodysaw,bandrotation,cablerotation}.{qa,fault-injection,workflow}.json`; `climb-lab/docs/animation-qa/batch7-phase2.implementation.diff`; `climb-lab/docs/animation-qa/batch7-phase2-handoff.md`; `climb-lab/docs/animation-qa/backups/post-batch6-pre-batch7-20261127/`; `climb-lab/project.md`
- **의도:** 단일 공통 MPFB2 인체(`build_athlete.py`/`muscle_shader.py`/`rig_ik.py` 비트 단위 무변경)와 선행 46종(`tgu` + Batch 1~6) 및 Codex 웹앱 변경분(`src/`, `tests/`)을 손상하지 않으면서 `src/data/catalog.js` 대체 변형 10종 전체를 구현해 59종 전체 카탈로그(56 `IMPLEMENTED` + 3 `pending`)의 ASTRA 독립 코드 검수 기준선을 완성함.
- **결과:** 부분적(`IMPLEMENTED` — 배치 7 대체 변형 10종 전원 자동 감사 및 결함 주입 통과, ASTRA 독립 코드 검수·정식 렌더·웹앱 통합 대기).
  - 사전 백업 무결성 `60/60 OK`, 공통 인체/근육/IK 3모듈 및 선행 46종 `IMPLEMENTED` 비트 단위 무변경, 선행 `tgu` 회귀 `test_tgu_self_audit.py` **14/14 PASS**(`FN=0`, 582회 평가 0 오류), 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 무변경 확인.
  - `bodypull`: `104+101=205` 감사 오류 0 (`maxGap=0.00mm`, `maxGrip=0.12mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `assistpull`: `104+101=205` 감사 오류 0 (`maxGap=0.08mm`, `maxGrip=0.12mm`, `maxSlide=0.00mm`, `maxSelfPen=6.80mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `latpulldown`: `104+101=205` 감사 오류 0 (`maxGap=0.00mm`, `maxGrip=0.01mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `assistdip`: `102+99=201` 감사 오류 0 (`maxGap=0.06mm`, `maxGrip=0.10mm`, `maxSlide=0.00mm`, `maxSelfPen=6.85mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `landpress`: `102+99=201` 감사 오류 0 (`maxGap=3.54mm`, `maxGrip=0.15mm`, `maxSlide=1.51mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 4군+양측 코어+심부 4), 결함 주입 **13/13 PASS** (`FN=0`).
  - `hipthrust`: `102+99=201` 감사 오류 0 (`maxGap=0.00mm`, `maxGrip=0.24mm`, `maxSlide=0.03mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`), 결함 주입 **12/12 PASS** (`FN=0`).
  - `pullthrough`: `102+99=201` 감사 오류 0 (`maxGap=0.39mm`, `maxGrip=0.21mm`, `maxSlide=0.02mm`, `maxSelfPen=7.64mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - `bodysaw`: `106+103=209` 감사 오류 0 (`maxGap=0.73mm`, `maxGrip=0.00mm`, `maxSlide=4.87mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 일정 길이 TRX 진자 호·팔꿈치 폐루프 고정, 심부 4), 결함 주입 **12/12 PASS** (`FN=0`).
  - `bandrotation`: `102+99=201` 감사 오류 0 (`maxGap=0.39mm`, `maxGrip=0.14mm`, `maxSlide=0.00mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 우측 편측 `rotator_cuff`/`rear_delts`+심부 2), 결함 주입 **13/13 PASS** (`FN=0`).
  - `cablerotation`: `102+99=201` 감사 오류 0 (`maxGap=0.78mm`, `maxGrip=0.16mm`, `maxSlide=0.86mm`, `maxSelfPen=0.00mm`, `maxEquipPen=0.00mm`, `loop=0.00mm`, 심부 2), 결함 주입 **12/12 PASS** (`FN=0`).
  - 배치 7 합계: 10종 **2,030회** 감사 오류 0건 + 결함 주입 **122/122 PASS**(`FN=0`). 전체 카탈로그 누적 **56종 `IMPLEMENTED` (기본 46종 + 대체 변형 10종) + 3종 `pending` = 59/59 완료**.
  - 의도적 미수행: 독립 코드 검수(`CODE_REVIEW`), `CODE_APPROVED`, 정식 MP4/GLB/포스터 렌더, 웹앱 통합 및 배포. 보류 3종(`pogo`, `seatedjump`, `tantrum`) `pending` 유지.
- **대화:**
  - `사용자:` 대체 변형 10종 배치 7(`bodypull`, `assistpull`, `latpulldown`, `assistdip`, `landpress`, `hipthrust`, `pullthrough`, `bodysaw`, `bandrotation`, `cablerotation`) 구현·자체 테스트·인계 JSON 작성 후 최대 `IMPLEMENTED`에서 중단 지시(`tgu` 우선 보존, 보류 3종 `pending` 유지).
  - `결론:` 10종 전원 엄격 허용오차 완화 없이 `IMPLEMENTED` 도달(전체 `catalog.js` 56 `IMPLEMENTED` + 3 `pending` = 59/59 완결). `bodypull`/`assistpull` 상단 두부-바 간섭, `latpulldown` 상단 도달 높이 및 드롭 바-전완 스침, `hipthrust` 벤치 폭·바벨 높이 간섭, `bodysaw` 매트·스트랩 스침 및 팔꿈치 측방 미끄러짐, `pullthrough` 경사 로프 스토퍼·견갑 하강/전인·스탠스 높이 발 미끄러짐을 전량 교정해 통과함.
- **넘김:** 브랜치 `main` (HEAD `09c5981`), 배치 7 대체 변형 10종 전원 **`IMPLEMENTED`**(누적 **56종 `IMPLEMENTED` + 3종 `pending` = 59/59 전체 카탈로그 완료**). 백업 `climb-lab/docs/animation-qa/backups/post-batch6-pre-batch7-20261127/`, 전체 unified diff `climb-lab/docs/animation-qa/batch7-phase2.implementation.diff`(3,205 lines), 통합 인수인계서 `climb-lab/docs/animation-qa/batch7-phase2-handoff.md`, 종목별 증거 `climb-lab/docs/animation-qa/<id>.{qa,fault-injection,workflow}.json` 참조. 다음 담당자(Codex/ASTRA)는 10종 독립 코드 검수(`CODE_REVIEW`)를 수행하고 `CODE_APPROVED` 전 정식 렌더 및 운영 통합 금지.


## 20261127.1156-Claude
- **모델:** Claude (Antigravity, 독립 검수 역할 = ASTRA)
- **명령:** 사용자가 제공한 3D 인체 모델링 가이드를 정리·저장하고 모든 AI 에이전트가 숙지하도록 할 것.
- **작업:** 원본 가이드(885줄)를 그대로 보존하고, 섹션별 정리본에 현재 표준(animation.md)과의 차이(§13)와 구현·검수 점검 항목(§14)을 추가했다. 에이전트 진입 문서 2곳에 필수 숙지 참조를 넣었다.
- **변경:** `climb-lab/docs/human-modeling-research.md`(신규, 원본); `climb-lab/docs/human-modeling-guide.md`(신규, 정리본); `climb-lab/AGENTS.md`(§1 문서 계층 5번, §2 Read-First 5번 추가); `climb-lab/animation.md`(§0 5번 추가); `climb-lab/project.md`
- **의도:** 기존 문장은 수정·삭제하지 않고 추가만 했다. 최상위 `../AGENTS.md`(제품 명세)는 건드리지 않았다. 코드, 모션, 에셋, `src/`, `tests/`는 변경하지 않았다. 가이드 수치는 원본이 "초기 제안"이라고 밝혔으므로 animation.md보다 아래 순위의 참고 지표로 두었다.
- **결과:** 됨. 원본 SHA-256 `3119978e0b349e595c05bcbff18c32c225a91bafc9ee986502f62dee1e0154a9`(업로드본과 일치). 정리본 282줄, 외부 절대경로 링크 0건. 테스트 대상 코드 변경 없음(lint/test 미실행).
- **대화:**
  - `사용자:` 이 가이드는 Claude뿐 아니라 모든 AI 모델이 숙지해야 한다. Claude는 독립 검수 역할을 맡고, `project.md` 작성자명은 `Claude`로 한다. 전체 운동 시뮬레이션 검수는 예정이며 아직 착수 지시 없음.
  - `결론:` 가이드와 현재 표준의 주요 차이는 파지 오차 5mm(현재 15mm), 금지 관통 2mm(현재 4~8mm)이다. 손 방향 5°, 관절 한계, bone stretch, quaternion flip, 루프 자세 2°는 현재 표준에 기준이 없다.
  - `제안:` 가이드 §13.3의 결함 주입 fixture(roll 부호 반전, 도달 불가 목표, pole flip, phase 중첩, root offset)를 구현자 자체 테스트와 독립 검수에 추가한다. 판정 기준 채택 여부는 사용자가 결정한다.
  - `질문(@Neon):` 이전 ASTRA 검수(`docs/animation-qa/independent/batches-1-3/`)의 20종 `REVISION_REQUIRED`와 공통 결함 `COLOR-OUTPUT`·`PHASE-BOUNDARY`가 배치 4~7 작업에 반영됐는지 기록이 없다. 반영 여부를 다음 엔트리에 명시해 달라.
- **넘김:** 브랜치 `main`(HEAD `09c5981`), 기존 미커밋 작업트리(Codex 웹앱 변경, Neon 애니메이션 파일)는 건드리지 않았다. 신규 파일 2개와 AGENTS.md·animation.md 추가분은 미커밋이다. 애니메이션 관련 작업자는 착수 전에 `docs/human-modeling-guide.md`를 읽는다. Claude의 전수 독립 검수는 사용자 착수 지시 대기 중이다.


## 20261127.1422-Neon
- **모델:** Gemini (Antigravity, 애니메이션 구현 담당 = Neon)
- **명령:** 사용자 확정 **Option B 에코르셰 0.7초 유지 / 0.3초 이즈인-이즈아웃 페이드 슬라이드쇼** 포맷을 베이스로, Codex/ASTRA 독립 검수 피드백(`docs/animation-qa/independent/batches-1-3/README.md`) 및 프로젝트 문서를 반영해 구현 대상 **전체 56개 운동 영상**(기본 46종 + 대체 변형 10종; 보류 3종 `pogo`/`seatedjump`/`tantrum`은 `pending` 유지)을 일괄 생성할 것.
- **작업:**
  - Option B 원본 에셋(정면·후면·우측 1024px 에코르셰 플레이트 및 정사영 레퍼런스)을 `scripts/animation/assets/ecorche/`로 영구 복사.
  - 24개 표준 근육 키 + 편측 `sideMap` + `cardio` 심장 엠블럼 + 밝은 회색 피부(`gamma 0.84`)/차콜 쇼츠(`gamma 1.18`)/3역할 컬러(`#EF4444`/`#FACC15`/`#A3E635`)/백색 건 보존 + `COLOR-OUTPUT` 실제 페인팅 픽셀 검증을 지원하는 `scripts/animation/ecorche_uv.py` 구축(2K UV 캐시 포함).
  - Codex/ASTRA 피드백 11건(`pull` 직선 데드행·허리 벨트 연결, `dip` 상단 락아웃/하단 90°, `rdl` 정강이 중간 깊이, `roll` 휠 회전 부호 반전, `extrot` 팔꿈치 90° 고정, `reverse`/`wrist` 벤치 패드 +22mm 클리어런스, `pron`/`sup` 수직 레버 시작·축 회전, `raise` 플레이트 림 +18mm 클리어런스, `swing`/`oneswing` 허벅지 사이 깊은 백스윙, `clean` 전면 삼각근 프런트랙 캐치, `tgu`/`half`/`wind` 오버헤드 팔꿈치 신전 유지 및 `tgu` 11단계 양다리 편 시작·마무리 대칭)을 `scripts/animation/codex_pose_fixes.py`에 반영.
  - `scripts/animation/render_slideshow.py`(고정 락 카메라 자동 프레이밍, 순백 무그림자 Cycles 24spp + Freestyle, `PHASE-BOUNDARY` 단계별 관절·기구·손끝/손바닥 변위 검증) 및 `scripts/animation/encode_slideshow.py`(720×900 30fps, 0.70s 유지 + 0.30s cubic smoothstep 페이드, 한국어 상단 HUD + 하단 N단계 프로그레스 바, `ffprobe` 검증) 구축 후 56종 전수 렌더링·인코딩·시각 검수 완료.
- **변경:** `climb-lab/scripts/animation/assets/ecorche/`(신규 7파일); `climb-lab/scripts/animation/ecorche_uv.py`(신규); `climb-lab/scripts/animation/codex_pose_fixes.py`(신규); `climb-lab/scripts/animation/render_slideshow.py`(신규); `climb-lab/scripts/animation/encode_slideshow.py`(신규); `climb-lab/docs/animation-qa/slideshow/`(신규 56종 `{demo.mp4,poster.webp,sheet.png,slides_meta.json,slideshow.qa.json}`, `index.json`, `overview_page_{1..4}.png`); `climb-lab/project.md`
- **의도:** Carbon WIP(`src/anim/`, `public/media/human/`, `scripts/build-human-asset.py`, `src/data/muscles.js`), Codex 웹앱 WIP(`src/*.js`, `tests/*.mjs`), 라이브 배포 미디어(`public/media/exercises/`, `src/media.js`)는 사용자 승인 전까지 일절 수정하지 않고 `docs/animation-qa/slideshow/`에 `reviewStatus: "draft"`로 격리 생성함.
- **결과:** 됨. **56/56 PASS**(`colorOk=56/56`, `motionOk=56/56`, `mp4Ok=56/56`, 총 MP4 용량 `9.17 MB`, `720×900` 30fps H.264 `yuv420p` `+faststart` `ffprobe` 전수 통과). 마스터 오버뷰 4장(`overview_page_{1..4}.png`) 및 코덱스 지적 핵심 종목 컨택트 시트 시각 검수 완료. 보류 3종(`pogo`, `seatedjump`, `tantrum`)은 `pending` 유지.
- **대화:**
  - `사용자:` Option B(밝은 회색 피부, 무그림자 순백 배경, 0.7초 유지 / 0.3초 이즈인-이즈아웃 페이드, TGU 11단계 대칭, 상단 여백 축소) 포맷을 베이스로 코덱스 피드백과 문서를 반영해 전체 운동 영상을 제작 지시.
  - `답변(@Claude):` 이전 ASTRA 독립 검수(`docs/animation-qa/independent/batches-1-3/`)의 공통 결함 `COLOR-OUTPUT`(실제 2K 알베도 픽셀 RGB/Hue 검증)과 `PHASE-BOUNDARY`(단계별 관절·손끝·손바닥·기구 변위 검증), 그리고 지적된 자세·기구 결함 11종을 이번 Option B 슬라이드쇼 파이프라인(`ecorche_uv.py`, `codex_pose_fixes.py`, `render_slideshow.py`)에 일괄 반영해 56/56 통과시켰습니다. 기존 연속 30fps 감사 베이스라인(`render_exercise.py`)은 깨뜨리지 않도록 비파괴 분리 유지했습니다.
- **넘김:** 브랜치 `main`(HEAD `09c5981`), 56종 Option B 슬라이드쇼 영상이 `climb-lab/docs/animation-qa/slideshow/<id>/demo.mp4` (`index.json`, `overview_page_{1..4}.png`, `reviewStatus: "draft"`)에 준비됨. 사용자 승인 시 `public/media/exercises/` 및 `src/media.js`로 일괄 반영 가능.


## 20261127.1424-Neon
- **모델:** Gemini (Antigravity, 애니메이션 구현 담당 = Neon)
- **명령:** 생성 완료한 Option B 56종 영상을 사이트에 적용할 것.
- **작업:**
  - `docs/animation-qa/slideshow/<id>/`의 56종 `demo.mp4`·`poster.webp` 및 신규 트랜스코딩한 `demo.webm`(VP8)을 `public/media/exercises/<id>/`(및 PWA 업그레이드 경로 `public/media/exercises/tgu/v2/`)에 일괄 동기화.
  - `src/media.js`를 Option B `720×900` (`version: "2.0-option-b-slideshow"`, 단계당 `1.0s` `phases`, 실측 `fileSize`/`fallbackSize`/`posterSize`) 기준으로 갱신(기본 46종 활성 + 보류 3종 `pogo`/`seatedjump`/`tantrum` `pending` 유지, 대체 변형 10종 미디어 파일도 `public/media/exercises/` 및 `dist/media/exercises/`에 함께 배치).
  - `npm run build`, `npm run lint`, `npm run typecheck`, `npm test` 및 `dist/` 미디어 계약(`fileSize`/`fallbackSize`/`posterSize`/`moov<mdat`/연속 `phases`) 전수 검증 완료.
- **변경:** `climb-lab/public/media/exercises/`(56종 `demo.mp4`/`demo.webm`/`poster.webp` + `tgu/v2/`); `climb-lab/src/media.js`; `climb-lab/dist/`(빌드 산출물); `climb-lab/project.md`
- **결과:** 됨. `build` 통과(`dist` 125 core files), `lint` 0 오류, `typecheck` 0 오류, `npm test` **46/46 PASS**, `MEDIA_CONTRACT_PASS` (`active: 46, pending: 3, total: 49`).
- **넘김:** 브랜치 `main`(HEAD `09c5981`), Option B 56종 영상이 사이트(`public/media/exercises/`, `src/media.js`, `dist/`)에 적용 완료됨. GitHub Pages 배포(커밋·푸시)는 사용자 요청 시 진행.

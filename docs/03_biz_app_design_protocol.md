# Universal Biz App 디자인 프로토콜 (v1.0)
*Reference Standard: `Weekend Quest!` Architecture & Motion System*

이 문서는 `Weekend Quest!`를 표준 레퍼런스로 삼아, 향후 개발할 모든 상업용·비즈니스 웹앱(PWA)에 일관되게 적용할 수 있는 **범용 설계·디자인·개발 프로토콜**입니다.

---

## 1. 표준 기술 스택 프로토콜
* **Core:** Next.js (App Router + TypeScript) + Tailwind CSS + PWA
* **Motion:** Framer Motion (단일 모션 라이브러리로 Spring, Drag, Layout, SVG Morph 통합)
* **State & i18n:** Zustand + 정적 JSON 번들 (0ms 언어 전환)
* **Backend/Deploy:** Firebase (Auth/Firestore) + Vercel (Zero-config CI/CD)

---

## 2. 전역 코드 및 파일 관리 프로토콜
1. **100% 영문 코드베이스:** 모든 디렉터리, 파일, 컴포넌트, 변수, 타입은 영문으로만 작성한다.
2. **비영문 격리 규칙:** 기획 초안이나 한글/일문 임시 파일은 반드시 `src/legacy_non_english/`에 보관하고, 프로덕션 번들에는 영문 변환된 파일만 포함한다.
3. **모듈화 폴더 구조:**
   * `src/layouts/{mobile_portrait, mobile_landscape, desktop}/` — 3개 뷰포트 완전 분리.
   * `src/i18n/{en, ko, ja}.json` — 디폴트 영어, 키 구조 1:1 강제 일치.
   * `src/components/lab/` — 모든 프로젝트에 내부 **Animation Lab(컴포넌트 쇼케이스)** 페이지를 포함해 QA 및 디자인 검수 속도를 높인다.

---

## 3. 상업용 UI 디자인 시스템 프로토콜
* **밝은 상업적 톤(Bright Commercial Vibe) 기본값:**
  * 차가운 순백(`#FFFFFF`)만 쓰기보다, 브랜드 성격에 맞는 미세한 틴트 캔버스(예: 웜 크림 `#FAF7F2` 또는 쿨 그레이 `#F2F4F6`) 위에 순백 카드(`#FFFFFF`)를 올려 시각적 계층(Depth)을 만든다.
* **3단계 시각적 위계:**
  1. **Canvas:** 눈이 편안한 저채도 배경.
  2. **Surface Card:** `rounded-3xl` + 부드러운 그림자(`rgba(30,41,59,0.07)`).
  3. **Action Accent:** 핵심 CTA와 활성 카드에만 고채도 그라데이션 사용.
* **이미지 & 에셋 조합 공식:**
  * 데이터·유틸리티 영역 → 깔끔한 벡터/모션 아이콘(`Lordicon`, `Lucide`).
  * 감성·콘텐츠 영역 → 고화질 실사(`Unsplash`) + 하단 가독성 그라데이션 오버레이.

---

## 4. 모션 UX 설계 우선순위 프로토콜
애니메이션은 장식이 아니라 **사용자 이해를 돕는 도구**로 아래 우선순위에 따라 적용한다.
1. **Navigation (이동 이해):** `Slide`, `Fade`, `Hero / Shared Element`
2. **Feedback (조작 피드백):** `Scale Down`, `Ripple`, `Shake`(오류)
3. **Attention (시선 유도):** `Breathing Halo`, `Pulse`, `Glow`
4. **State Change (상태 변화):** `SVG Morphing`, `Flip Card`, `Reorder Snap`
5. **Loading (대기 완화):** `Skeleton + Shimmer` (단순 스피너 지양)
6. **Reward (보상·재방문):** `Rubber Stamp Slam`, `Confetti`, `Count Up`, `Reward Box Unbox`

* **표준 타이밍 가이드:**
  * 마이크로 피드백(버튼/칩): `0.15s ~ 0.2s`
  * 카드/모달 전환: `Spring (stiffness: 300~360, damping: 24~28)`
  * 보상/축하 모션: `0.5s ~ 2.0s` (유저 조작을 막지 않는 비차단형 권장)

---

## 5. 출시 전 필수 QA 체크리스트
- [ ] 영문 이외의 파일명/코드가 `src/legacy_non_english/` 외부에 존재하지 않는가?
- [ ] `EN / KO / JA` 토글 시 레이아웃 깨짐(텍스트 넘침) 없이 0ms로 전환되는가?
- [ ] `Mobile Portrait`, `Mobile Landscape`, `Desktop` 3개 레이아웃이 각각 독립적으로 자연스럽게 표시되는가?
- [ ] 모든 입력 오류에 명확한 피드백(`Shake` + 메시지)이 작동하는가?
- [ ] 모바일 브라우저에서 PWA "홈 화면에 추가"가 정상 작동하는가?
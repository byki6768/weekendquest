# Universal Animation App Effects Total Guidebook

향후 다양한 앱을 개발할 때 즉시 참조하고 조합할 수 있도록 **핵심 애니메이션 모션 효과, 프레임, 아이콘, 물리 인터랙션**을 총정리하고, **무료(상단) 및 유료(하단) 레퍼런스 사이트**를 정리한 종합 가이드북입니다.

---

## Part 1. 애니메이션 모션 효과 총정리 (카테고리별)

### 1. 이동 & 물리 기반 (Movement & Physics)
* **Drag & Drop / Reorder:** 사용자가 카드·위젯 순서를 직접 변경 (예: 신용카드 지갑, 칸반 보드).
* **Edge-Snapping:** 플로팅 버튼을 드래그 후 놓으면 가장 가까운 화면 가장자리로 자석처럼 붙음.
* **Momentum & Spring Deceleration:** 빠른 관성 회전/스크롤 후 탄성으로 부드럽게 감속 (예: 가챠 룰렛).
* **Tinder Swipe Physics:** 드래그 거리(`x`)에 비례해 카드가 회전(`rotate`)하고 `LIKE`/`PASS` 스탬프가 서서히 나타남.

### 2. 크기 & 시선 유도 (Scale & Attention)
* **Scale Up (Hover) / Scale Down (Tap):** 버튼·카드의 촉각적(Tactile) 반응.
* **Breathing Halo / Pulse:** 핵심 CTA 버튼이 숨 쉬듯 천천히 커졌다 작아지며 은은한 후광을 발산.
* **Shake (Error):** 필수 입력 누락 또는 인증 실패 시 좌우로 빠르게 진동.

### 3. 3D & 공간감 (3D & Depth)
* **3D Flip Card:** 앞면(요약/질문)과 뒷면(상세/MBTI 반대 성향)을 Y축 180도 회전으로 전환.
* **3D Tilt + Light Sheen:** 마우스 커서 위치에 따라 카드가 입체적으로 기울고 빛 반사가 따라다님.
* **Parallax Scroll:** 스크롤 시 배경 이미지와 전경 텍스트의 이동 속도를 다르게 하여 깊이감 부여.

### 4. 최신 UI & 액체/모핑 (Modern UI & Morphing)
* **Liquid Wave Motion:** 게이지나 배터리 내부에서 SVG 파도가 출렁이며 수위가 변함.
* **SVG Path Morphing:** 상태 값(에너지, 볼륨 등)에 따라 아이콘이나 표정의 벡터 경로가 부드럽게 변형.
* **Shared Element (Hero) Transition:** 목록의 카드가 상세 화면의 헤더 이미지로 끊김 없이 확장.
* **Tear-to-Start (Perforation Rip):** 점선을 따라 손가락으로 티켓을 찢어 다음 액션을 트리거하는 물리 인터랙션.

### 5. 로딩 & 데이터 (Loading & Data)
* **Skeleton + Shimmer:** 콘텐츠 형태를 미리 보여주는 프레임 위로 빛이 흐르는 효과.
* **Count Up:** 경험치(XP), 금액, 통계 숫자가 목표치까지 빠르게 올라가는 애니메이션.

### 6. 게임화 & 보상 (Gamification & Reward)
* **Rubber Stamp Slam:** 도장이 큰 크기에서 빠르게 축소되며 바운스로 찍히는 연출.
* **Confetti / Particle Burst:** 목표 달성 시 화면 전체에 컬러 파티클이 흩날림.
* **Reward Box Spring Unbox:** 숨겨진 업적 달성 시 선물 상자가 튀어 오르며 탭으로 개봉되는 연출.

---

## Part 2. 실무 필수 레퍼런스 사이트 (무료 우선 → 유료)

### [무료 우선 추천 사이트 — Free & Freemium]

| 순위 | 사이트명 | URL | 주요 제공 리소스 | 추천 활용처 |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **LottieFiles** | https://lottiefiles.com | 무료 JSON/Lottie 애니메이션 (로딩, Confetti, 체크, 캐릭터) | 앱 전반의 가벼운 벡터 모션 |
| **2** | **Lordicon** | https://lordicon.com | 움직이는 라인/컬러 모션 아이콘 (Hover/Click 트리거) | 로비 메뉴, 탭바, 기능 아이콘 |
| **3** | **Rive** | https://rive.app | 인터랙티브 상태 머신 애니메이션 (드래그, 토글, 표정) | 고난도 반응형 UI 및 게임화 캐릭터 |
| **4** | **Unsplash** | https://unsplash.com | 상업적 무료 고화질 실사 사진 + 무료 API | 상세 보고서 배경, 여행/카페 썸네일 |
| **5** | **Storyset (Freepik)** | https://storyset.com | 색상 커스텀 및 CSS/SVG 애니메이션 내장 일러스트 | 온보딩, 빈 화면(Empty State) |
| **6** | **Framer Motion Docs** | https://motion.dev | React/Next.js용 물리 애니메이션 공식 예제 | 카드 지갑, 드래그, 레이아웃 전환 코드 |
| **7** | **Iconduck / Lucide** | https://lucide.dev / https://iconduck.com | 깔끔한 오픈소스 SVG 아이콘 세트 | 전역 UI/HUD 기본 아이콘 |
| **8** | **Dribbble / Behance** | https://dribbble.com / https://behance.net | 최신 UI 모션 컨셉 및 마이크로 인터랙션 쇼케이스 | 초기 디자인 컨셉 및 모션 아이디어 |
| **9** | **Awwwards** | https://awwwards.com | 최신 웹 인터랙션, Parallax, 3D 모션 수상작 | 데스크톱/랜딩 페이지 고도화 |

### [유료 / 프로페셔널 사이트 — Paid & Subscription]

| 순위 | 사이트명 | URL | 주요 제공 리소스 | 추천 활용처 |
| :---: | :--- | :--- | :--- | :--- |
| **1** | **Mobbin (Pro)** | https://mobbin.com | 실제 글로벌 상용 앱(Airbnb, Revolut, Toss 등) 전체 화면 플로우 및 모션 영상 | 상업용 UX/UI 벤치마킹 최강자 |
| **2** | **Page Flows (Pro)** | https://pageflows.com | 유저 저니(온보딩, 결제, 검색 등)별 실제 애니메이션 녹화본 | 화면 전환 및 인터랙션 흐름 설계 |
| **3** | **GSAP Club (ScrollTrigger+)** | https://gsap.com | 초정밀 스크롤 패럴랙스, SVG Morphing, 물리 플러그인 | 고난도 상업용 웹 애니메이션 |
| **4** | **Spline (Pro)** | https://spline.design | 웹/PWA에 바로 임베드 가능한 인터랙티브 3D 오브젝트 | 3D 아이콘, 3D 카드, 프리미엄 히어로 섹션 |
| **5** | **UI8 / Framer Templates** | https://ui8.net | 상업용 완성형 디자인 시스템, 3D 아이콘 팩, 모션 키트 | 빠른 상용 디자인 프로토타이핑 |
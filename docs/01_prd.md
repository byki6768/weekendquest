# Weekend Quest! — 상세 기획서 (PRD v2.0)

## 1. 프로젝트 개요
* **앱 이름:** `Weekend Quest! - 이번 주말엔 뭘하지?`
* **핵심 컨셉:** 정적인 메뉴 화면에서 완전히 탈피하여, **신용카드 지갑(Card Wallet) UI**와 **5가지 차별화된 능동형 애니메이션 모션**을 통해 주말 활동을 추천받고 즐기는 게임화(Gamification) 라이프스타일 웹앱(PWA).
* **전략적 목표:**
  1. 실제 상업 배포(Vercel)가 가능한 완성도 높은 주말 활동 추천 앱 구현.
  2. 향후 개발할 모든 비즈니스/컨슈머 앱의 **‘애니메이션·UX·반응형·다국어 표준 샘플 앱’**으로 활용.

---

## 2. 기술 스택 및 아키텍처
* **프레임워크:** Next.js (App Router, TypeScript) + PWA (`@ducanh2912/next-pwa`)
* **스타일링:** Tailwind CSS
* **애니메이션 엔진:** Framer Motion (Spring, Reorder, Drag Physics, AnimatePresence, SVG Morphing)
* **상태 관리 & 다국어:** Zustand (0ms 즉시 언어 전환 및 레이아웃 상태 관리)
* **백엔드 & AI:** Firebase (Guest 세션, 스탬프 여권, 업적 배지 저장) + Google Gemini API (MBTI·에너지·일정 기반 맞춤 액티비티 생성)
* **배포:** Vercel

---

## 3. 전역 개발 기본 기준 (Mandatory Rules)
1. **영문 코딩 원칙:** 모든 소스 코드, 변수명, 컴포넌트명, 폴더명, 파일명은 **100% 영어**로 작성한다. 비영문 초안이나 번역 전 리소스는 반드시 `src/legacy_non_english/` 폴더에 격리 보관 후 영문 변환하여 사용한다.
2. **3개 국어 즉시 전환 (i18n):** 모든 UX, UI, HUD 텍스트는 영어(`en`, 디폴트), 한국어(`ko`), 일본어(`ja`) 3개 언어로 분리 저장하며, 언어 토글 클릭 시 새로고침 없이 즉시 전환된다.
3. **3개 화면 완전 분리 아키텍처:**
   * 디폴트는 **모바일 세로(`mobile_portrait`)**.
   * **모바일 가로(`mobile_landscape`)**와 **데스크톱(`desktop`)**은 CSS 미디어 쿼리에만 의존하지 않고 **완전히 별도의 레이아웃 컴포넌트 폴더**로 분리하여 전환 시 즉각적이고 최적화된 화면을 렌더링한다.

---

## 4. 전체 앱 흐름 (User Flow: S01 ~ S06 + 부가 화면)

```text
[S01 로비: 신용카드 지갑 덱]
   ├── (1) 그냥 AI가 선택해줘 클릭 ──▶ [주말 가챠 카드 룰렛] ──▶ 당첨 카드 확정
   └── (2)~(7) 카테고리 카드 클릭 ──▶ (미로그인 시) [S02 게스트 로그인 & 3D MBTI 플립] ──▶ 로비 복귀
                                   └── (로그인 완료 시) [S03 일정 & 에너지 배터리 다이얼]
                                                           │
                                                           ▼
                                               [S04 Google AI 분석 쉬머 로딩]
                                                           │
                                                           ▼
                                         [S05 한 손 스와이프 취향 매칭 (1일 2~3개 제안)]
                                                           │ (카드 선택 / 찜 포켓 열기)
                                                           ▼
                                       [S06 패럴랙스 상세 보고서 & 티켓 찢기(Tear-to-Start)]
                                                           │ (티켓 찢기 완료)
                                                           ▼
                                        [고무 도장 바운스 + Confetti + +150 XP + 스탬프 여권 저장]
```

---

## 5. 화면별 상세 기능 명세

### S01. 로비 화면 (Card Wallet Deck)
* **7개 카테고리 카드:**
  1. `01` Just Let AI Choose (그냥 AI가 선택해줘) — *클릭 시 가챠 룰렛 실행*
  2. `02` My Own Hobby (나만의 취미생활)
  3. `03` Outing with Friends (친구랑 외출 — 카페/레스토랑)
  4. `04` Home Movie Night (방구석 영화 보기)
  5. `05` Domestic Trip (기분 전환 국내 여행)
  6. `06` Best-Value Overseas Trip (가성비 최고 해외 여행)
  7. `07` Solo Cafe Hopping (나홀로 카페 순례)
* **핵심 인터랙션:**
  * 카드 겹침(Stack) / 펼침(Expand) 토글 애니메이션.
  * 마우스/터치 드래그 앤 드롭(`Reorder`)으로 카드 순서 자유 변경.
  * `[Reset Order]` 버튼 클릭 시 Spring 탄성으로 원래 순서(01~07) 복귀.
  * **자유 부착형 플로팅 메뉴:** 화면 내 어느 위치로든 드래그 가능하며, 손을 떼면 가장 가까운 좌/우측 가장자리로 자석처럼 스냅(Edge-Snapping).

### S02. 게스트 로그인 & MBTI 입력
* 게스트 별명 입력창 (미입력 시 좌우 `Shake` 경고 애니메이션).
* 4장의 **3D Flip 카드**(E/I, N/S, F/T, P/J)를 탭하여 앞뒤로 뒤집으며 MBTI 설정.
* 저장 완료 시 상단 Toast 알림 후 로비로 복귀.

### S03. 일정 선택 & 오늘의 에너지 배터리 다이얼
* **에너지 배터리 다이얼:** 10%(완전 방전/집콕) ~ 100%(에너지 폭발/야외) 슬라이더 조절.
  * 실시간으로 SVG 액체 파도가 출렁이며 차오르고, 캐릭터 표정과 카드 배경 톤이 모핑됨.
* **일정 선택 칩 6종:** `AI's Choice`(Breathing Halo 강조), `Friday`, `Saturday`, `Sunday`, `Weekend`, `Fri–Sun (3 Days)`.

### S04. AI 분석 로딩
* Google Gemini API 호출 대기 중 따뜻한 크림 톤의 **Skeleton + Warm Shimmer** 카드 UI와 회전하는 태양 아이콘 표시.

### S05. 한 손 스와이프 취향 매칭 (1일 2~3개 제안)
* AI가 제안한 액티비티 카드를 **좌측 드래그(PASS)** / **우측 드래그(LIKE)**로 분류.
* 우측 스와이프 시 상단 **찜 포켓(Saved Pocket)** 카운터가 통통 튀며 저장.
* `[Inspect Guide]` 클릭 시 S06 상세 보고서로 진입.

### S06. 패럴랙스 상세 보고서 & 티켓 찢기(Tear-to-Start)
* 선택한 Activity의 Unsplash 고화질 실사 이미지를 상단 백그라운드로 배치하고, 스크롤 시 배경이 느리게 움직이는 **Parallax** 효과 적용.
* 즐기는 방법(3단계 가이드), 출발 전 인터랙티브 체크리스트, 주말 무드 팁 제공.
* **티켓 찢기(Tear-to-Start):** 하단 탑승권의 가위 손잡이를 점선을 따라 끝까지 밀어 찢으면, 고무 도장이 묵직하게 찍히며(`Rubber Stamp Slam`) Confetti 폭죽 + `+150 XP` 카운트업 + **주말 스탬프 여권**에 자동 수집.

### 부가 화면: 스탬프 여권 / 이스터에그 업적 배지 / 모션 도감(Animation Lab)
* **스탬프 여권:** 티켓을 찢어 획득한 고무 도장 컬렉션 보관함.
* **숨겨진 이스터에그 4종:**
  1. 로비 카드 3회 이상 재정렬 → `완벽주의 정리왕`
  2. 플로팅 버튼 5회 연속 탭 → `호기심 대마왕`
  3. 가챠 룰렛 실행 → `운명의 개척자`
  4. 첫 티켓 찢기 완료 → `주말 파일럿`
  * 조건 달성 시 **선물 상자 언박싱(Reward Box Spring Unbox)** 팝업 등장.
* **모션 도감(Animation Lab):** 앱에 적용된 5가지 시그니처 모션과 핵심 UI 모션을 개별 테스트할 수 있는 쇼케이스 화면.

---

## 6. 추천 폴더 구조
```text
src/
├── app/
│   ├── api/quest/route.ts       # Google Gemini API 연동 엔드포인트
│   ├── layout.tsx               # PWA 메타데이터 & 글로벌 스타일
│   └── page.tsx                 # LayoutSwitcher 진입점
├── i18n/
│   ├── en.json                  # Default: English
│   ├── ko.json                  # Korean
│   └── ja.json                  # Japanese
├── store/
│   └── useAppStore.ts           # Zustand (lang, layoutMode, profile, stamps, badges, xp)
├── layouts/
│   ├── LayoutSwitcher.tsx       # 뷰포트 감지 + 수동 전환 제어
│   ├── mobile_portrait/         # [Default] 모바일 세로 전용 컴포넌트
│   ├── mobile_landscape/        # 모바일 가로 분할 뷰 전용 컴포넌트
│   └── desktop/                 # 데스크톱 사이드바+그리드 전용 컴포넌트
├── components/
│   ├── wallet/                  # Revolut 카드, Gacha 룰렛, 플로팅 메뉴
│   ├── quest/                   # Energy Dial, Swipe Card, Tear Ticket, Parallax Report
│   ├── gamification/            # Stamp Passport, Reward Box Unbox, Confetti
│   └── lab/                     # Animation Lab 쇼케이스
└── legacy_non_english/          # 비영문 초안 및 변환 대기 파일 격리 폴더
```
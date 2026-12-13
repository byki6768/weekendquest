# Screen Flow

Single-page state machine in `src/store/useAppStore.ts` (`screen`, `direction`). `ScreenHost` renders the active
screen with a direction-aware Slide & Fade. The lobby is layout-specific; all other screens are shared and adapt via
`resolvedLayout`.

```
lobby ──(card 01)──▶ Gacha modal ──(Go)──▶ ┐
  │                                         │
  └──(card 02..07, Hero transition)─────────┤
                                            ▼
                         profile exists? ── no ──▶ guestAuth (nickname + MBTI) ─┐
                                            │ yes                               │
                                            ▼                                   ▼
                                         timeframe (energy dial + 6 chips) ◀────┘
                                            │ Find my quest
                                            ▼
                                        aiLoading (min 2.3 s, Gemini or mock)
                                            ▼
                                        suggestions (swipe deck)
                                            │ Inspect Guide (Hero transition)
                                            ▼
                                         report (guide + checklist + tear ticket)

lab  ◀── floating menu / desktop sidebar (Animation Lab)
Modals (any screen): gacha, passport, badges, pocket
```

| Screen        | Component                                   | Back target   |
| ------------- | ------------------------------------------- | ------------- |
| `lobby`       | `layouts/<layout>/LobbyScreen`              | n/a           |
| `guestAuth`   | `components/quest/GuestAuthScreen`          | `lobby`       |
| `timeframe`   | `components/quest/TimeframeScreen`          | `lobby`       |
| `aiLoading`   | `components/quest/AiLoadingScreen`          | `timeframe`   |
| `suggestions` | `components/quest/SuggestionsScreen`        | `timeframe`   |
| `report`      | `components/quest/ReportScreen`             | `suggestions` |
| `lab`         | `components/lab/LabScreen`                  | `lobby`       |

Rules

- Guest profile is requested only once; afterwards `lobby -> timeframe` goes straight through.
- A first torn ticket gives +150 XP, unlocks Weekend Pioneer (+50 XP on claim) and therefore reaches Level 2.
- Hero transitions are skipped when motion is reduced.

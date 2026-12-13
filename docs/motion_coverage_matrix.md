# Motion Coverage Matrix

Every motion from the Animation Effects Guidebook, where it is used in the app, and its replayable demo in the
Animation Lab (`src/components/lab/demos.tsx`, 42 demos).

| Group      | Motion                | Where it appears                               | Lab demo id      |
| ---------- | --------------------- | ---------------------------------------------- | ---------------- |
| Navigation | Slide & Fade          | Every screen change (`ScreenHost`)             | `slide`          |
| Navigation | Hero / Shared Element | Lobby card -> auth/timeframe, Inspect Guide    | `hero`           |
| Navigation | Drawer / Sheet        | Modals, floating menu panel                    | `drawer`         |
| Navigation | Accordion             | Passport stamp details                         | `accordion`      |
| Feedback   | Scale Down            | Every button / card press                      | `scaleDown`      |
| Feedback   | Ripple                | `RippleButton`                                 | `ripple`         |
| Feedback   | Shake                 | Nickname validation                            | `shake`          |
| Feedback   | Toast                 | Saves, stamps, badges, reorder                 | `toast`          |
| Feedback   | Badge Bounce          | Saved Pocket counter                           | `badgeBounce`    |
| Attention  | Breathing Halo        | Gacha Spin, AI's Choice chip                   | `breathing`      |
| Attention  | Pulse                 | Counters, new items                            | `pulse`          |
| Attention  | Hover Glow            | Wallet card sheen                              | `glow`           |
| Attention  | Floating              | Photo placeholder icon, floating menu          | `floating`       |
| Attention  | Wobble                | Attention bell                                 | `wobble`         |
| Attention  | Spotlight             | First-run tutorial on the Gacha button         | `spotlight`      |
| State      | 3D Flip Card          | MBTI flip cards                                | `flip`           |
| State      | SVG Morphing          | Energy mood face                               | `morph`          |
| State      | Liquid Wave           | Energy battery dial                            | `liquid`         |
| State      | Gradient Motion       | Wallet card backgrounds                        | `gradientMotion` |
| State      | 3D Tilt + Sheen       | Wallet cards                                   | `tilt`           |
| State      | Parallax              | Report photo header                            | `parallax`       |
| State      | Glass Motion          | HUD chips, drag handles                        | `glass`          |
| Loading    | Spinner               | AI loading sun                                 | `spinner`        |
| Loading    | Skeleton + Shimmer    | AI loading cards                               | `shimmer`        |
| Loading    | Progress Bar          | AI loading, checklist, XP meter                | `progress`       |
| Loading    | Count Up              | XP meter, +150 XP                              | `countUp`        |
| Loading    | Animated Chart        | Passport XP by category                        | `chart`          |
| Physics    | Drag & Drop           | Card reorder                                   | `drag`           |
| Physics    | Edge Snapping         | Floating menu                                  | `snapEdge`       |
| Physics    | Reorder               | Lobby cards (Reorder / dnd-kit)                | `reorder`        |
| Physics    | Spring & Bounce       | Cards, modals, gacha winner                    | `spring`         |
| Physics    | Swipe Match           | Suggestions deck                               | `swipe`          |
| Physics    | Momentum Deceleration | Gacha roulette                                 | `momentum`       |
| Reward     | Tear-to-Start         | Boarding pass ticket                           | `tear`           |
| Reward     | Rubber Stamp Slam     | After tearing, Passport                        | `stamp`          |
| Reward     | Confetti              | Ticket tear, level up                          | `confetti`       |
| Reward     | Firework              | Level up                                       | `firework`       |
| Reward     | Sparkles              | Gacha reveal, reward box                       | `sparkles`       |
| Reward     | Reward Box Unbox      | Badge unlock                                   | `rewardBox`      |
| Reward     | XP Gain               | Report after tearing                           | `xpGain`         |
| Reward     | Level Up              | Every 200 XP                                   | `levelUp`        |
| Ambient    | Ambient Particles     | Optional sparkle / snow / rain (Lab)           | `ambient`        |

Accessibility: `motionPref` (System / Full / Reduced) drives `MotionConfig`, `html[data-motion]` and CSS keyframes.

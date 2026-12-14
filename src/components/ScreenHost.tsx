"use client";

import type { ComponentType } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { LabScreen } from "@/components/lab/LabScreen";
import { AiLoadingScreen } from "@/components/quest/AiLoadingScreen";
import { GuestSetupScreen } from "@/components/auth/GuestSetupScreen";
import { LoginScreen } from "@/components/auth/LoginScreen";
import { MyPageScreen } from "@/components/auth/MyPageScreen";
import { TraitsScreen } from "@/components/auth/TraitsScreen";
import { SignupEmailScreen, SignupPhoneScreen } from "@/components/auth/SignupFormScreen";
import { SignupScreen } from "@/components/auth/SignupScreen";
import { ReportScreen } from "@/components/quest/ReportScreen";
import { SuggestionsScreen } from "@/components/quest/SuggestionsScreen";
import { TimeframeScreen } from "@/components/quest/TimeframeScreen";
import { screenTransition, screenVariants } from "@/lib/motion/presets";
import type { ScreenId } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";

const SHARED_SCREENS: Record<Exclude<ScreenId, "lobby">, ComponentType> = {
  lab: LabScreen,
  login: LoginScreen,
  guestSetup: GuestSetupScreen,
  signup: SignupScreen,
  signupEmail: SignupEmailScreen,
  signupPhone: SignupPhoneScreen,
  mypage: MyPageScreen,
  traits: TraitsScreen,
  timeframe: TimeframeScreen,
  aiLoading: AiLoadingScreen,
  suggestions: SuggestionsScreen,
  report: ReportScreen,
};

/**
 * Hosts the active screen with a direction-aware Slide & Fade.
 * The lobby is layout-specific (passed in); every other screen is shared and adapts via `resolvedLayout`.
 */
export function ScreenHost({ Lobby }: { Lobby: ComponentType }) {
  const screen = useAppStore((state) => state.screen);
  const direction = useAppStore((state) => state.direction);
  const Active = screen === "lobby" ? Lobby : SHARED_SCREENS[screen];

  return (
    <AnimatePresence mode="wait" custom={direction} initial={false}>
      <motion.main
        key={screen}
        custom={direction}
        variants={screenVariants}
        initial="enter"
        animate="center"
        exit="exit"
        transition={screenTransition}
        data-testid={`screen-${screen}`}
        data-screen={screen}
        className="relative z-[2] h-full min-h-0 w-full"
      >
        <Active />
      </motion.main>
    </AnimatePresence>
  );
}

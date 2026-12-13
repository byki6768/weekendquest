"use client";

import { AnimatePresence } from "framer-motion";
import { BadgesModal } from "@/components/gamification/BadgesModal";
import { LevelsModal } from "@/components/gamification/LevelsModal";
import { LevelUpOverlay } from "@/components/gamification/LevelUpOverlay";
import { PassportModal } from "@/components/gamification/PassportModal";
import { RewardBoxOverlay } from "@/components/gamification/RewardBoxOverlay";
import { PocketModal } from "@/components/quest/PocketModal";
import { FloatingMenu } from "@/components/wallet/FloatingMenu";
import { GachaRoulette } from "@/components/wallet/GachaRoulette";
import { AUTH_SCREENS } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { Spotlight } from "./Spotlight";
import { ToastHost } from "./ToastHost";

/** Everything that floats above the screens, rendered inside the app stage so it is clipped to it. */
export function Overlays() {
  const modal = useAppStore((state) => state.modal);
  const onAuthScreen = useAppStore((state) => AUTH_SCREENS.includes(state.screen));
  return (
    <>
      {/* The login / sign-up forms use the whole stage; language is switched in their header instead. */}
      {!onAuthScreen && <FloatingMenu />}
      <AnimatePresence>
        {modal === "gacha" && <GachaRoulette key="gacha" />}
        {modal === "passport" && <PassportModal key="passport" />}
        {modal === "badges" && <BadgesModal key="badges" />}
        {modal === "pocket" && <PocketModal key="pocket" />}
        {modal === "levels" && <LevelsModal key="levels" />}
      </AnimatePresence>
      <Spotlight />
      <RewardBoxOverlay />
      <LevelUpOverlay />
      <ToastHost />
    </>
  );
}

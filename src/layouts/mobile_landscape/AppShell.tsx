"use client";

import { AmbientParticles } from "@/components/common/AmbientParticles";
import { BrandMark, LangToggle, MyPageButton, PocketButton, TraitsButton, XpMeter } from "@/components/common/Hud";
import { Overlays } from "@/components/common/Overlays";
import { ScreenHost } from "@/components/ScreenHost";
import { AUTH_SCREENS } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { LobbyScreen } from "./LobbyScreen";

/** Phone landscape shell: a single slim HUD row so the content gets nearly the whole height. */
export function AppShell() {
  const screen = useAppStore((state) => state.screen);
  const showHud = screen !== "report";
  return (
    <div className="flex h-dvh w-full justify-center desk-bg" data-layout="mobile_landscape">
      <div
        id="app-stage"
        className="relative flex h-full w-full max-w-[1024px] flex-col overflow-hidden stage-bg"
      >
        <AmbientParticles />
        {showHud && (
          <header className="relative z-[3] flex items-center gap-3 px-4 pt-2 pb-1.5">
            <BrandMark size="md" />
            {AUTH_SCREENS.includes(screen) ? (
              <>
                <span className="flex-1" />
                <LangToggle />
              </>
            ) : (
              <>
                <XpMeter className="ml-2 min-w-0 flex-1 basis-0" />
                <LangToggle />
                <TraitsButton />
                <MyPageButton />
                <PocketButton />
              </>
            )}
          </header>
        )}
        <div className="relative min-h-0 flex-1">
          <ScreenHost Lobby={LobbyScreen} />
        </div>
        <Overlays />
      </div>
    </div>
  );
}

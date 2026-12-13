"use client";

import { AmbientParticles } from "@/components/common/AmbientParticles";
import { TopHud } from "@/components/common/Hud";
import { Overlays } from "@/components/common/Overlays";
import { ScreenHost } from "@/components/ScreenHost";
import { AUTH_SCREENS } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { LobbyScreen } from "./LobbyScreen";

/** Phone portrait shell: single column, top HUD, centered on wider viewports. */
export function AppShell() {
  const screen = useAppStore((state) => state.screen);
  const showHud = screen !== "report";
  return (
    <div className="flex h-dvh w-full justify-center desk-bg" data-layout="mobile_portrait">
      <div
        id="app-stage"
        className="relative flex h-full w-full max-w-[520px] flex-col overflow-hidden stage-bg"
      >
        <AmbientParticles />
        {showHud && (
          <div className="relative z-[3]">
            <TopHud large={screen === "lobby"} auth={AUTH_SCREENS.includes(screen)} />
          </div>
        )}
        <div className="relative min-h-0 flex-1">
          <ScreenHost Lobby={LobbyScreen} />
        </div>
        <Overlays />
      </div>
    </div>
  );
}

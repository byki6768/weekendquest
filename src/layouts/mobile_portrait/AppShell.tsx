"use client";

import { AmbientParticles } from "@/components/common/AmbientParticles";
import { TopHud } from "@/components/common/Hud";
import { Overlays } from "@/components/common/Overlays";
import { ScreenHost } from "@/components/ScreenHost";
import { useCompactLandscape } from "@/hooks/useCompactLandscape";
import { cn } from "@/lib/cn";
import { AUTH_SCREENS } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { LobbyScreen } from "./LobbyScreen";

/** Phone portrait shell: single column, top HUD, centered on wider viewports. */
export function AppShell() {
  const screen = useAppStore((state) => state.screen);
  const showHud = screen !== "report";
  // Phone held sideways (only when this shell is forced in landscape): header, cards and buttons scroll together.
  const flow = useCompactLandscape() && screen === "lobby";
  return (
    <div className="flex h-dvh w-full justify-center desk-bg" data-layout="mobile_portrait">
      <div
        id="app-stage"
        className="relative flex h-full w-full max-w-[520px] flex-col overflow-hidden stage-bg"
      >
        <AmbientParticles />
        <div
          className={cn(
            "relative z-[3]",
            flow ? "scrollbar-none flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain" : "contents",
          )}
          data-testid={flow ? "landscape-scroll" : undefined}
        >
          {showHud && (
            <div className={cn("relative z-[3]", flow && "shrink-0")}>
              <TopHud large={screen === "lobby"} auth={AUTH_SCREENS.includes(screen)} />
            </div>
          )}
          <div className={cn("relative", flow ? "flex-none" : "min-h-0 flex-1")}>
            <ScreenHost Lobby={LobbyScreen} />
          </div>
        </div>
        <Overlays />
      </div>
    </div>
  );
}

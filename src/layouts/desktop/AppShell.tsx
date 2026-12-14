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

/**
 * Desktop shell: the app keeps its mobile look. A phone-sized, softly rounded frame floats on a pastel backdrop
 * instead of stretching to fill the window.
 */
export function AppShell() {
  const screen = useAppStore((state) => state.screen);
  const showHud = screen !== "report";
  // Phone held sideways: the header, cards and buttons scroll together (the lobby has no room for a fixed layout).
  const flow = useCompactLandscape() && screen === "lobby";
  return (
    <div className="desk-bg flex h-dvh w-full items-center justify-center p-4" data-layout="desktop">
      <div className="device-frame flex w-full max-w-[478px] flex-col" style={{ height: "min(100%, 898px)" }}>
        <div id="app-stage" className="stage-bg relative flex min-h-0 w-full flex-1 flex-col overflow-hidden rounded-[45px]">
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
          <div className="screen-glass" aria-hidden />
        </div>
      </div>
    </div>
  );
}

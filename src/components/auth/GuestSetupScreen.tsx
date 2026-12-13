"use client";

import { useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Loader2, UserRound } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { FlipCard } from "@/components/quest/FlipCard";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import { startGuest, type AuthErrorCode } from "@/lib/authClient";
import { vibrate } from "@/lib/effects";
import { MAX_NICKNAME } from "@/lib/identity";
import { shakeKeyframes, springs } from "@/lib/motion/presets";
import type { MbtiAxis } from "@/lib/types";
import { useAppStore } from "@/store/useAppStore";
import { TextInput } from "./fields";

const AXES: Array<{ axis: MbtiAxis; letters: [string, string] }> = [
  { axis: "ei", letters: ["E", "I"] },
  { axis: "ns", letters: ["N", "S"] },
  { axis: "ft", letters: ["F", "T"] },
  { axis: "pj", letters: ["P", "J"] },
];

/**
 * Guest start: a required nickname (it is the guest's ID) and the 3D MBTI flip cards.
 * Flow: lobby -> login -> this screen -> lobby.
 */
export function GuestSetupScreen() {
  const { t } = useT();
  const layout = useAppStore((state) => state.resolvedLayout);
  const navigate = useAppStore((state) => state.navigate);
  const pushToast = useAppStore((state) => state.pushToast);

  const [nickname, setNickname] = useState("");
  const [mbti, setMbti] = useState("ENFP");
  const [error, setError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const fail = (message: string) => {
    setError(message);
    setShake((count) => count + 1);
    vibrate([20, 30, 20]);
  };

  const submit = async () => {
    const name = nickname.trim();
    if (name.length === 0) {
      fail(t("auth.nicknameError"));
      inputRef.current?.focus();
      return;
    }
    if (name.length > MAX_NICKNAME) {
      fail(t("auth.nicknameTooLong"));
      inputRef.current?.focus();
      return;
    }
    setBusy(true);
    const result = await startGuest(name, mbti);
    setBusy(false);
    if (!result.ok) {
      fail(t(`authErrors.${result.error satisfies AuthErrorCode}`));
      return;
    }
    pushToast("toast.profileSaved", { name });
  };

  const setLetter = (index: number, letter: string) =>
    setMbti((current) => current.slice(0, index) + letter + current.slice(index + 1));
  const cols = layout === "mobile_landscape" ? "grid-cols-4" : "grid-cols-2";
  const cardHeight = layout === "mobile_landscape" ? 128 : 150;

  return (
    <form
      noValidate
      className="mx-auto flex h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto px-4 pt-3 pb-8"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <ScreenHeader title={t("guest.title")} subtitle={t("guest.subtitle")} onBack={() => navigate("login")} />

      <section className="surface p-4" data-testid="guest-card">
        <label htmlFor="nickname" className="mb-2 flex items-center gap-2 text-sm font-extrabold">
          <UserRound size={16} aria-hidden /> {t("auth.nicknameLabel")}
          <span className="ml-auto rounded-full bg-lavender px-2 py-0.5 text-[11px] font-bold text-violet">{t("auth.guest")}</span>
        </label>
        <motion.div
          key={shake}
          animate={shake > 0 && error ? { x: shakeKeyframes } : { x: 0 }}
          transition={{ duration: 0.45, ease: "easeInOut" }}
        >
          <TextInput
            id="nickname"
            ref={inputRef}
            data-testid="nickname-input"
            value={nickname}
            maxLength={24}
            autoComplete="off"
            placeholder={t("auth.nicknamePlaceholder")}
            invalid={error !== null}
            aria-describedby="nickname-error"
            onChange={(event) => {
              setNickname(event.target.value);
              if (error) setError(null);
            }}
          />
        </motion.div>
        <div id="nickname-error" aria-live="polite" className="min-h-5 pt-1.5">
          <AnimatePresence>
            {error && (
              <motion.p
                key={error}
                data-testid="nickname-error"
                initial={{ opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0 }}
                className="text-sm font-bold text-coral"
              >
                {error}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
        <p className="text-xs text-muted">{t("guest.keepNote")}</p>
      </section>

      <section className="surface p-4">
        <div className="mb-3 flex items-end justify-between gap-2">
          <div>
            <h2 className="text-sm font-extrabold">{t("auth.mbtiTitle")}</h2>
            <p className="text-xs text-muted">{t("auth.mbtiHint")}</p>
          </div>
          <div className="text-right">
            <p className="text-[11px] font-bold text-muted">{t("auth.yourType")}</p>
            <div className="flex justify-end gap-0.5 text-2xl font-black tracking-wider" data-testid="mbti-result">
              {mbti.split("").map((letter, index) => (
                <AnimatePresence key={index} mode="popLayout" initial={false}>
                  <motion.span
                    key={letter}
                    initial={{ y: -14, opacity: 0, scale: 0.6 }}
                    animate={{ y: 0, opacity: 1, scale: 1 }}
                    exit={{ y: 14, opacity: 0 }}
                    transition={springs.bouncy}
                  >
                    {letter}
                  </motion.span>
                </AnimatePresence>
              ))}
            </div>
          </div>
        </div>
        <div className={`grid gap-3 ${cols}`}>
          {AXES.map(({ axis, letters }, index) => (
            <FlipCard
              key={axis}
              axis={axis}
              letters={letters}
              value={mbti[index]}
              onChange={(letter) => setLetter(index, letter)}
              height={cardHeight}
            />
          ))}
        </div>
      </section>

      <RippleButton type="submit" data-testid="auth-save" disabled={busy} className="h-14 w-full text-base">
        {busy && <Loader2 size={20} className="animate-spin" aria-hidden />}
        {t("login.guestStart")}
      </RippleButton>
    </form>
  );
}

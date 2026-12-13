"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowRight, Loader2, LogIn, UserRound } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import { canUseRealGoogle, googleLogIn, logIn, type AuthErrorCode } from "@/lib/authClient";
import { vibrate } from "@/lib/effects";
import { MIN_PASSWORD, DEFAULT_COUNTRY_CODE, normalizeCountryCode, normalizeEmail, normalizePhone } from "@/lib/identity";
import { cn } from "@/lib/cn";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";
import { Field, PasswordInput, PhoneInput, TextInput } from "./fields";

type Method = "email" | "phone";

function GoogleG({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
      <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
      <path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z" />
      <path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z" />
      <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
    </svg>
  );
}

/** Login: Google, email / mobile number + password, "first time? sign up", and the guest start (nickname + MBTI). */
export function LoginScreen() {
  const { t } = useT();
  const navigate = useAppStore((state) => state.navigate);
  const pushToast = useAppStore((state) => state.pushToast);

  const [method, setMethod] = useState<Method>("email");
  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [idError, setIdError] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState<"login" | "google" | null>(null);

  const [demoOpen, setDemoOpen] = useState(false);
  const [demoEmail, setDemoEmail] = useState("");

  const authError = (code: AuthErrorCode) => t(`authErrors.${code}`);
  const fail = () => {
    setShake((count) => count + 1);
    vibrate([20, 30, 20]);
  };

  const submitLogin = async () => {
    setFormError(null);
    let idProblem: string | null = null;
    if (method === "email") {
      if (email.trim().length === 0) idProblem = t("authErrors.emailRequired");
      else if (!normalizeEmail(email)) idProblem = authError("invalid_email");
    } else if (phone.trim().length === 0) idProblem = t("authErrors.phoneRequired");
    else if (!normalizeCountryCode(countryCode)) idProblem = t("authErrors.countryRequired");
    else if (!normalizePhone(countryCode, phone)) idProblem = authError("invalid_phone");
    const passwordProblem = password.length === 0 ? t("authErrors.passwordRequired") : null;
    setIdError(idProblem);
    setPasswordError(passwordProblem);
    if (idProblem || passwordProblem) return fail();
    if (password.length < MIN_PASSWORD) {
      // Shorter than any valid password: no need to ask the server.
      setFormError(authError("invalid_credentials"));
      return fail();
    }

    setBusy("login");
    const result = await logIn(
      method === "email" ? { method, email, password } : { method, countryCode, phone, password },
    );
    setBusy(null);
    if (!result.ok) {
      setFormError(authError(result.error));
      return fail();
    }
    pushToast("toast.welcomeBack", undefined, "success");
  };

  const submitGoogle = async (demo?: string) => {
    setFormError(null);
    if (!canUseRealGoogle() && !demo) {
      setDemoOpen((open) => !open);
      return;
    }
    setBusy("google");
    const result = await googleLogIn(demo);
    setBusy(null);
    if (!result.ok) {
      if (result.error !== "google_cancelled") setFormError(authError(result.error));
      return;
    }
    pushToast("toast.welcomeBack", undefined, "success");
  };

  const working = busy !== null;

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto px-4 pt-3 pb-8">
      <ScreenHeader title={t("login.title")} subtitle={t("login.subtitle")} onBack={() => navigate("lobby")} />

      <section className="surface flex flex-col gap-3 p-4" data-testid="login-card">
        <RippleButton
          variant="soft"
          data-testid="google-button"
          onClick={() => void submitGoogle()}
          disabled={working}
          className="h-13 w-full text-[15px]"
        >
          {busy === "google" ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <GoogleG />}
          {t("login.google")}
        </RippleButton>

        <RippleButton
          variant="soft"
          data-testid="guest-enter"
          onClick={() => navigate("guestSetup")}
          disabled={working}
          className="h-13 w-full text-[15px]"
        >
          <UserRound size={20} className="text-violet" aria-hidden />
          {t("login.guestEnter")}
        </RippleButton>

        <AnimatePresence initial={false}>
          {demoOpen && (
            <motion.form
              key="demo"
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={springs.soft}
              className="overflow-hidden"
              onSubmit={(event) => {
                event.preventDefault();
                void submitGoogle(demoEmail);
              }}
            >
              <div className="rounded-2xl bg-lavender/70 p-3">
                <p className="mb-2 text-xs font-semibold text-muted">{t("login.googleDemoNote")}</p>
                <div className="flex gap-2">
                  <TextInput
                    data-testid="google-demo-email"
                    type="email"
                    inputMode="email"
                    autoCapitalize="none"
                    placeholder={t("login.googleDemoPlaceholder")}
                    aria-label={t("login.googleDemoPlaceholder")}
                    value={demoEmail}
                    onChange={(event) => setDemoEmail(event.target.value)}
                  />
                  <RippleButton type="submit" data-testid="google-demo-submit" disabled={working} className="h-13 shrink-0 px-4">
                    {t("login.googleDemoContinue")}
                  </RippleButton>
                </div>
              </div>
            </motion.form>
          )}
        </AnimatePresence>

        <div className="flex items-center gap-3 text-xs font-bold text-muted" aria-hidden>
          <span className="h-px flex-1 bg-line" />
          {t("login.or")}
          <span className="h-px flex-1 bg-line" />
        </div>

        <form
          className="flex flex-col"
          noValidate
          onSubmit={(event) => {
            event.preventDefault();
            void submitLogin();
          }}
        >
          <div role="tablist" aria-label={t("login.idTabs")} className="well relative mb-3 grid grid-cols-2 gap-1 rounded-2xl p-1">
            {(["email", "phone"] as const).map((id) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={method === id}
                data-testid={`login-tab-${id}`}
                onClick={() => {
                  setMethod(id);
                  setIdError(null);
                  setFormError(null);
                }}
                className={cn(
                  "relative z-[1] min-h-11 rounded-xl text-sm font-extrabold transition-colors",
                  method === id ? "text-ink" : "text-muted",
                )}
              >
                {method === id && (
                  <motion.span
                    layoutId="login-tab-pill"
                    transition={springs.snappy}
                    className="paper absolute inset-0 -z-[1] rounded-xl shadow-soft"
                  />
                )}
                {t(id === "email" ? "login.tabEmail" : "login.tabPhone")}
              </button>
            ))}
          </div>

          {method === "email" ? (
            <Field label={t("login.emailLabel")} htmlFor="login-email" error={idError} errorTestId="login-id-error" shakeKey={shake}>
              <TextInput
                id="login-email"
                data-testid="login-email"
                type="email"
                inputMode="email"
                autoComplete="username"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t("login.emailPlaceholder")}
                value={email}
                invalid={idError !== null}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setIdError(null);
                }}
              />
            </Field>
          ) : (
            <Field label={t("login.phoneLabel")} htmlFor="login-phone" error={idError} errorTestId="login-id-error" shakeKey={shake}>
              <PhoneInput
                id="login-phone"
                countryCode={countryCode}
                number={phone}
                invalid={idError !== null}
                onCountryCode={(value) => {
                  setCountryCode(value);
                  setIdError(null);
                }}
                onNumber={(value) => {
                  setPhone(value);
                  setIdError(null);
                }}
              />
            </Field>
          )}

          <Field
            label={t("login.passwordLabel")}
            htmlFor="login-password"
            error={passwordError}
            errorTestId="login-password-error"
            shakeKey={shake}
          >
            <PasswordInput
              id="login-password"
              testId="login-password"
              autoComplete="current-password"
              placeholder={t("login.passwordPlaceholder")}
              value={password}
              invalid={passwordError !== null}
              onChange={(event) => {
                setPassword(event.target.value);
                setPasswordError(null);
                setFormError(null);
              }}
            />
          </Field>

          <div aria-live="polite">
            {formError && (
              <motion.p
                initial={{ opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                data-testid="login-error"
                className="mb-2 rounded-xl bg-coral/10 px-3 py-2 text-sm font-bold text-coral"
              >
                {formError}
              </motion.p>
            )}
          </div>

          <RippleButton type="submit" data-testid="login-submit" disabled={working} className="h-14 w-full text-base">
            {busy === "login" ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <LogIn size={19} aria-hidden />}
            {t("login.submit")}
          </RippleButton>
        </form>

        <p className="text-center text-sm text-muted">
          {t("login.firstTime")}{" "}
          <button
            type="button"
            data-testid="go-signup"
            onClick={() => navigate("signup")}
            className="inline-flex min-h-11 items-center gap-1 font-extrabold text-violet underline decoration-2 underline-offset-4"
          >
            {t("login.signupLink")}
            <ArrowRight size={15} aria-hidden />
          </button>
        </p>
      </section>
    </div>
  );
}

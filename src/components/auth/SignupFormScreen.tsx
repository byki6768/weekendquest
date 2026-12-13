"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { Loader2, Sparkles } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import { signUp, type AuthErrorCode } from "@/lib/authClient";
import { vibrate } from "@/lib/effects";
import { DEFAULT_COUNTRY_CODE, checkPassword, normalizeCountryCode, normalizeEmail, normalizePhone } from "@/lib/identity";
import { useAppStore } from "@/store/useAppStore";
import { Field, PasswordInput, PhoneInput, StrengthMeter, TextInput } from "./fields";

type Method = "email" | "phone";

/**
 * Email / mobile-number sign-up. The email or number is only the account ID: nothing is ever sent to verify it.
 * "Sign up" creates the account and drops the player straight into the game's first screen.
 */
function SignupForm({ method }: { method: Method }) {
  const { t } = useT();
  const navigate = useAppStore((state) => state.navigate);
  const pushToast = useAppStore((state) => state.pushToast);

  const [email, setEmail] = useState("");
  const [countryCode, setCountryCode] = useState(DEFAULT_COUNTRY_CODE);
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ id?: string; password?: string; confirm?: string; form?: string }>({});
  const [shake, setShake] = useState(0);
  const [busy, setBusy] = useState(false);

  const authError = (code: AuthErrorCode) => t(`authErrors.${code}`);

  const submit = async () => {
    const next: typeof errors = {};
    if (method === "email") {
      if (email.trim().length === 0) next.id = t("authErrors.emailRequired");
      else if (!normalizeEmail(email)) next.id = authError("invalid_email");
    } else if (phone.trim().length === 0) next.id = t("authErrors.phoneRequired");
    else if (!normalizeCountryCode(countryCode)) next.id = t("authErrors.countryRequired");
    else if (!normalizePhone(countryCode, phone)) next.id = authError("invalid_phone");

    const problem = checkPassword(password);
    if (problem) next.password = t(problem === "short" ? "authErrors.passwordShort" : "authErrors.passwordLong");
    if (!next.password && confirm !== password) next.confirm = t("authErrors.passwordMismatch");

    setErrors(next);
    if (Object.keys(next).length > 0) {
      setShake((count) => count + 1);
      vibrate([20, 30, 20]);
      return;
    }

    setBusy(true);
    const result = await signUp(method === "email" ? { method, email, password } : { method, countryCode, phone, password });
    setBusy(false);
    if (!result.ok) {
      setErrors({ form: authError(result.error) });
      setShake((count) => count + 1);
      vibrate([20, 30, 20]);
      return;
    }
    pushToast("toast.accountCreated", undefined, "success");
  };

  const clear = (key: keyof typeof errors) => setErrors((current) => ({ ...current, [key]: undefined, form: undefined }));

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-5 overflow-y-auto px-4 pt-3 pb-8">
      <ScreenHeader
        title={t(method === "email" ? "signup.emailTitle" : "signup.phoneTitle")}
        subtitle={t("signup.formSubtitle")}
        onBack={() => navigate("signup")}
      />

      <form
        noValidate
        className="surface flex flex-col p-4"
        data-testid={`signup-form-${method}`}
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        {method === "email" ? (
          <Field label={t("login.emailLabel")} htmlFor="signup-email-input" error={errors.id} errorTestId="signup-id-error" shakeKey={shake}>
            <TextInput
              id="signup-email-input"
              data-testid="signup-email-input"
              type="email"
              inputMode="email"
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              placeholder={t("login.emailPlaceholder")}
              value={email}
              invalid={Boolean(errors.id)}
              onChange={(event) => {
                setEmail(event.target.value);
                clear("id");
              }}
            />
          </Field>
        ) : (
          <Field label={t("login.phoneLabel")} htmlFor="signup-phone-input" error={errors.id} errorTestId="signup-id-error" shakeKey={shake}>
            <PhoneInput
              id="signup-phone-input"
              countryCode={countryCode}
              number={phone}
              invalid={Boolean(errors.id)}
              onCountryCode={(value) => {
                setCountryCode(value);
                clear("id");
              }}
              onNumber={(value) => {
                setPhone(value);
                clear("id");
              }}
            />
          </Field>
        )}

        <Field
          label={t("login.passwordLabel")}
          htmlFor="signup-password"
          error={errors.password}
          errorTestId="signup-password-error"
          shakeKey={shake}
          hint={t("signup.passwordHint")}
        >
          <PasswordInput
            id="signup-password"
            testId="signup-password"
            autoComplete="new-password"
            placeholder={t("login.passwordPlaceholder")}
            value={password}
            invalid={Boolean(errors.password)}
            onChange={(event) => {
              setPassword(event.target.value);
              clear("password");
            }}
          />
          <StrengthMeter password={password} />
        </Field>

        <Field
          label={t("signup.passwordConfirm")}
          htmlFor="signup-confirm"
          error={errors.confirm}
          errorTestId="signup-confirm-error"
          shakeKey={shake}
        >
          <PasswordInput
            id="signup-confirm"
            testId="signup-confirm"
            autoComplete="new-password"
            placeholder={t("signup.passwordConfirmPlaceholder")}
            value={confirm}
            invalid={Boolean(errors.confirm)}
            onChange={(event) => {
              setConfirm(event.target.value);
              clear("confirm");
            }}
          />
        </Field>

        <div aria-live="polite">
          {errors.form && (
            <motion.p
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              data-testid="signup-error"
              className="mb-2 rounded-xl bg-coral/10 px-3 py-2 text-sm font-bold text-coral"
            >
              {errors.form}
            </motion.p>
          )}
        </div>

        <RippleButton type="submit" data-testid="signup-submit" disabled={busy} className="mt-1 h-14 w-full text-base">
          {busy ? <Loader2 size={20} className="animate-spin" aria-hidden /> : <Sparkles size={19} aria-hidden />}
          {t("signup.submit")}
        </RippleButton>

        <p className="mt-3 text-center text-sm text-muted">
          {t("signup.haveAccount")}{" "}
          <button
            type="button"
            data-testid="signup-to-login"
            onClick={() => navigate("login")}
            className="inline-flex min-h-11 items-center font-extrabold text-violet underline decoration-2 underline-offset-4"
          >
            {t("signup.loginLink")}
          </button>
        </p>
      </form>
    </div>
  );
}

export const SignupEmailScreen = () => <SignupForm method="email" />;
export const SignupPhoneScreen = () => <SignupForm method="phone" />;

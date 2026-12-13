"use client";

import { useId, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Eye, EyeOff } from "lucide-react";
import { useT } from "@/hooks/useT";
import { cn } from "@/lib/cn";
import { passwordStrength } from "@/lib/identity";
import { shakeKeyframes } from "@/lib/motion/presets";

export const INPUT_CLASS =
  "h-13 w-full min-w-0 rounded-2xl border-2 well px-4 text-base font-bold outline-none transition-colors placeholder:font-medium placeholder:text-muted/60 focus:border-violet";

/** A labelled field with an inline, shaking error line (the same pattern the nickname field uses). */
export function Field({
  label,
  htmlFor,
  error,
  errorTestId,
  shakeKey = 0,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string | null;
  errorTestId?: string;
  shakeKey?: number;
  hint?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-1.5 block text-sm font-extrabold">
        {label}
      </label>
      <motion.div
        key={shakeKey}
        animate={shakeKey > 0 && error ? { x: shakeKeyframes } : { x: 0 }}
        transition={{ duration: 0.45, ease: "easeInOut" }}
      >
        {children}
      </motion.div>
      <div aria-live="polite" className="min-h-5 pt-1.5">
        <AnimatePresence mode="wait" initial={false}>
          {error ? (
            <motion.p
              key={error}
              data-testid={errorTestId}
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              className="text-sm font-bold text-coral"
            >
              {error}
            </motion.p>
          ) : hint ? (
            <motion.p key="hint" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="text-xs text-muted">
              {hint}
            </motion.p>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}

export function TextInput({
  invalid,
  className,
  ...rest
}: React.ComponentProps<"input"> & { invalid?: boolean }) {
  return (
    <input
      aria-invalid={invalid || undefined}
      className={cn(INPUT_CLASS, invalid ? "border-coral" : "border-transparent", className)}
      {...rest}
    />
  );
}

export function PasswordInput({
  invalid,
  testId,
  ...rest
}: Omit<React.InputHTMLAttributes<HTMLInputElement>, "type"> & { invalid?: boolean; testId: string }) {
  const { t } = useT();
  const [visible, setVisible] = useState(false);
  return (
    <div className="relative">
      <TextInput
        {...rest}
        data-testid={testId}
        type={visible ? "text" : "password"}
        invalid={invalid}
        className="pr-14"
        spellCheck={false}
        autoCapitalize="none"
      />
      <button
        type="button"
        onClick={() => setVisible((value) => !value)}
        aria-label={visible ? t("login.hidePassword") : t("login.showPassword")}
        aria-pressed={visible}
        data-testid={`${testId}-toggle`}
        className="absolute top-1/2 right-1.5 flex size-11 -translate-y-1/2 items-center justify-center rounded-full text-muted active:scale-90"
      >
        {visible ? <EyeOff size={20} aria-hidden /> : <Eye size={20} aria-hidden />}
      </button>
    </div>
  );
}

/**
 * Mobile-number input: a country-code box on the left (default +82) and the number on the right.
 * The number may be typed with or without spaces and dashes, with or without the leading 0.
 */
export function PhoneInput({
  countryCode,
  number,
  onCountryCode,
  onNumber,
  invalid,
  id,
}: {
  countryCode: string;
  number: string;
  onCountryCode: (value: string) => void;
  onNumber: (value: string) => void;
  invalid?: boolean;
  id: string;
}) {
  const { t } = useT();
  return (
    <div className="flex gap-2">
      <div className="relative w-[92px] shrink-0">
        <span aria-hidden className="pointer-events-none absolute top-1/2 left-3.5 -translate-y-1/2 text-base font-extrabold text-muted">
          +
        </span>
        <TextInput
          data-testid="cc-input"
          aria-label={t("login.countryCode")}
          inputMode="numeric"
          autoComplete="tel-country-code"
          maxLength={5}
          value={countryCode}
          invalid={invalid}
          onChange={(event) => onCountryCode(event.target.value.replace(/[^\d]/g, ""))}
          className="pr-3 pl-7 text-center"
        />
      </div>
      <TextInput
        id={id}
        data-testid="phone-input"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder={t("login.phonePlaceholder")}
        value={number}
        invalid={invalid}
        maxLength={24}
        onChange={(event) => onNumber(event.target.value)}
        className="flex-1"
      />
    </div>
  );
}

/** Four-segment strength meter under the password field. */
export function StrengthMeter({ password }: { password: string }) {
  const { t } = useT();
  const score = passwordStrength(password);
  const colors = ["bg-line", "bg-coral", "bg-sunset", "bg-mint", "bg-violet"];
  return (
    <div className="mt-1 flex items-center gap-2" aria-hidden={password.length === 0} data-testid="strength-meter" data-score={score}>
      <div className="flex flex-1 gap-1">
        {[1, 2, 3, 4].map((step) => (
          <motion.span
            key={step}
            className={cn("h-1.5 flex-1 rounded-full", score >= step ? colors[score] : "bg-line")}
            animate={{ scaleY: score >= step ? 1.25 : 1 }}
            transition={{ duration: 0.15 }}
          />
        ))}
      </div>
      <span className="w-16 text-right text-[11px] font-bold text-muted">
        {score > 0 ? t(`signup.strength.${score}`) : t("signup.strengthLabel")}
      </span>
    </div>
  );
}

export function useFieldId(prefix: string) {
  return `${prefix}-${useId().replace(/:/g, "")}`;
}

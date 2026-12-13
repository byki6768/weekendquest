"use client";

import { useEffect, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Clock, KeyRound, Loader2, LogOut, ShieldCheck, Trash2 } from "lucide-react";
import { RippleButton } from "@/components/common/RippleButton";
import { ScreenHeader } from "@/components/quest/ScreenHeader";
import { useT } from "@/hooks/useT";
import {
  changePassword,
  deleteAccount,
  fetchSearches,
  logOut,
  type AuthErrorCode,
  type SearchHistoryItem,
} from "@/lib/authClient";
import { QUEST_CATEGORY_IDS } from "@/lib/categories";
import { checkPassword } from "@/lib/identity";
import { springs } from "@/lib/motion/presets";
import { useAppStore } from "@/store/useAppStore";
import { Field, PasswordInput, StrengthMeter } from "./fields";

type History = { status: "loading" } | { status: "error" } | { status: "ready"; items: SearchHistoryItem[] };

/** My Page: the account ID, password management, retention info, and the re-openable search history. */
export function MyPageScreen() {
  const { t, lang } = useT();
  const session = useAppStore((state) => state.session);
  const navigate = useAppStore((state) => state.navigate);
  const pushToast = useAppStore((state) => state.pushToast);

  const [history, setHistory] = useState<History>({ status: "loading" });
  const [editing, setEditing] = useState(false);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [errors, setErrors] = useState<{ current?: string; next?: string; confirm?: string }>({});
  const [busy, setBusy] = useState<"password" | "logout" | "delete" | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void fetchSearches().then((result) => {
      if (cancelled) return;
      setHistory(result.ok ? { status: "ready", items: result.data } : { status: "error" });
    });
    return () => {
      cancelled = true;
    };
  }, []);

  if (!session) return null;
  const hasPassword = session.kind === "email" || session.kind === "phone";
  const format = (iso: string, options: Intl.DateTimeFormatOptions) => new Date(iso).toLocaleString(lang, options);
  const authError = (code: AuthErrorCode) => t(`authErrors.${code}`);

  const savePassword = async () => {
    const problem = checkPassword(next);
    const nextErrors: typeof errors = {};
    if (current.length === 0) nextErrors.current = t("authErrors.passwordRequired");
    if (problem) nextErrors.next = t(problem === "short" ? "authErrors.passwordShort" : "authErrors.passwordLong");
    else if (confirm !== next) nextErrors.confirm = t("authErrors.passwordMismatch");
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;
    setBusy("password");
    const result = await changePassword(current, next);
    setBusy(null);
    if (!result.ok) {
      setErrors({ current: authError(result.error) });
      return;
    }
    setEditing(false);
    setCurrent("");
    setNext("");
    setConfirm("");
    pushToast("toast.passwordChanged", undefined, "success");
  };

  const openSearch = (item: SearchHistoryItem) => {
    const store = useAppStore.getState();
    if ((QUEST_CATEGORY_IDS as readonly string[]).includes(item.category)) {
      store.selectCategory(item.category as (typeof QUEST_CATEGORY_IDS)[number]);
    }
    store.setQuests(item.quests, item.source);
    store.navigate("suggestions");
  };

  const retention = format(session.expiresAt, { dateStyle: "medium" });

  return (
    <div className="mx-auto flex h-full w-full max-w-2xl flex-col gap-4 overflow-y-auto px-4 pt-3 pb-8" data-testid="mypage">
      <ScreenHeader title={t("mypage.title")} subtitle={t("mypage.subtitle")} onBack={() => navigate("lobby")} />

      <section className="surface flex flex-col gap-3 p-4" aria-label={t("mypage.account")}>
        <div>
          <p className="mb-1 text-xs font-extrabold tracking-wide text-muted uppercase">{t("mypage.id")}</p>
          <div className="well flex items-center gap-2 rounded-2xl px-4 py-3">
            <p className="min-w-0 flex-1 truncate text-base font-extrabold" data-testid="mypage-id">
              {session.label}
            </p>
            <span className="shrink-0 rounded-full bg-lavender px-2.5 py-1 text-[11px] font-bold text-violet" data-testid="mypage-provider">
              {t(`mypage.provider.${session.kind}`)}
            </span>
          </div>
        </div>

        <div>
          <p className="mb-1 text-xs font-extrabold tracking-wide text-muted uppercase">{t("mypage.password")}</p>
          {hasPassword ? (
            <>
              <div className="well flex items-center gap-2 rounded-2xl px-4 py-3">
                <KeyRound size={18} className="shrink-0 text-muted" aria-hidden />
                <p className="flex-1 text-lg leading-none font-black tracking-[0.3em]" aria-label={t("mypage.password")} data-testid="mypage-password">
                  ••••••••
                </p>
                {!editing && (
                  <RippleButton variant="soft" data-testid="password-edit" onClick={() => setEditing(true)} className="min-h-11 px-4">
                    {t("mypage.changePassword")}
                  </RippleButton>
                )}
              </div>
              <p className="mt-1.5 flex items-start gap-1.5 text-xs text-muted">
                <ShieldCheck size={14} className="mt-px shrink-0" aria-hidden />
                {t("mypage.passwordNote")}
              </p>
              <AnimatePresence initial={false}>
                {editing && (
                  <motion.form
                    key="edit"
                    noValidate
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: "auto", opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    transition={springs.soft}
                    className="overflow-hidden"
                    data-testid="password-form"
                    onSubmit={(event) => {
                      event.preventDefault();
                      void savePassword();
                    }}
                  >
                    <div className="pt-3">
                      <Field label={t("mypage.currentPassword")} htmlFor="pw-current" error={errors.current} errorTestId="pw-current-error">
                        <PasswordInput
                          id="pw-current"
                          testId="pw-current"
                          autoComplete="current-password"
                          value={current}
                          invalid={Boolean(errors.current)}
                          onChange={(event) => {
                            setCurrent(event.target.value);
                            setErrors((e) => ({ ...e, current: undefined }));
                          }}
                        />
                      </Field>
                      <Field label={t("mypage.newPassword")} htmlFor="pw-new" error={errors.next} errorTestId="pw-new-error" hint={t("signup.passwordHint")}>
                        <PasswordInput
                          id="pw-new"
                          testId="pw-new"
                          autoComplete="new-password"
                          value={next}
                          invalid={Boolean(errors.next)}
                          onChange={(event) => {
                            setNext(event.target.value);
                            setErrors((e) => ({ ...e, next: undefined }));
                          }}
                        />
                        <StrengthMeter password={next} />
                      </Field>
                      <Field label={t("mypage.confirmNew")} htmlFor="pw-confirm" error={errors.confirm} errorTestId="pw-confirm-error">
                        <PasswordInput
                          id="pw-confirm"
                          testId="pw-confirm"
                          autoComplete="new-password"
                          value={confirm}
                          invalid={Boolean(errors.confirm)}
                          onChange={(event) => {
                            setConfirm(event.target.value);
                            setErrors((e) => ({ ...e, confirm: undefined }));
                          }}
                        />
                      </Field>
                      <div className="flex gap-2">
                        <RippleButton variant="soft" onClick={() => setEditing(false)} className="h-12 flex-1">
                          {t("mypage.cancel")}
                        </RippleButton>
                        <RippleButton type="submit" data-testid="password-save" disabled={busy === "password"} className="h-12 flex-[2]">
                          {busy === "password" && <Loader2 size={18} className="animate-spin" aria-hidden />}
                          {t("mypage.savePassword")}
                        </RippleButton>
                      </div>
                    </div>
                  </motion.form>
                )}
              </AnimatePresence>
            </>
          ) : (
            <p className="well rounded-2xl px-4 py-3 text-sm text-muted">
              {t(session.kind === "google" ? "mypage.noPasswordGoogle" : "mypage.noPasswordGuest")}
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-sun/80 px-4 py-3 text-sm" data-testid="mypage-retention">
          <p className="flex items-center gap-2 font-extrabold">
            <Clock size={16} aria-hidden /> {t("mypage.keepUntil", { date: retention })}
          </p>
          <p className="mt-1 text-xs text-muted">{t(session.kind === "guest" ? "mypage.guestNote" : "mypage.memberNote")}</p>
        </div>
      </section>

      <section className="surface p-4" aria-label={t("mypage.historyTitle")}>
        <h2 className="mb-3 text-base font-extrabold">{t("mypage.historyTitle")}</h2>
        {history.status === "loading" && (
          <p className="flex items-center gap-2 text-sm text-muted" data-testid="history-loading">
            <Loader2 size={16} className="animate-spin" aria-hidden /> {t("mypage.historyLoading")}
          </p>
        )}
        {history.status === "error" && <p className="text-sm font-bold text-coral">{t("mypage.historyError")}</p>}
        {history.status === "ready" && history.items.length === 0 && (
          <p className="text-sm text-muted" data-testid="history-empty">
            {t("mypage.historyEmpty")}
          </p>
        )}
        {history.status === "ready" && history.items.length > 0 && (
          <ul className="flex flex-col gap-2.5" data-testid="history-list">
            {history.items.map((item, index) => (
              <motion.li
                key={item.id}
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ ...springs.soft, delay: Math.min(index, 8) * 0.04 }}
                className="well flex items-center gap-3 rounded-2xl p-3"
                data-testid="history-item"
              >
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-extrabold">{t(`categories.${item.category}.name`)}</p>
                  <p className="truncate text-xs text-muted">
                    {format(item.createdAt, { dateStyle: "medium", timeStyle: "short" })} · {t("mypage.historyCount", { count: item.quests.length })} ·{" "}
                    {t(`mypage.sources.${item.source}`)}
                  </p>
                </div>
                <RippleButton variant="soft" onClick={() => openSearch(item)} aria-label={`${t("mypage.view")}: ${t(`categories.${item.category}.name`)}`} data-testid="history-open" className="min-h-11 shrink-0 px-4">
                  {t("mypage.view")}
                </RippleButton>
              </motion.li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-2">
        <RippleButton
          variant="soft"
          data-testid="logout"
          disabled={busy !== null}
          onClick={async () => {
            setBusy("logout");
            await logOut();
            pushToast("toast.loggedOut");
          }}
          className="h-13 w-full text-base"
        >
          {busy === "logout" ? <Loader2 size={18} className="animate-spin" aria-hidden /> : <LogOut size={18} aria-hidden />}
          {t("mypage.logout")}
        </RippleButton>

        {!confirmDelete ? (
          <button
            type="button"
            data-testid="delete-account"
            onClick={() => setConfirmDelete(true)}
            className="mx-auto flex min-h-11 items-center gap-1.5 px-3 text-sm font-bold text-muted"
          >
            <Trash2 size={15} aria-hidden /> {t("mypage.deleteAccount")}
          </button>
        ) : (
          <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="surface p-4" role="alertdialog">
            <p className="mb-3 text-sm font-bold">{t("mypage.deleteConfirm")}</p>
            <div className="flex gap-2">
              <RippleButton variant="soft" onClick={() => setConfirmDelete(false)} className="h-12 flex-1">
                {t("mypage.cancel")}
              </RippleButton>
              <RippleButton
                variant="danger"
                data-testid="delete-confirm"
                disabled={busy !== null}
                onClick={async () => {
                  setBusy("delete");
                  const result = await deleteAccount();
                  setBusy(null);
                  if (result.ok) pushToast("toast.accountDeleted");
                }}
                className="h-12 flex-[2]"
              >
                {t("mypage.deleteYes")}
              </RippleButton>
            </div>
          </motion.div>
        )}
      </section>
    </div>
  );
}

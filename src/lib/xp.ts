export const XP_PER_LEVEL = 200;
export const TICKET_XP = 150;
export const BADGE_BONUS_XP = 50;
/** First time the My Traits page is saved (also unlocks the Self Discoverer badge). */
export const TRAITS_XP = 30;
/** Each quest rated "good match / not for me" for the first time. */
export const FIT_XP = 10;
/** First time a quest is saved to the pocket (swipe right or the Save button). */
export const SAVE_XP = 10;
/** Each checklist item ticked for the first time. */
export const CHECK_XP = 5;
/** Bonus when the whole checklist of a quest is done. */
export const CHECKLIST_COMPLETE_XP = 20;

/** XP can be earned once per quest per local day, so replaying tomorrow counts again but spamming does not. */
export function xpClaimKey(kind: string, questId: string, extra = ""): string {
  const now = new Date();
  const day = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
  return [kind, questId, extra, day].filter(Boolean).join(":");
}

export function levelFromXp(xp: number): number {
  return Math.floor(Math.max(0, xp) / XP_PER_LEVEL) + 1;
}

/** XP gained inside the current level (0..XP_PER_LEVEL-1). */
export function xpIntoLevel(xp: number): number {
  return Math.max(0, xp) % XP_PER_LEVEL;
}

export function xpToNextLevel(xp: number): number {
  return XP_PER_LEVEL - xpIntoLevel(xp);
}

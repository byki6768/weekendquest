import { expect, test, type Page } from "@playwright/test";
import { VIEWPORTS, openLogin, readState, unexpectedErrors } from "./helpers";

const unique = () => `${Date.now().toString(36)}${Math.floor(Math.random() * 1e4)}`;

async function fillPassword(page: Page, testId: string, value: string) {
  await page.getByTestId(testId).fill(value);
}

async function openMyPage(page: Page) {
  await page.getByTestId("mypage-button").click();
  await expect(page.getByTestId("screen-mypage")).toBeVisible();
}

async function logout(page: Page) {
  if (!(await page.getByTestId("screen-mypage").isVisible())) await openMyPage(page);
  await page.getByTestId("logout").click();
  await expect(page.getByTestId("screen-login")).toBeVisible();
}

test.describe("login, sign-up and My Page", () => {
  test.use({ viewport: VIEWPORTS.portrait });

  test("sign-up chooser shows exactly two options; email sign-up needs no verification and lands in the game", async ({ page }) => {
    const errors = await openLogin(page);
    await expect(page.getByTestId("screen-login")).toBeVisible();

    await page.getByTestId("go-signup").click();
    await expect(page.getByTestId("screen-signup")).toBeVisible();
    await expect(page.getByTestId("screen-signup").getByRole("button", { name: /.+/ })).toHaveCount(3); // back + 2 options
    await page.getByTestId("signup-email").click();
    await expect(page.getByTestId("screen-signupEmail")).toBeVisible();

    const email = `User.${unique()}@Example.com`;
    await page.getByTestId("signup-email-input").fill(email);
    await fillPassword(page, "signup-password", "correct horse");
    await fillPassword(page, "signup-confirm", "different one");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("signup-confirm-error")).toBeVisible();
    await expect(page.getByTestId("screen-signupEmail")).toBeVisible();

    await fillPassword(page, "signup-confirm", "correct horse");
    await page.getByTestId("signup-submit").click();
    // Straight into the game's first screen, no code or link to confirm.
    await expect(page.getByTestId("screen-lobby")).toBeVisible();

    await openMyPage(page);
    await expect(page.getByTestId("mypage-id")).toHaveText(email.toLowerCase());
    await expect(page.getByTestId("mypage-provider")).toBeVisible();
    // The password is only ever shown masked.
    await expect(page.getByTestId("mypage-password")).toHaveText(/^•+$/);
    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("mobile-number sign-up: +82 default, placeholder, and any spacing / dashes / leading 0 are the same ID", async ({ page }) => {
    const errors = await openLogin(page);
    await page.getByTestId("go-signup").click();
    await page.getByTestId("signup-phone").click();
    await expect(page.getByTestId("screen-signupPhone")).toBeVisible();
    await expect(page.getByTestId("cc-input")).toHaveValue("82");
    await expect(page.getByTestId("phone-input")).toHaveAttribute("placeholder", "10 1234 5678");

    const tail = String(Math.floor(1000 + Math.random() * 8999));
    await page.getByTestId("phone-input").fill(`010-${tail}-5678`);
    await fillPassword(page, "signup-password", "phone-pass-1");
    await fillPassword(page, "signup-confirm", "phone-pass-1");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await logout(page);

    // Log in with a different way of typing the same number.
    await page.getByTestId("login-tab-phone").click();
    await expect(page.getByTestId("cc-input")).toHaveValue("82");
    await page.getByTestId("phone-input").fill(`10 ${tail} 5678`);
    await fillPassword(page, "login-password", "wrong-password");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("login-error")).toBeVisible();
    await expect(page.getByTestId("screen-login")).toBeVisible();

    await fillPassword(page, "login-password", "phone-pass-1");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();

    // Signing up again with the same number is rejected, however it is typed.
    await logout(page);
    await page.getByTestId("go-signup").click();
    await page.getByTestId("signup-phone").click();
    await page.getByTestId("phone-input").fill(`(10) ${tail}-5678`);
    await fillPassword(page, "signup-password", "phone-pass-2");
    await fillPassword(page, "signup-confirm", "phone-pass-2");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("signup-error")).toBeVisible();
    expect(unexpectedErrors(errors)).toEqual([]);
  });

  test("password change, re-login and search history on My Page", async ({ page }) => {
    await openLogin(page);
    const email = `hist.${unique()}@example.com`;
    await page.getByTestId("go-signup").click();
    await page.getByTestId("signup-email").click();
    await page.getByTestId("signup-email-input").fill(email);
    await fillPassword(page, "signup-password", "first-password");
    await fillPassword(page, "signup-confirm", "first-password");
    await page.getByTestId("signup-submit").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();

    // Run one search.
    await page.getByTestId("card-hobby").click();
    await page.getByTestId("chip-sat").click();
    await page.getByTestId("find-quest").click();
    await expect(page.getByTestId("screen-suggestions")).toBeVisible({ timeout: 20_000 });
    await expect(page.getByTestId("swipe-card-top")).toBeVisible();

    await openMyPage(page);
    await expect(page.getByTestId("history-item")).toHaveCount(1);

    // Change the password (wrong current password is refused first).
    await page.getByTestId("password-edit").click();
    await fillPassword(page, "pw-current", "not-my-password");
    await fillPassword(page, "pw-new", "second-password");
    await fillPassword(page, "pw-confirm", "second-password");
    await page.getByTestId("password-save").click();
    await expect(page.getByTestId("pw-current-error")).toBeVisible();
    await fillPassword(page, "pw-current", "first-password");
    await page.getByTestId("password-save").click();
    await expect(page.getByTestId("password-form")).toHaveCount(0);

    await page.getByTestId("logout").click();
    await expect(page.getByTestId("screen-login")).toBeVisible();

    await page.getByTestId("login-email").fill(email.toUpperCase());
    await fillPassword(page, "login-password", "first-password");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("login-error")).toBeVisible();
    await fillPassword(page, "login-password", "second-password");
    await page.getByTestId("login-submit").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();

    // History survived the logout and re-opens the saved suggestions.
    await openMyPage(page);
    await expect(page.getByTestId("history-item")).toHaveCount(1);
    await page.getByTestId("history-open").click();
    await expect(page.getByTestId("screen-suggestions")).toBeVisible();
    await expect(page.getByTestId("swipe-card-top")).toBeVisible();
  });

  test("Google demo login uses the Gmail address as the ID", async ({ page }) => {
    await openLogin(page);
    await page.getByTestId("google-button").click();
    await page.getByTestId("google-demo-email").fill(`Tester.${unique()}@gmail.com`);
    await page.getByTestId("google-demo-submit").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await openMyPage(page);
    await expect(page.getByTestId("mypage-id")).toContainText("@gmail.com");
    await expect(page.getByTestId("mypage-password")).toHaveCount(0);
  });

  test("guest: login shows the guest button under Google; nickname is required; the same nickname resumes", async ({ page }) => {
    await openLogin(page);
    // "Enter as guest" sits directly below "Continue with Google".
    const google = await page.getByTestId("google-button").boundingBox();
    const guest = await page.getByTestId("guest-enter").boundingBox();
    expect(google && guest && guest.y > google.y && guest.y - (google.y + google.height) < 24).toBe(true);
    await page.getByTestId("guest-enter").click();
    await expect(page.getByTestId("screen-guestSetup")).toBeVisible();
    await page.getByTestId("auth-save").click();
    await expect(page.getByTestId("nickname-error")).toBeVisible();
    await expect(page.getByTestId("screen-guestSetup")).toBeVisible();

    const nickname = `Gu${unique()}`.slice(0, 12);
    await page.getByTestId("nickname-input").fill(nickname);
    await page.getByTestId("auth-save").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    await openMyPage(page);
    await expect(page.getByTestId("mypage-id")).toHaveText(nickname);
    await logout(page);

    await page.getByTestId("guest-enter").click();
    await page.getByTestId("nickname-input").fill(nickname);
    await page.getByTestId("auth-save").click();
    await expect(page.getByTestId("screen-lobby")).toBeVisible();
    expect((await readState(page))?.session).toMatchObject({ kind: "guest", label: nickname });
  });

  test("visitors see the lobby first, then login; protected parts lead to login (every layout)", async ({ page }) => {
    for (const viewport of [VIEWPORTS.landscape, VIEWPORTS.desktop, VIEWPORTS.portrait]) {
      await page.setViewportSize(viewport);
      await openLogin(page);
      await expect(page.getByTestId("mypage-button")).toHaveCount(0);
      // Reload: the app opens on the lobby again, never on a protected screen.
      await page.reload();
      await expect(page.getByTestId("screen-lobby")).toBeVisible();
      await page.getByTestId("mypage-button").click();
      await expect(page.getByTestId("screen-login")).toBeVisible();
      // Back returns to the lobby.
      await page.getByTestId("back-button").click();
      await expect(page.getByTestId("screen-lobby")).toBeVisible();
    }
  });
});
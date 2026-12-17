import { expect, test, type Page } from "@playwright/test";

/**
 * Smoke coverage for the public shell and the unauthenticated edge of the app
 * (#485).
 *
 * These run against the real dev server with no wallet extension and no
 * session, which is exactly the state a first-time visitor arrives in: the
 * landing page has to render its neobrutalist chrome and navigation,
 * the stored theme has to reach the document, and a protected view has to hand a
 * visitor without a session to the sign-in screen rather than a shell whose
 * every API call 401s.
 */

function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("landing page core navigation and smoke test", () => {
  test("renders the neobrutalist header, hero title, primary navigation elements, and wallet connect trigger without runtime errors", async ({
    page,
  }) => {
    const pageErrors = trackPageErrors(page);

    await page.goto("/");

    await expect(page).toHaveURL(/\$/);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /mergepay/i
    );

    // Verify primary navigation and branding elements
    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    await expect(header).toHaveClass(/border-b-3/);
    await expect(header).toHaveClass(/border-ink/);
    await expect(header.locator("nav")).toBeVisible();

    // Verify connect wallet buttons / links presence
    const connectButtons = page.getByRole("link", { name: /connect freighter|sign in|get started/i });
    await expect(connectButtons.first()).toBeVisible();

    expect(pageErrors, `uncaught errors on "/":\n${pageErrors.join("\n")}`).toEqual(
      []
    );
  });

  test("links every section nav item and the launch action", async ({ page }) => {
    await page.goto("/");

    const nav = page.locator("header nav");
    await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute(
      "href",
      "#how"
    );
    await expect(nav.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "#features"
    );
    await expect(nav.getByRole(
      "link",
      { name: "Stellar" }
    )).toHaveAttribute(
      "href",
      "#stellar"
    );
    await expect(nav.getByRole("link", { name: /repo/i })).toHaveAttribute(
      "href",
      /github\.com\/mergepay\/mergepay-web/
    );

    await page.locator('header a[href="/login"]').click();
    await expect(page).toHaveURL(/\/login\$/);
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /connect freighter/i })
    ).toBeVisible();
  });
});

test.describe("theme rendering", () => {
  test("applies the resolved theme class to the document", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("html")).toHaveClass(/\blight\b/);
    await expect(page.locator("header").first()).toBeVisible();

    await page.addInitScript(() => {
      try {
        localStorage.setItem("mergepay-theme", "dark");
      } catch {
        // storage disabled
      }
    });
    await page.reload();

    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.locator("header").first()).toBeVisible();
  });
});

test.describe("route guarding", () => {
  test("sends a visitor without a session to the sign-in screen", async ({
    page,
  }) => {
    for (const path of ["/dashboard", "/history"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login\$/);
      await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
      await expect(
        page.getByRole("button", { name: /connect freighter/i })
      ).toBeVisible();
    }
  });

  test("leaves the public pages reachable without a session", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\$/);
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
    await expect(page).toHaveURL(/\/login\$/);
  });
});

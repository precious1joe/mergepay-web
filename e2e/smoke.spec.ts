import { expect, test, type Page } from "@playwright/test";

/**
 * Smoke coverage for the public shell, core navigation, and wallet connection state flow.
 */

function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test.describe("core navigation and wallet connection state flow smoke test", () => {
  test("loads home page, verifies title, primary nav elements, and connect wallet trigger", async ({ page }) => {
    const pageErrors = trackPageErrors(page);

    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/Mergepay/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(
      /mergepay/i
    );

    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    await expect(header.locator("nav")).toBeVisible();

    // Verify navigation links
    const nav = page.locator("header nav");
    await expect(nav.getByRole("link", { name: /how it works/i })).toBeVisible();
    await expect(nav.getByRole("link", { name: /features/i })).toBeVisible();
    await expect(nav.getByRole("link", { name: /stellar/i })).toBeVisible();

    // Navigate to login / wallet connection flow
    await page.locator('header a[href="/login"]').click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();

    // Verify connect wallet button presence and graceful handling when extension is uninstalled/mocked
    const connectButton = page.getByRole("button", { name: /connect freighter/i });
    await expect(connectButton).toBeVisible();

    expect(pageErrors, `uncaught errors during smoke test:\n${pageErrors.join("\n")}`).toEqual(
      []
    );
  });
});

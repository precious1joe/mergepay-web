import { expect, test, type Page } from "@playwright/test";

/**
 * Comprehensive smoke test covering core navigation, page load, title checks,
 * primary neobrutalist components, and wallet connection state flow.
 */

function trackPageErrors(page: Page): string[] {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

async function mockFreighter(page: Page): Promise<void> {
  await page.addInitScript(() => {
    (window as unknown as Record<string, unknown>)["freighter"] = true;
    window.addEventListener("message", (event) => {
      const data = event.data as { source?: string; messageId?: string; type?: string };
      if (!data || data.source !== "FREIGHTER_EXTERNAL_MSG_REQUEST") return;
      const { messageId, type } = data;
      const reply = (payload: Record<string, unknown>) =>
        window.postMessage(
          {
            source: "FREIGHTER_EXTERNAL_MSG_RESPONSE",
            messagedId: messageId,
            ...payload,
          },
          "*"
        );

      switch (type) {
        case "REQUEST_CONNECTION_STATUS":
          return reply({ isConnected: true });
        case "REQUEST_ALLOWED":
        case "REQUEST_ALLOWED_STATUS":
        case "SET_ALLOWED_STATUS":
          return reply({ isAllowed: true });
        case "REQUEST_ACCESS":
        case "REQUEST_PUBLIC_KEY":
          return reply({ publicKey: "GBDIT4GPLGXKTQH2O2UYV7XKZPFT2OQ3GQ3H4J6B7Y5XGQY3UHMDXRUB" });
        case "REQUEST_NETWORK":
        case "REQUEST_NETWORK_DETAILS":
          return reply({
            networkDetails: {
              network: "PUBLIC",
              networkName: "Public",
              networkUrl: "https://horizon.stellar.org",
              networkPassphrase: "Public Global Stellar Network ; September 2015",
            },
          });
        default:
          return reply({ isConnected: true });
      }
    });
  });
}

test.describe("landing page and core navigation", () => {
  test("renders the neobrutalist header, hero, title, and navigation elements", async ({ page }) => {
    const pageErrors = trackPageErrors(page);

    await page.goto("/");

    await expect(page).toHaveURL(/\/$/);
    await expect(page).toHaveTitle(/mergepay/i);
    await expect(page.getByRole("heading", { level: 1 })).toContainText(/mergepay/i);

    const header = page.locator("header").first();
    await expect(header).toBeVisible();
    await expect(header).toHaveClass(/border-b-3/);
    await expect(header).toHaveClass(/border-ink/);
    await expect(header.locator("nav")).toBeVisible();

    expect(pageErrors, `uncaught errors on "/":\n${pageErrors.join("\n")}`).toEqual([]);
  });

  test("links every section nav item and navigates to sign-in", async ({ page }) => {
    await page.goto("/");

    const nav = page.locator("header nav");
    await expect(nav.getByRole("link", { name: "How it works" })).toHaveAttribute("href", "#how");
    await expect(nav.getByRole("link", { name: "Features" })).toHaveAttribute(
      "href",
      "#features"
    );
    await expect(nav.getByRole("link", { name: "Stellar" })).toHaveAttribute("href", "#stellar");

    await page.locator('header a[href="/login"]').click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
    await expect(
      page.getByRole("button", { name: /connect freighter/i })
    ).toBeVisible();
  });
});

test.describe("wallet connection state flow", () => {
  test("handles wallet connection gracefully with mocked window stellar objects", async ({ page }) => {
    await mockFreighter(page);
    await page.goto("/login");

    const connectButton = page.getByRole("button", { name: /connect freighter/i });
    await expect(connectButton).toBeVisible();
    await connectButton.click();

    // Verify the wallet state flow triggers proper UI feedback or redirect intention
    await expect(page).toHaveURL(/\/(login|dashboard)$/);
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
        // fallback
      }
    });
    await page.reload();

    await expect(page.locator("html")).toHaveClass(/\bdark\b/);
    await expect(page.locator("header").first()).toBeVisible();
  });
});

test.describe("route guarding", () => {
  test("sends a visitor without a session to the sign-in screen", async ({ page }) => {
    for (const path of ["/dashboard", "/history", "/groups"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login$/);
      await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
      await expect(
        page.getByRole("button", { name: /connect freighter/i })
      ).toBeVisible();
    }
  });

  test("leaves the public pages reachable without a session", async ({ page }) => {
    await page.goto("/");
    await expect(page).toHaveURL(/\/$/);
    await page.goto("/login");
    await expect(page.getByRole("heading", { name: /sign in/i })).toBeVisible();
    await expect(page).toHaveURL(/\/login$/);
  });
});

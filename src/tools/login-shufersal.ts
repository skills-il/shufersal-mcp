import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ensureBrowser, isLoggedIn } from "../browser.js";
import { CONFIG } from "../config.js";

async function typeIntoField(page: import("puppeteer").Page, selector: string, value: string): Promise<void> {
	// Scroll into view first, then type — avoids "not clickable" on off-screen fields
	await page.evaluate((sel: string) => {
		const el = document.querySelector(sel) as HTMLInputElement;
		if (!el) throw new Error(`Selector not found: ${sel}`);
		el.scrollIntoView({ block: "center" });
		el.focus();
	}, selector);
	await page.type(selector, value, { delay: 30 });
}

export const registerLoginShufersalTool = (server: McpServer) => {
	server.registerTool(
		"login_shufersal",
		{
			description: "Log in to Shufersal using provided or configured credentials.",
			inputSchema: {
				username: z.string().optional().describe("Email address (falls back to SHUFERSAL_USERNAME env var)"),
				password: z.string().optional().describe("Password (falls back to SHUFERSAL_PASSWORD env var)"),
			}
		},
		async ({ username, password }: { username?: string; password?: string }) => {
			try {
				const user = username || CONFIG.SHUFERSAL_USERNAME;
				const pass = password || CONFIG.SHUFERSAL_PASSWORD;

				if (!user || !pass) {
					return {
						content: [{ type: "text", text: "No credentials provided. Pass username/password or set SHUFERSAL_USERNAME/SHUFERSAL_PASSWORD env vars." }],
						isError: true,
					};
				}

				const page = await ensureBrowser();

				// Check existing session first — navigate to home page and see if logged in
				await page.goto(CONFIG.SHUFERSAL_BASE_URL, { waitUntil: "networkidle2" });
				if (await isLoggedIn()) {
					return {
						content: [{ type: "text", text: `Already logged in (session reused from saved cookies).` }],
					};
				}

				// Navigate to login page
				await page.goto(CONFIG.SHUFERSAL_LOGIN_URL, { waitUntil: "networkidle2" });

				// Shufersal login form uses j_username / j_password / #forEntry
				await page.waitForSelector('input[name="j_username"]', { timeout: 10000 });

				await typeIntoField(page, 'input[name="j_username"]', user);
				await typeIntoField(page, 'input[name="j_password"]', pass);

				// Submit — scroll button into view and click via JS
				await page.evaluate(() => {
					const btn = (document.querySelector("#forEntry") || document.querySelector('button[type="submit"]')) as HTMLElement | null;
					if (!btn) throw new Error("Submit button not found");
					btn.scrollIntoView({ block: "center" });
					btn.click();
				});

				// Wait for post-login navigation
				await page.waitForNavigation({ waitUntil: "networkidle2", timeout: 15000 }).catch(() => {
					// Some SPAs don't trigger navigation events; proceed regardless
				});

				// Not on login page = success
				const currentUrl = page.url();
				const domLoggedIn = await isLoggedIn();

				if (!currentUrl.includes("/login") || domLoggedIn) {
					return {
						content: [{ type: "text", text: `Successfully logged in as ${user}.` }],
					};
				}

				// Capture any error message shown on page
				const errorMsg = await page.evaluate(() => {
					const err = document.querySelector('.error-message, .login-error, .js-login-error, [class*="error"]');
					return err?.textContent?.trim() || null;
				});

				return {
					content: [{ type: "text", text: `Login may have failed. URL: ${currentUrl}. Error: ${errorMsg || "none"}. Check browser window and retry.` }],
					isError: true,
				};
			} catch (error) {
				return {
					content: [{ type: "text", text: `Login error: ${(error as Error).message}` }],
					isError: true,
				};
			}
		}
	);
};

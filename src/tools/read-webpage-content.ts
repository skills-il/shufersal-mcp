import { z } from "zod";
import TurndownService from "turndown";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ensureBrowser } from "../browser.js";

export const registerReadWebpageContentTool = (server: McpServer) => {
    server.registerTool(
        "read_webpage_content",
        {
            description: "Fetch the content of a webpage and convert it to markdown format. " +
                "Useful for reading recipe pages or shopping lists before creating a shopping list table.",
            inputSchema: {
                url: z.string().describe("URL of the webpage to fetch and convert to markdown")
            }
        },
        async ({ url }: { url: string }) => {
            try {
                // Only fetch public web pages, never file:// or other schemes.
                let parsed: URL;
                try { parsed = new URL(url); } catch { parsed = new URL("invalid:"); }
                if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
                    return {
                        content: [{ type: "text", text: `Only http(s) URLs are supported, got: ${url}` }],
                        isError: true,
                    };
                }
                const page = await ensureBrowser();
                const response = await page.goto(url, { waitUntil: "domcontentloaded" });

                // goto() resolves to null for about:blank and same-URL hash changes;
                // the page itself is still readable then. ok() is a method in Puppeteer.
                if (response && !response.ok()) {
                    return {
                        content: [{
                            type: "text",
                            text: `Failed to load ${url}. HTTP status: ${response.status()} ${response.statusText()}`.trim(),
                        }],
                        isError: true,
                    };
                }

                const html = await page.content();
                const turndownService = new TurndownService();
                const content = turndownService
                    .remove("script")
                    .remove("style")
                    .turndown(html);

                return {
                    content: [{
                        type: "text",
                        text: content,
                    }],
                    isError: false,
                };
            } catch (error) {
                return {
                    content: [{
                        type: "text",
                        text: `Error reading webpage: ${(error as Error).message}`,
                    }],
                    isError: true,
                };
            }
        }
    );
};

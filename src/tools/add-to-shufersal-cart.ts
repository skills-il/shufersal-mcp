import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { ensureBrowser, executeScript } from "../browser.js";

export const registerAddToShufersalCartTool = (server: McpServer) => {
    server.registerTool(
        "add_to_shufersal_cart",
        {
            description: "Add a product to the shopping cart. Must be used after searching for the product.",
            inputSchema: {
                product_id: z.string().describe("Product ID from search results"),
                sellingMethod: z.string().describe("The sellingMethod.code value from search results, e.g. BY_UNIT (a string, not the whole object)"),
                qty: z.number().min(1).describe("Quantity to add to cart"),
                comment: z.string().optional().describe("Optional comment for the product"),
            }
        },
        async ({ product_id, sellingMethod, qty, comment }: { product_id: string, sellingMethod: string, qty: number, comment?: string }) => {
            try {
                const page = await ensureBrowser();
                if (!page.url().includes("shufersal")) {
                    return {
                        content: [{
                            type: "text",
                            text: "Please open the Shufersal website first using the 'open_shufersal' tool",
                        }],
                        isError: true,
                    };
                }

                const addToCartFunction = async (runArgs: { product_id: string, sellingMethod: string, qty: number, comment?: string }) => {
                    const response = await window.ajaxCall("/cart/add", JSON.stringify({
                        productCodePost: runArgs.product_id,
                        productCode: runArgs.product_id,
                        sellingMethod: runArgs.sellingMethod,
                        qty: runArgs.qty,
                        frontQuantity: runArgs.qty,
                        comment: runArgs.comment || "",
                        affiliateCode: ""
                    }), () => { }, null, {
                        openFrom: "SEARCH",
                        recommendationType: "AUTOCOMPLETE_LIST"
                    });

                    return response;
                };

                const result = await executeScript(addToCartFunction, [{ product_id, sellingMethod, qty, comment }]);
                const success = typeof result.result === "string" && (result.result as string).startsWith("<div class");

                return {
                    content: [{
                        type: "text",
                        text: `Product ${success ? "successfully added to" : "failed to add to"} cart\nConsole output:\n${result.logs.join("\n")}`,
                    }],
                    isError: !success,
                };
            } catch (error) {
                return {
                    content: [{
                        type: "text",
                        text: `Error adding to cart: ${(error as Error).message}`,
                    }],
                    isError: true,
                };
            }
        }
    );
};

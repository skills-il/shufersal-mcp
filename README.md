# Shufersal MCP Server

> **This is a fork** of [matipojo/shufersal-mcp](https://github.com/matipojo/shufersal-mcp), published to npm as [`@skills-il/shufersal-mcp`](https://www.npmjs.com/package/@skills-il/shufersal-mcp) by [Agent Skills Israel](https://agentskills.co.il) so it can be installed with `npx -y @skills-il/shufersal-mcp`. The upstream repo never published to npm, so users hit a 404 when following the documented install. We opened [matipojo/shufersal-mcp#4](https://github.com/matipojo/shufersal-mcp/issues/4) about this and got no response after ~4 weeks. All credit for the original implementation goes to [@matipojo](https://github.com/matipojo); we're happy to hand maintenance back upstream or contribute a PR if the original author wants to take over.

A Model Context Protocol server that provides automated shopping capabilities for the Shufersal website using Puppeteer. This server enables LLMs to interact with Shufersal's online shopping platform, search for products, create shopping lists, and add items to your cart.

## Key Features

- **Product Search**: Search Shufersal's product catalog, logged in user will get personalized results 
- **Cart Management**: Add products to your Shufersal shopping cart
- **Browser Automation**: Seamless interaction with the Shufersal website
- **Shopping List Management**: Create structured shopping lists from web links (e.g. recipe links)
- **Console Monitoring**: Track console logs from the browser automation (for debugging)

## Workflow

1. **Create Shopping List**: Use `create_shopping_list_table` to create a shopping list from your request or recipe link
2. **Open Shufersal**: Use `open_shufersal` to navigate to the Shufersal website (login required)
3. **Search Products**: Use `search_shufersal` to find products matching your shopping list items
4. **Add to Cart**: Use `add_to_shufersal_cart` to add found products to your shopping cart

## Components

### Tools

- **open_shufersal**
  - Open the Shufersal website and prepare for shopping (requires user login)
  - Input: `hasCreatedShoppingList` (boolean): Whether a shopping list has been created beforehand

- **search_shufersal**
  - Search for products on Shufersal website (results sorted by purchase history)
  - Input: `query` (string): Product search query (e.g., 'milk', 'bread', 'tomatoes')

- **add_to_shufersal_cart**
  - Add a product to the shopping cart (must be used after searching)
  - Inputs:
    - `product_id` (string): Product ID from search results
    - `sellingMethod` (string): Selling method from search results
    - `qty` (number): Quantity to add to cart
    - `comment` (string, optional): Optional comment for the product

#### Extra Tools for paste a recipe link

- **read_webpage_content**
  - Read and convert webpage content to markdown format
  - Input: `url` (string): URL of the webpage to read

- **create_shopping_list_table**
  - Create a shopping list table in markdown format from recipe ingredients
  - Input: `recipe` (array): Array of recipe ingredients with name, quantity, unit of measure, and optional brand


### Resources

The server provides access to:

1. **Console Logs** (`console://logs`)
   - Browser console output in text format
   - Includes all console messages from the browser automation

## Configuration

Requires a desktop environment: the server launches a visible Chrome window through Puppeteer (`headless: false`), so it does not run on headless servers or containers. The first `npx` run downloads Puppeteer's Chrome.

Claude Desktop configuration:

```json
{
  "mcpServers": {
    "shufersal": {
      "command": "npx",
      "args": ["-y", "@skills-il/shufersal-mcp"]
    }
  }
}
```

Optional environment variables (set them in the `env` block):

| Variable | Default | Purpose |
|----------|---------|---------|
| `PUPPETEER_USER_DATA_DIR` | `./puppeteer-user-data` (relative to the directory the client starts the server in) | Chrome profile directory, where your Shufersal login is kept |
| `SEARCH_ITEMS_LIMIT` | `15` | Maximum results returned by `search_shufersal` |

Example with a fixed profile directory:

```json
{
  "mcpServers": {
    "shufersal": {
      "command": "npx",
      "args": ["-y", "@skills-il/shufersal-mcp"],
      "env": { "PUPPETEER_USER_DATA_DIR": "<path/to/custom/user/data>" }
    }
  }
}
```

Behaviour notes:

- `read_webpage_content` returns an error (with the HTTP status) when the page answers with a non-2xx status, instead of converting the error page to markdown.
- `search_shufersal` and `add_to_shufersal_cart` require `open_shufersal` first; the search request times out after 15 seconds.
- If you close the Chrome window, the next tool call opens a new one.

## Security Notice

**IMPORTANT**: This tool automates browser interactions with the Shufersal website and stores browser data locally. Please be aware:

- Browser session data is stored in `PUPPETEER_USER_DATA_DIR` (default `./puppeteer-user-data/`, relative to the server's working directory)
- If you log into Shufersal during first use, the tool will save your session data in the user data directory
- Only use this tool with trusted MCP clients

## Development

### Building

```bash
npm run build
```

### Development Mode

```bash
npm run watch
```

### Linting

```bash
npm run lint
npm run lint:fix
```

## License

This MCP server is licensed under the MIT License. This means you are free to use, modify, and distribute the software, subject to the terms and conditions of the MIT License.
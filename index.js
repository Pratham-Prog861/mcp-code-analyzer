import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import eslint from "eslint";
import express from "express";

const server = new McpServer({
  name: "code-analyzer-mcp",
  version: "1.0.0",
});

server.tool(
  "analyze_code",
  "Analyze any JS/TS/React code and return suggestions",
  { code: { type: "string" } },
  async ({ code }) => {
    const linter = new eslint.ESLint({
      overrideConfigFile: true,
      overrideConfig: [{
        languageOptions: {
          ecmaVersion: 2021,
          sourceType: "module",
          globals: {
            console: "readonly",
            require: "readonly",
            module: "readonly",
            exports: "readonly",
            process: "readonly",
            __dirname: "readonly",
            __filename: "readonly"
          }
        },
        rules: {
          'prefer-const': 'error',
          'no-unused-vars': 'warn',
          'no-undef': 'error',
          'semi': 'error',
          'no-extra-semi': 'error',
          'no-unreachable': 'warn'
        }
      }]
    });
    const results = await linter.lintText(code);

    return {
      content: [
        {
          type: "text",
          text: JSON.stringify(
            {
              analysis: results[0].messages,
              summary:
                results[0].messages.length === 0
                  ? "Code looks clean! No issues found."
                  : `Found ${results[0].messages.length} issues.`,
            },
            null,
            2
          ),
        },
      ],
    };
  }
);

const transport = new StdioServerTransport();
await server.connect(transport);
console.log("MCP Code Analyzer Server (MCP Mode) running...");

const app = express();
app.use(express.json());

app.post("/analyze", async (req, res) => {
  try {
    const { code } = req.body;

    if (!code) {
      return res.status(400).json({ error: "code is required" });
    }

    const linter = new eslint.ESLint({
      overrideConfigFile: true,
      overrideConfig: [{
        languageOptions: {
          ecmaVersion: 2021,
          sourceType: "module",
          globals: {
            console: "readonly",
            require: "readonly",
            module: "readonly",
            exports: "readonly",
            process: "readonly",
            __dirname: "readonly",
            __filename: "readonly",
            window: "readonly",
            document: "readonly"
          }
        },
        rules: {
          semi: "error",
          "no-unused-vars": "warn",
          "no-undef": "error",
          "no-extra-semi": "error",
          "no-unreachable": "warn",
          "prefer-const": "error"
        }
      }]
    });

    const results = await linter.lintText(code);

    return res.json({
      analysis: results[0].messages,
      summary:
        results[0].messages.length === 0
          ? "Code looks clean! No issues found."
          : `Found ${results[0].messages.length} issues.`,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.listen(8000, () => {
  console.log("HTTP API running on http://localhost:8000/analyze");
});

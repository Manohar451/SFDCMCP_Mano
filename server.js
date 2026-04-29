import express from "express";

const app = express();

/**
 * ✅ IMPORTANT:
 * Only JSON middleware for tool calls.
 * DO NOT block SSE with global middleware side-effects.
 */
app.use(express.json());

/**
 * 🔧 Simple in-memory tool registry (optional extension point)
 */
const tools = {
  get_noc_status: async (input) => {
    return {
      loanNumber: input.loanNumber,
      status: "APPROVED",
      message: "NOC is approved"
    };
  }
};

/**
 * 🔌 SSE Endpoint (Cline connects here FIRST)
 * Must stay open and stream events
 */
app.get("/sse", (req, res) => {
  console.log("🔌 SSE client connected");

  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");

  res.flushHeaders?.();

  // Initial handshake (important for MCP clients)
  res.write(`event: connected\ndata: {}\n\n`);

  // Keep-alive ping (prevents proxy timeout)
  const interval = setInterval(() => {
    res.write(`: ping\n\n`);
  }, 15000);

  req.on("close", () => {
    console.log("❌ SSE client disconnected");
    clearInterval(interval);
    res.end();
  });
});

/**
 * 🧠 MCP Tool Endpoint (NORMAL HTTP JSON)
 * Cline calls this separately from /sse
 */
app.post("/mcp", async (req, res) => {
  try {
    console.log("🔧 MCP request received:", req.body);

    const { tool, input } = req.body;

    if (!tool || !tools[tool]) {
      return res.status(400).json({
        success: false,
        error: `Unknown tool: ${tool}`
      });
    }

    const result = await tools[tool](input || {});

    console.log("✅ Tool result:", result);

    return res.json({
      success: true,
      tool,
      result
    });

  } catch (err) {
    console.error("❌ MCP error:", err);

    return res.status(500).json({
      success: false,
      error: err.message
    });
  }
});

/**
 * 🩺 Health check
 */
app.get("/", (req, res) => {
  res.send("MCP Server running 🚀");
});

/**
 * 🚀 Start server
 */
const PORT = Number(process.env.PORT || 3000);

app.listen(PORT, "127.0.0.1", () => {
  console.log(`🚀 MCP server running at http://127.0.0.1:${PORT}`);
});
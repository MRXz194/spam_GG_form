// server.js — Node.js HTTP server for Form Auto-Filler
import { runBatch, generateResponse } from "./form-filler.js";
import fs from "fs";
import path from "path";
import http from "http";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3456;
const LOG_FILE = "logs/submissions.json";
const PROFILES_FILE = "profiles.json";

// Ensure logs dir exists
if (!fs.existsSync("logs")) fs.mkdirSync("logs");
if (!fs.existsSync(LOG_FILE)) fs.writeFileSync(LOG_FILE, "[]");

// SSE clients for real-time updates
const sseClients = new Set();
let currentBatch = null;
let abortController = null;

function broadcast(event, data) {
  const msg = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) {
    try { client.res.write(msg); } catch {}
  }
}

function readProfiles() {
  try {
    return JSON.parse(fs.readFileSync(PROFILES_FILE, "utf-8")).profiles;
  } catch {
    return [];
  }
}

function saveProfiles(profiles) {
  fs.writeFileSync(PROFILES_FILE, JSON.stringify({ profiles }, null, 2));
}

function readLog() {
  try {
    return JSON.parse(fs.readFileSync(LOG_FILE, "utf-8"));
  } catch {
    return [];
  }
}

function appendLog(entries) {
  const existing = readLog();
  const updated = [...existing, ...entries];
  fs.writeFileSync(LOG_FILE, JSON.stringify(updated, null, 2));
}

function getBody(req) {
  return new Promise((resolve, reject) => {
    let body = "";
    req.on("data", chunk => body += chunk.toString());
    req.on("end", () => {
      try { resolve(JSON.parse(body || "{}")); }
      catch (e) { reject(e); }
    });
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const method = req.method;

  // ── Auth Check ──
  const USERNAME = process.env.AUTH_USER || "admin";
  const PASSWORD = process.env.AUTH_PASS || "buncute";
  const auth = req.headers.authorization;

  if (!auth) {
    res.setHeader("WWW-Authenticate", 'Basic realm="BBN AutoFill Tool"');
    res.writeHead(401);
    res.end("Authentication required");
    return;
  }

  const [user, pass] = Buffer.from(auth.split(" ")[1], "base64").toString().split(":");
  if (user !== USERNAME || pass !== PASSWORD) {
    res.setHeader("WWW-Authenticate", 'Basic realm="BBN AutoFill Tool"');
    res.writeHead(401);
    res.end("Invalid credentials");
    return;
  }

  // CORS headers
  const corsHeaders = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type",
  };

  if (method === "OPTIONS") {
    res.writeHead(204, corsHeaders);
    res.end();
    return;
  }

  function json(data, status = 200) {
    res.writeHead(status, { ...corsHeaders, "Content-Type": "application/json" });
    res.end(JSON.stringify(data));
  }

  // ── Static files ──
  if (method === "GET" && !url.pathname.startsWith("/api/")) {
    let filePath = url.pathname === "/" ? "/public/index.html" : "/public" + url.pathname;
    const fullPath = path.join(__dirname, filePath);
    try {
      if (fs.existsSync(fullPath) && fs.statSync(fullPath).isFile()) {
        const ext = path.extname(fullPath);
        const mime = {
          ".html": "text/html",
          ".css": "text/css",
          ".js": "application/javascript",
          ".json": "application/json",
        }[ext] || "text/plain";
        res.writeHead(200, { "Content-Type": mime });
        fs.createReadStream(fullPath).pipe(res);
        return;
      }
    } catch {}
    res.writeHead(404);
    res.end("Not Found");
    return;
  }

  // ── SSE stream ──
  if (url.pathname === "/api/events") {
    res.writeHead(200, {
      ...corsHeaders,
      "Content-Type": "text/event-stream",
      "Cache-Control": "no-cache",
      "Connection": "keep-alive",
    });

    const client = { res };
    sseClients.add(client);

    req.on("close", () => {
      sseClients.delete(client);
    });

    // Send current status
    res.write(`event: status\ndata: ${JSON.stringify({ running: currentBatch !== null })}\n\n`);
    return;
  }

  // ── API: Get profiles ──
  if (url.pathname === "/api/profiles" && method === "GET") {
    return json(readProfiles());
  }

  // ── API: Update profiles ──
  if (url.pathname === "/api/profiles" && method === "POST") {
    const body = await getBody(req);
    saveProfiles(body.profiles);
    return json({ ok: true });
  }

  // ── API: Update single profile ──
  if (url.pathname.startsWith("/api/profiles/") && method === "PUT") {
    const profileId = url.pathname.split("/")[3];
    const profiles = readProfiles();
    const idx = profiles.findIndex(p => p.id === profileId);
    if (idx === -1) return json({ error: "Not found" }, 404);
    const body = await getBody(req);
    profiles[idx] = { ...profiles[idx], ...body };
    saveProfiles(profiles);
    return json({ ok: true });
  }

  // ── API: Open answers ──
  if (url.pathname === "/api/open-answers" && method === "POST") {
    const body = await getBody(req);
    if (body.q1) fs.writeFileSync("open-q1.txt", body.q1.join("\n"));
    if (body.q2) fs.writeFileSync("open-q2.txt", body.q2.join("\n"));
    return json({ ok: true });
  }

  if (url.pathname === "/api/open-answers" && method === "GET") {
    const q1 = fs.existsSync("open-q1.txt") ? fs.readFileSync("open-q1.txt", "utf-8").split("\n").filter(Boolean) : [];
    const q2 = fs.existsSync("open-q2.txt") ? fs.readFileSync("open-q2.txt", "utf-8").split("\n").filter(Boolean) : [];
    return json({ q1, q2 });
  }

  // ── API: Preview a response ──
  if (url.pathname === "/api/preview" && method === "POST") {
    const body = await getBody(req);
    const profiles = readProfiles();
    const profile = profiles.find(p => p.id === body.profileId) || profiles[0];
    const params = generateResponse(profile, null, null, body.noiseLevel ?? 1);
    const obj = {};
    for (const [k, v] of params) {
      if (obj[k]) {
        obj[k] = Array.isArray(obj[k]) ? [...obj[k], v] : [obj[k], v];
      } else {
        obj[k] = v;
      }
    }
    return json({ profile: profile.name, data: obj });
  }

  // ── API: Start batch ──
  if (url.pathname === "/api/start" && method === "POST") {
    if (currentBatch) return json({ error: "Already running" }, 409);

    const body = await getBody(req);
    const {
      totalCount = 50,
      delayMin = 1000,
      delayMax = 3000,
      noiseWeights = null,
      profileWeights = null,
    } = body;

    const profiles = readProfiles();

    // Apply custom weights if provided
    if (profileWeights) {
      for (const p of profiles) {
        if (profileWeights[p.id] !== undefined) {
          p.weight = profileWeights[p.id];
        }
      }
    }

    abortController = { aborted: false };
    const batchResults = [];

    currentBatch = runBatch({
      profiles,
      totalCount,
      delayMin,
      delayMax,
      noiseWeights,
      abortSignal: abortController,
      onProgress(progress) {
        batchResults.push(progress.result);
        broadcast("progress", progress);
      },
    }).then(({ results, successCount, failCount }) => {
      currentBatch = null;
      appendLog(results);
      broadcast("done", { successCount, failCount, total: results.length });
    }).catch(err => {
      currentBatch = null;
      broadcast("error", { message: err.message });
    });

    return json({ ok: true, message: `Starting ${totalCount} submissions...` });
  }

  // ── API: Stop batch ──
  if (url.pathname === "/api/stop" && method === "POST") {
    if (abortController) abortController.aborted = true;
    currentBatch = null;
    return json({ ok: true });
  }

  // ── API: Status ──
  if (url.pathname === "/api/status" && method === "GET") {
    return json({ running: currentBatch !== null });
  }

  // ── API: Logs ──
  if (url.pathname === "/api/logs" && method === "GET") {
    return json(readLog());
  }

  if (url.pathname === "/api/logs" && method === "DELETE") {
    fs.writeFileSync(LOG_FILE, "[]");
    return json({ ok: true });
  }

  json({ error: "Not found" }, 404);
});

server.listen(PORT, () => {
  console.log(`\n🚀 Form Auto-Filler Server running at http://localhost:${PORT}\n`);
});

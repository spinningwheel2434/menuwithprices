const http = require("http");
const fs = require("fs");
const path = require("path");

const DIST_DIR = path.join(__dirname, "dist");
const PORT = Number(process.env.PORT || 3000);
const CONTACT_LOG = path.join(__dirname, "data", "contact-submissions.jsonl");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon"
};

function resolveStaticFile(urlPath) {
  const cleaned = urlPath.replace(/^[/\\]+/, "");
  const safePath = path.normalize(cleaned).replace(/^(\.\.[/\\])+/, "");
  let candidate = path.join(DIST_DIR, safePath);

  if (fs.existsSync(candidate) && fs.statSync(candidate).isDirectory()) {
    candidate = path.join(candidate, "index.html");
  } else if (!fs.existsSync(candidate) && !path.extname(candidate)) {
    const withIndex = path.join(DIST_DIR, safePath, "index.html");
    if (fs.existsSync(withIndex)) {
      candidate = withIndex;
    }
  }

  if (
    candidate.startsWith(DIST_DIR) &&
    fs.existsSync(candidate) &&
    fs.statSync(candidate).isFile()
  ) {
    return candidate;
  }
  return null;
}

const server = http.createServer((req, res) => {
  const normalizedRawUrl = (req.url || "/").replace(/^\/{2,}/, "/");
  let reqUrl;
  try {
    reqUrl = new URL(normalizedRawUrl, `http://${req.headers.host || "localhost"}`);
  } catch {
    res.writeHead(400, { "Content-Type": "text/plain; charset=utf-8" });
    res.end("Bad Request");
    return;
  }
  const pathname = decodeURIComponent(reqUrl.pathname).replace(/\/{2,}/g, "/");

  // Handle contact form submission endpoint
  if (req.method === "POST" && pathname === "/api/contact") {
    let body = "";
    req.on("data", (chunk) => {
      body += chunk;
      if (body.length > 32768) req.destroy();
    });
    req.on("end", () => {
      try {
        const parsed = JSON.parse(body || "{}");
        const entry = {
          receivedAt: new Date().toISOString(),
          name: String(parsed.name || "").slice(0, 120),
          email: String(parsed.email || "").slice(0, 160),
          topic: String(parsed.topic || "general").slice(0, 60),
          message: String(parsed.message || "").slice(0, 2000)
        };
        fs.appendFileSync(CONTACT_LOG, JSON.stringify(entry) + "\n", "utf8");
        res.writeHead(200, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: true }));
      } catch {
        res.writeHead(400, { "Content-Type": "application/json; charset=utf-8" });
        res.end(JSON.stringify({ ok: false, error: "Invalid request" }));
      }
    });
    return;
  }

  // Canonicalize explicit .../index.html requests to clean directory URLs (avoid duplicate URLs)
  if (pathname === "/index.html") {
    res.writeHead(301, { Location: `/${reqUrl.search}` });
    res.end();
    return;
  }
  if (pathname.endsWith("/index.html")) {
    const cleanDir = pathname.slice(0, -"index.html".length);
    const dirTarget = resolveStaticFile(cleanDir);
    if (dirTarget) {
      res.writeHead(301, { Location: `${cleanDir}${reqUrl.search}` });
      res.end();
      return;
    }
  }

  // Helpful redirects for container paths and common sitemap aliases
  if (pathname === "/menu" || pathname === "/menu/") {
    res.writeHead(301, { Location: `/menus/${reqUrl.search}` });
    res.end();
    return;
  }
  if (pathname === "/category" || pathname === "/category/") {
    res.writeHead(301, { Location: `/categories/${reqUrl.search}` });
    res.end();
    return;
  }
  if (
    pathname === "/sitemap" ||
    pathname === "/sitemap/" ||
    pathname === "/sitemap.xml/" ||
    pathname === "/sitemap_index.xml"
  ) {
    res.writeHead(301, { Location: `/sitemap.xml` });
    res.end();
    return;
  }

  // Redirect clean paths without trailing slash for directory routes (except files)
  if (!pathname.endsWith("/") && !path.extname(pathname)) {
    const dirIndex = path.join(DIST_DIR, pathname, "index.html");
    if (fs.existsSync(dirIndex)) {
      res.writeHead(301, { Location: `${pathname}/${reqUrl.search}` });
      res.end();
      return;
    }
  }

  const filePath = resolveStaticFile(pathname);
  if (!filePath) {
    const notFoundPath = path.join(DIST_DIR, "404.html");
    res.writeHead(404, {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-cache"
    });
    if (fs.existsSync(notFoundPath)) {
      fs.createReadStream(notFoundPath).pipe(res);
    } else {
      res.end("<h1>404 – Page Not Found</h1><p><a href='/'>Return to Menu With Prices</a></p>");
    }
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const mimeType = MIME_TYPES[ext] || "application/octet-stream";
  res.writeHead(200, {
    "Content-Type": mimeType,
    "Cache-Control": "no-cache"
  });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(PORT, () => {
  console.log(`Menu With Prices running at http://localhost:${PORT}/`);
});

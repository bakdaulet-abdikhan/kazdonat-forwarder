// Forwards the old kaz-donat.onrender.com address to https://kazdonat.kz.
// API calls (PC app donations, device links) are proxied; pages and files get a redirect,
// so almost no bandwidth goes through Render.
const http = require("http");
const https = require("https");
const TARGET = "kazdonat.kz";
const PROXY = /^\/(donate|api\/|socket\.io\/|check-auth)/;

http.createServer((req, res) => {
  if (req.url === "/__ping") return res.end("ok");
  if (!PROXY.test(req.url)) {
    res.writeHead(308, { Location: `https://${TARGET}${req.url}` });
    return res.end();
  }
  const headers = { ...req.headers, host: TARGET };
  delete headers["x-forwarded-host"];
  const up = https.request({ host: TARGET, path: req.url, method: req.method, headers }, (r) => {
    res.writeHead(r.statusCode, r.headers);
    r.pipe(res);
  });
  up.on("error", (e) => { res.writeHead(502); res.end("upstream error: " + e.message); });
  req.pipe(up);
}).listen(process.env.PORT || 10000, () => console.log("forwarder up"));

// Free instances sleep after 15 min without traffic; a sleeping one takes ~1 min to wake,
// which could drop a donation. Ping ourselves every 10 min.
if (process.env.RENDER_EXTERNAL_URL) {
  setInterval(() => https.get(process.env.RENDER_EXTERNAL_URL + "/__ping").on("error", () => {}), 10 * 60 * 1000);
}

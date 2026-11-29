/**
 * A local HTTP server for `no-dead-urls` tests, run in a child process, because
 * the rule blocks the main thread while its worker checks links.
 * It sends its port to the parent process once it is listening.
 */
import http from "node:http";
import type { AddressInfo } from "node:net";

const hits = new Map<string, number>();
let inFlight = 0;
let maxInFlight = 0;

const page = `<!doctype html>
<html>
  <body>
    <h1 id="intro">Intro</h1>
    <a name="legacy"></a>
    <h2><a id="user-content-install" href="#install"></a>Install</h2>
  </body>
</html>`;

/**
 * A page that refreshes to the given URL.
 */
function refresh(url: string) {
  return `<!doctype html><html><head><meta http-equiv="refresh" content="0; url=${url}"></head></html>`;
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const route = url.pathname;
  if (route === "/hits") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(hits.get(url.searchParams.get("path") ?? "") ?? 0));
    return;
  }
  if (route === "/max-in-flight") {
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(maxInFlight));
    return;
  }
  const count = (hits.get(route) ?? 0) + 1;
  hits.set(route, count);
  const html = { "content-type": "text/html; charset=utf-8" };
  if (route.startsWith("/concurrent")) {
    // Answer after a delay, recording the most requests in flight at once.
    inFlight += 1;
    maxInFlight = Math.max(maxInFlight, inFlight);
    setTimeout(() => {
      inFlight -= 1;
      res.writeHead(200, html);
      res.end(page);
    }, 100);
  } else if (route.startsWith("/page")) {
    res.writeHead(200, html);
    res.end(page);
  } else if (route.startsWith("/redirect")) {
    res.writeHead(301, { location: "/page" });
    res.end();
  } else if (route.startsWith("/refresh")) {
    res.writeHead(200, html);
    res.end(refresh("/page"));
  } else if (route.startsWith("/loop-a")) {
    res.writeHead(200, html);
    res.end(refresh(route.replace("/loop-a", "/loop-b")));
  } else if (route.startsWith("/loop-b")) {
    res.writeHead(200, html);
    res.end(refresh(route.replace("/loop-b", "/loop-a")));
  } else if (route.startsWith("/http-loop")) {
    res.writeHead(302, { location: route });
    res.end();
  } else if (route.startsWith("/chain/")) {
    const n = Number(route.slice("/chain/".length));
    res.writeHead(302, { location: `/chain/${n + 1}` });
    res.end();
  } else if (route.startsWith("/server-error")) {
    res.writeHead(500, html);
    res.end();
  } else if (route.startsWith("/rate-limited")) {
    if (count === 1) {
      res.writeHead(429, { "retry-after": "1" });
    } else {
      res.writeHead(200, html);
    }
    res.end(count === 1 ? "" : page);
  } else if (route.startsWith("/forbidden")) {
    res.writeHead(403, html);
    res.end();
  } else if (route.startsWith("/challenge")) {
    res.writeHead(403, { ...html, "cf-mitigated": "challenge" });
    res.end("<html><body>Just a moment...</body></html>");
  } else if (route.startsWith("/slow-body")) {
    res.writeHead(200, html);
    // Send the start of the page and never finish it.
    res.write("<!doctype html><html><body>");
  } else {
    res.writeHead(404, html);
    res.end();
  }
});

server.listen(0, "127.0.0.1", () => {
  process.send?.((server.address() as AddressInfo).port);
});
process.on("disconnect", () => {
  server.closeAllConnections();
  server.close();
});

import assert from "assert";
import http from "http";
import type { AddressInfo } from "net";
import { checkUrlResourceStatus } from "../../../src/workers/lib/check-url-resource-status.ts";

describe("checkUrlResourceStatus", () => {
  let server: http.Server;
  let requests = 0;
  let statuses: number[] = [];

  /** Get a URL served by the local test server. */
  function serverUrl(): URL {
    const { port } = server.address() as AddressInfo;
    return new URL(`http://127.0.0.1:${port}/`);
  }

  before(async () => {
    server = http.createServer((req, res) => {
      const { pathname } = new URL(String(req.url), "http://localhost");
      if (pathname === "/redirect") {
        requests++;
        res.writeHead(302, { location: "/page" });
        res.end();
        return;
      }
      if (pathname === "/noscript-refresh") {
        requests++;
        res.writeHead(200, { "content-type": "text/html" });
        res.end(
          '<noscript><meta http-equiv="refresh" content="0; url=/nojs"></noscript>' +
            '<h1 id="present">Present</h1>',
        );
        return;
      }
      if (pathname === "/nojs") {
        requests++;
        res.writeHead(200, { "content-type": "text/html" });
        res.end("<h1>No JavaScript</h1>");
        return;
      }
      if (pathname === "/page") {
        requests++;
        res.writeHead(200, { "content-type": "text/html" });
        res.end('<h1 id="present">Page</h1>');
        return;
      }
      const status = statuses[requests] ?? statuses[statuses.length - 1];
      requests++;
      res.writeHead(status, { "content-type": "text/plain" });
      res.end();
    });
    await new Promise<void>((resolve) => {
      server.listen(0, "127.0.0.1", resolve);
    });
  });

  after(async () => {
    await new Promise((resolve) => server.close(resolve));
  });

  beforeEach(() => {
    requests = 0;
  });

  const options = { checkAnchor: false, maxRedirects: 5, timeout: 3000 };

  it("retries a server error and succeeds", async () => {
    statuses = [503, 200];
    const result = await checkUrlResourceStatus(serverUrl(), null, {
      ...options,
      maxRetries: 1,
    });
    assert.strictEqual(result.type, "success");
    assert.strictEqual(requests, 2);
  });

  it("stops after maxRetries retries of a server error", async () => {
    statuses = [503];
    const result = await checkUrlResourceStatus(serverUrl(), null, {
      ...options,
      maxRetries: 2,
    });
    assert.deepStrictEqual(result, {
      type: "error",
      error: { type: "response", status: 503 },
      url: serverUrl().href,
    });
    assert.strictEqual(requests, 3);
  });

  it("does not retry a client error", async () => {
    statuses = [404];
    const result = await checkUrlResourceStatus(serverUrl(), null, {
      ...options,
      maxRetries: 2,
    });
    assert.strictEqual(result.type, "error");
    assert.strictEqual(requests, 1);
  });

  it("checks the fragment on the page after a redirect", async () => {
    const present = await checkUrlResourceStatus(
      new URL("redirect#present", serverUrl()),
      null,
      { ...options, checkAnchor: true, maxRetries: 0 },
    );
    assert.strictEqual(present.type, "success");

    const missing = await checkUrlResourceStatus(
      new URL("redirect#missing", serverUrl()),
      null,
      { ...options, checkAnchor: true, maxRetries: 0 },
    );
    assert.deepStrictEqual(missing, {
      type: "error",
      error: {
        type: "missing-anchor",
        url: new URL("page", serverUrl()).href,
        fragment: "missing",
      },
      url: new URL("page#missing", serverUrl()).href,
    });
  });

  it("does not keep the fragment on a meta refresh", async () => {
    const url = new URL("noscript-refresh#present", serverUrl());
    const result = await checkUrlResourceStatus(url, null, {
      ...options,
      checkAnchor: true,
      maxRetries: 0,
    });
    assert.deepStrictEqual(result, {
      type: "success",
      url: new URL("nojs", serverUrl()).href,
    });
  });
});

describe("checkUrlResourceStatus with a proxy", () => {
  // eslint-disable-next-line no-process-env -- Set the proxy environment variables.
  const env = process.env;
  const PROXY_ENV = [
    "https_proxy",
    "HTTPS_PROXY",
    "http_proxy",
    "HTTP_PROXY",
    "npm_config_https_proxy",
    "npm_config_http_proxy",
  ];
  const savedEnv = new Map<string, string | undefined>();
  const proxiedUrls: string[] = [];
  let proxy: http.Server;

  before(async () => {
    proxy = http.createServer((req, res) => {
      proxiedUrls.push(String(req.url));
      res.writeHead(200, { "content-type": "text/plain" });
      res.end();
    });
    await new Promise<void>((resolve) => {
      proxy.listen(0, "127.0.0.1", resolve);
    });
    const { port } = proxy.address() as AddressInfo;
    for (const key of PROXY_ENV) {
      savedEnv.set(key, env[key]);
      delete env[key];
    }
    env.HTTP_PROXY = `http://127.0.0.1:${port}`;
  });

  after(async () => {
    for (const [key, value] of savedEnv) {
      if (value == null) delete env[key];
      else env[key] = value;
    }
    await new Promise((resolve) => proxy.close(resolve));
  });

  it("sends the request through the proxy", async () => {
    const result = await checkUrlResourceStatus(
      new URL("http://example.test/"),
      null,
      { checkAnchor: false, maxRedirects: 5, maxRetries: 0, timeout: 3000 },
    );
    assert.deepStrictEqual(result, {
      type: "success",
      url: "http://example.test/",
    });
    assert.deepStrictEqual(proxiedUrls, ["http://example.test/"]);
  });
});

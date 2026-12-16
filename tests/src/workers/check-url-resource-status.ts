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
      if (req.url === "/duplicate-content-type") {
        requests++;
        // Sent as two headers, which `fetch` joins with a comma.
        res.setHeader("content-type", [
          "text/html",
          "text/html; charset=utf-8",
        ]);
        res.end("<!doctype html><title>Duplicate content-type</title>");
        return;
      }
      if (req.url === "/never-ends") {
        requests++;
        res.writeHead(200, { "content-type": "text/html" });
        res.write("<!doctype html><title>Never ends</title>");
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
    server.closeAllConnections();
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

  it("does not report a page with an invalid content-type", async () => {
    const url = new URL("duplicate-content-type", serverUrl());
    const result = await checkUrlResourceStatus(url, null, {
      ...options,
      maxRetries: 1,
    });
    assert.deepStrictEqual(result, { type: "success", url: url.href });
    assert.strictEqual(requests, 1);
  });

  it("times out a page whose body never ends", async () => {
    const url = new URL("never-ends", serverUrl());
    const result = await checkUrlResourceStatus(url, null, {
      ...options,
      maxRetries: 1,
      timeout: 500,
    });
    assert.strictEqual(result.type, "error");
    assert.strictEqual(result.error.type, "fetch");
    assert.strictEqual(requests, 2);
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

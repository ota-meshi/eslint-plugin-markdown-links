import assert from "assert";
import http from "http";
import type { AddressInfo } from "net";
import { checkUrlResourceStatus } from "../../../src/workers/lib/check-url-resource-status.ts";

describe("checkUrlResourceStatus", () => {
  let server: http.Server;
  let requests = 0;
  let statuses: number[] = [];
  let inFlight = 0;
  let maxInFlight = 0;

  /** Get a URL served by the local test server. */
  function serverUrl(): URL {
    const { port } = server.address() as AddressInfo;
    return new URL(`http://127.0.0.1:${port}/`);
  }

  before(async () => {
    server = http.createServer((req, res) => {
      if (req.url?.startsWith("/slow")) {
        requests++;
        inFlight++;
        maxInFlight = Math.max(maxInFlight, inFlight);
        setTimeout(() => {
          inFlight--;
          res.writeHead(200, { "content-type": "text/plain" });
          res.end();
        }, 100);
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
    maxInFlight = 0;
  });

  const options = {
    checkAnchor: false,
    maxRedirects: 5,
    maxConcurrencyPerHost: 2,
    timeout: 3000,
  };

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

  [1, 2, 3].forEach((maxConcurrencyPerHost) => {
    it(`limits requests to one host with maxConcurrencyPerHost: ${maxConcurrencyPerHost}`, async () => {
      const results = await Promise.all(
        [1, 2, 3, 4, 5, 6].map((n) =>
          checkUrlResourceStatus(new URL(`slow/${n}`, serverUrl()), null, {
            ...options,
            maxRetries: 0,
            maxConcurrencyPerHost,
            // Waiting for a slot does not count toward the timeout.
            timeout: 250,
          }),
        ),
      );
      assert.deepStrictEqual(
        results.map((result) => result.type),
        ["success", "success", "success", "success", "success", "success"],
      );
      assert.strictEqual(requests, 6);
      assert.strictEqual(maxInFlight, maxConcurrencyPerHost);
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
      {
        checkAnchor: false,
        maxRedirects: 5,
        maxRetries: 0,
        maxConcurrencyPerHost: 2,
        timeout: 3000,
      },
    );
    assert.deepStrictEqual(result, {
      type: "success",
      url: "http://example.test/",
    });
    assert.deepStrictEqual(proxiedUrls, ["http://example.test/"]);
  });
});

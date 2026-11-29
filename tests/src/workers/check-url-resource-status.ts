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
    server = http.createServer((_req, res) => {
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
});

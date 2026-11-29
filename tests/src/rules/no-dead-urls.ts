import assert from "assert";
import { fork, type ChildProcess } from "child_process";
import path from "path";
import { fileURLToPath } from "url";
import { Linter } from "eslint";
import markdown from "@eslint/markdown";
import { SnapshotRuleTester } from "eslint-snapshot-rule-tester";
import rule from "../../../src/rules/no-dead-urls.ts";
import { loadTestCases } from "../../utils/utils.ts";

const tester = new SnapshotRuleTester();

tester.run("no-dead-urls", rule as any, await loadTestCases("no-dead-urls"));

describe("no-dead-urls with a local server", () => {
  const dirname = path.dirname(fileURLToPath(import.meta.url));
  let server: ChildProcess, base: string;

  before(async () => {
    server = fork(path.resolve(dirname, "../../utils/link-server.ts"));
    const port = await new Promise<number>((resolve) => {
      server.once("message", (message) => resolve(Number(message)));
    });
    base = `http://127.0.0.1:${port}`;
  });

  after(() => {
    server.disconnect();
  });

  /**
   * Lint links to the local server, and return the reported messages.
   */
  function lint(paths: string[], options: Record<string, unknown> = {}) {
    const code = paths.map((p) => `- <${base}${p}>`).join("\n");
    const linter = new Linter();
    return linter
      .verify(
        code,
        [
          {
            files: ["**/*.md"],
            plugins: {
              markdown,
              "markdown-links": { rules: { "no-dead-urls": rule as any } },
            },
            language: "markdown/gfm",
            rules: {
              "markdown-links/no-dead-urls": [
                "error",
                { ignoreLocalhost: false, ...options },
              ],
            },
          },
        ],
        "test.md",
      )
      .map(({ line, messageId, message }) => ({ line, messageId, message }));
  }

  /**
   * Get the number of requests that the local server received for a path.
   */
  async function hits(p: string): Promise<number> {
    const response = await fetch(`${base}/hits?path=${encodeURIComponent(p)}`);
    return Number(await response.json());
  }

  it("stops retrying a server error after maxRetries (#164)", async () => {
    const messages = lint(["/server-error"], { maxRetries: 2 });
    assert.deepStrictEqual(
      messages.map((m) => m.messageId),
      ["notOkResponseLink"],
    );
    assert.match(messages[0].message, /status code '500'/u);
    assert.strictEqual(await hits("/server-error"), 3);
  });

  it("retries a rate-limited link after its Retry-After delay (#42)", async () => {
    assert.deepStrictEqual(lint(["/rate-limited"]), []);
    assert.strictEqual(await hits("/rate-limited"), 2);
  });

  it("does not report a link behind a bot challenge (#42)", () => {
    assert.deepStrictEqual(lint(["/challenge"]), []);
  });

  it("reports blocked links with reportBlocked", () => {
    assert.deepStrictEqual(lint(["/forbidden", "/challenge-reported"]), []);
    const messages = lint(["/forbidden", "/challenge-reported"], {
      reportBlocked: true,
    });
    assert.deepStrictEqual(
      messages.map((m) => [m.line, m.messageId]),
      [
        [1, "blockedLink"],
        [2, "blockedLink"],
      ],
    );
    assert.match(messages[0].message, /\(status code '403'\)/u);
    assert.match(
      messages[1].message,
      /\(Cloudflare challenge, status code '403'\)/u,
    );
  });

  it("sends at most two requests at a time to one host (#42)", async () => {
    assert.deepStrictEqual(
      lint([
        "/concurrent/1",
        "/concurrent/2",
        "/concurrent/3",
        "/concurrent/4",
        "/concurrent/5",
        "/concurrent/6",
      ]),
      [],
    );
    const response = await fetch(`${base}/max-in-flight`);
    assert.strictEqual(Number(await response.json()), 2);
  });

  it("requests a page once for all of its fragments", async () => {
    assert.deepStrictEqual(
      lint(["/page-once#intro", "/page-once#legacy", "/page-once#install"]),
      [],
    );
    assert.strictEqual(await hits("/page-once"), 1);
  });

  it("accepts <a name> anchors, #top, and GitHub user-content- ids (#155)", () => {
    assert.deepStrictEqual(
      lint([
        "/page-anchors#legacy",
        "/page-anchors#top",
        "/page-anchors#install",
      ]),
      [],
    );
  });

  it("checks fragments after redirects and meta refreshes", () => {
    const messages = lint([
      "/redirect-fragment#intro",
      "/redirect-fragment#missing",
      "/refresh-fragment#intro",
      "/refresh-fragment#missing",
    ]);
    assert.deepStrictEqual(
      messages.map(({ line, messageId }) => ({ line, messageId })),
      [
        { line: 2, messageId: "missingAnchor" },
        { line: 4, messageId: "missingAnchor" },
      ],
    );
  });

  it("reports a meta refresh loop", () => {
    assert.deepStrictEqual(
      lint(["/loop-a"]).map((m) => m.messageId),
      ["redirectLoop"],
    );
  });

  it("reports a redirect loop", () => {
    assert.deepStrictEqual(
      lint(["/http-loop"]).map((m) => m.messageId),
      ["redirectLoop"],
    );
  });

  it("reports more redirects than maxRedirects", () => {
    const messages = lint(["/chain/0"], { maxRedirects: 2 });
    assert.deepStrictEqual(
      messages.map((m) => m.messageId),
      ["overMaxRedirect"],
    );
    assert.match(messages[0].message, /allowed: 2, actual: 3/u);
  });

  it("times out a page whose body never ends", () => {
    assert.deepStrictEqual(
      lint(["/slow-body"], { timeout: 1000, maxRetries: 0 }).map(
        (m) => m.messageId,
      ),
      ["deadLink"],
    );
  });
});

import { createSyncFn } from "synckit";
import type { Link, Definition, Image } from "mdast";
import { createRule } from "../utils/index.ts";
import type {
  UrlStatus,
  Params as WorkerParams,
} from "../workers/check-url-resource-status-worker.ts";
import { toRegExp } from "../utils/regexp.ts";
import path from "node:path";
import fs from "node:fs";
import { allowedAnchorsToAnchorAllowlist } from "../utils/allowed-anchors-option.ts";
import { fileURLToPath } from "node:url";

const RE_IS_LOCALHOST =
  /^https?:\/\/(?:localhost|127\.0\.0\.1|0\.0\.0\.0|::1)(?::\d+)?/u;

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const workerPath = filename.endsWith(".ts")
  ? path.resolve(dirname, "../workers/check-url-resource-status-worker.ts")
  : path.resolve(dirname, "./check-url-resource-status-worker.js");
if (!fs.existsSync(workerPath)) {
  throw new Error(`Worker file not found: ${workerPath}`);
}
const checkUrls =
  createSyncFn<(params: WorkerParams) => UrlStatus[]>(workerPath);

export default createRule<
  [
    {
      ignoreLocalhost?: boolean;
      ignoreUrls?: string[];
      allowedAnchors?: Record<string, string>;
      checkAnchor?: boolean;
      maxRedirects?: number;
      maxRetries?: number;
      timeout?: number;
      reportBlocked?: boolean;
    }?,
  ]
>("no-dead-urls", {
  meta: {
    type: "problem",
    docs: {
      description: "disallow dead external link urls",
      categories: null,
      listCategory: "Markdown Link",
    },
    languages: ["markdown/*", "markdown-preferences/*"],
    fixable: undefined,
    hasSuggestions: false,
    schema: [
      {
        type: "object",
        properties: {
          ignoreLocalhost: {
            type: "boolean",
          },
          ignoreUrls: {
            type: "array",
            items: {
              type: "string",
            },
            uniqueItems: true,
          },
          allowedAnchors: {
            type: "object",
            patternProperties: {
              ".*": {
                type: "string",
              },
            },
            additionalProperties: false,
          },
          checkAnchor: {
            type: "boolean",
          },
          maxRedirects: {
            type: "integer",
            minimum: 0,
          },
          maxRetries: {
            type: "integer",
            minimum: 0,
          },
          timeout: {
            type: "integer",
            minimum: 0,
          },
          reportBlocked: {
            type: "boolean",
          },
        },
        additionalProperties: false,
      },
    ],
    messages: {
      deadLink:
        "The link '{{url}}' appears to be unreachable or dead. Please verify the URL or update it to a valid, working link.",
      notOkResponseLink:
        "The link '{{url}}' responded with status code '{{status}}'. Please check if the URL is correct and accessible.",
      missingAnchor:
        "The anchor fragment '{{fragment}}' in '{{url}}' was not found on the target page. Please update or remove the fragment as appropriate.",
      overMaxRedirect:
        "The link '{{url}}' exceeded the maximum number of redirects (allowed: {{maxRedirects}}, actual: {{redirects}}). Please check if the URL is correct or if there is a redirect loop.",
      blockedLink:
        "The link '{{url}}' could not be verified because the site blocked an automated request ({{detail}}). Please check it in a browser.",
      redirectLoop:
        "The link '{{url}}' redirects in a loop. Please check if the URL is correct.",
      invalidUrlInSharedDeclarativeRefresh:
        "The redirect destination '{{redirectUrl}}' (from '{{url}}') is invalid in a shared declarative refresh context. Please ensure the redirect URL is correct and accessible.",
    },
  },
  create(context) {
    const links = new Map<string, (Link | Definition | Image)[]>();
    const options = context.options[0];
    const ignoreLocalhost = options?.ignoreLocalhost ?? true;
    const ignoreUrls = options?.ignoreUrls?.map((url) => toRegExp(url)) ?? [];
    const anchorAllowlist = allowedAnchorsToAnchorAllowlist(
      options?.allowedAnchors ?? { "/./u": "/^:~:/u" },
    );
    const checkAnchor = options?.checkAnchor ?? true;
    const maxRedirects = options?.maxRedirects ?? 5;
    const maxRetries = options?.maxRetries ?? 1;
    const timeout = options?.timeout ?? 3000;
    const reportBlocked = options?.reportBlocked ?? false;

    /**
     * Checks whether the given URL should be ignored.
     */
    function isIgnore(url: string): boolean {
      if (ignoreLocalhost && RE_IS_LOCALHOST.test(url)) {
        return true;
      }
      return ignoreUrls.some((pattern) => pattern.test(url));
    }

    /**
     * Normalizes the given URL string.
     */
    function normalizeUrl(url: string) {
      if (!checkAnchor) {
        return removeFragment(url);
      }
      return URL.parse(url)?.href ?? url;
    }

    return {
      "root:exit"() {
        for (const result of checkUrls({
          urls: [...links.keys()],
          checkUrlsOptions: {
            checkAnchor,
            maxRedirects,
            maxRetries,
            timeout,
            NODE_TLS_REJECT_UNAUTHORIZED:
              // eslint-disable-next-line no-process-env -- Pass environment variables to workers.
              process.env.NODE_TLS_REJECT_UNAUTHORIZED,
          },
        })) {
          if (result.status.type === "blocked") {
            if (reportBlocked) {
              const { status, challenge } = result.status;
              const detail = [
                challenge && `${challenge} challenge`,
                status !== undefined && `status code '${status}'`,
              ]
                .filter(Boolean)
                .join(", ");
              for (const node of links.get(result.url) ?? []) {
                context.report({
                  node,
                  messageId: "blockedLink",
                  data: { url: result.url, detail: detail || "blocked" },
                });
              }
            }
            continue;
          }
          if (result.status.type !== "error") continue;
          const error = result.status.error;
          if (error.type === "missing-anchor") {
            const responseUrl = new URL(error.url);
            const baseUrl = responseUrl.origin + responseUrl.pathname;
            if (
              anchorAllowlist.some(
                ([urlRe, fragmentRe]) =>
                  urlRe.test(baseUrl) && fragmentRe.test(error.fragment),
              )
            )
              continue;
          }
          const nodes = links.get(result.url) ?? [];
          for (const node of nodes) {
            if (error.type === "fetch") {
              context.report({
                node,
                messageId: "deadLink",
                data: { url: result.url },
              });
            } else if (error.type === "response") {
              context.report({
                node,
                messageId: "notOkResponseLink",
                data: {
                  url: result.url,
                  status: String(error.status),
                },
              });
            } else if (error.type === "missing-anchor") {
              context.report({
                node,
                messageId: "missingAnchor",
                data: {
                  url: removeFragment(result.url),
                  fragment: error.fragment,
                },
              });
            } else if (error.type === "max-redirect") {
              context.report({
                node,
                messageId: "overMaxRedirect",
                data: {
                  url: result.url,
                  maxRedirects: String(error.maxRedirects),
                  redirects: String(error.redirects),
                },
              });
            } else if (error.type === "redirect-loop") {
              context.report({
                node,
                messageId: "redirectLoop",
                data: { url: result.url },
              });
            } else if (error.type === "shared-declarative-refresh") {
              context.report({
                node,
                messageId: "invalidUrlInSharedDeclarativeRefresh",
                data: {
                  url: result.url,
                  redirectUrl: error.url,
                },
              });
            } else {
              context.report({
                node,
                messageId: "deadLink",
                data: { url: result.url },
              });
            }
          }
        }
      },
      "link, definition, image"(node: Link | Definition | Image) {
        const url = node.url;
        if (!url || !url.startsWith("http") || isIgnore(url)) return;
        const normalized = normalizeUrl(url);
        if (isIgnore(normalized)) return;
        const nodes = links.get(normalized) ?? [];
        nodes.push(node);
        links.set(normalized, nodes);
      },
    };
  },
});

/**
 * Removes the fragment identifier from the given URL string.
 */
function removeFragment(urlString: string): string {
  const url = URL.parse(urlString);
  if (!url) return urlString;
  url.hash = "";
  return url.href;
}

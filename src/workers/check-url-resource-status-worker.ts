import path from "node:path";
import { fileURLToPath } from "node:url";
import type { LinkCheckResult } from "js-link-checker";
import {
  checkUrls as checkLinks,
  FileStore,
  RedirectLimitError,
  RedirectLoopError,
} from "js-link-checker";
import { runAsWorker } from "synckit";

export type Options = {
  checkAnchor: boolean;
  maxRedirects: number;
  maxRetries: number;
  timeout: number;
  NODE_TLS_REJECT_UNAUTHORIZED?: string;
};

export type Params = {
  urls: string[];
  checkUrlsOptions: Options;
};

export type ErrorResult = {
  type: "error";
  error:
    | { type: "fetch"; message: string }
    | { type: "response"; status: number }
    | { type: "missing-anchor"; url: string; fragment: string }
    | { type: "max-redirect"; redirects: number; maxRedirects: number }
    | { type: "redirect-loop" }
    | { type: "shared-declarative-refresh"; url: string };
};

export type UrlStatus = {
  url: string;
  status:
    | { type: "success" }
    | { type: "blocked"; status?: number; challenge?: string }
    | ErrorResult;
};

const TTL_FOR_SUCCESS = 1000 * 60 * 60 * 24; // 1day
const TTL_FOR_BLOCKED = 1000 * 60 * 60; // 1hour

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);
const CACHED_ROOT_PATH = path.join(dirname, "../.cached/js-link-checker");

const store = new FileStore(CACHED_ROOT_PATH);

runAsWorker(checkUrls);

/**
 * Check if the given URLs are alive or not.
 */
async function checkUrls(params: Params): Promise<UrlStatus[]> {
  const options = params.checkUrlsOptions;
  applyEnvironment(options);
  const results = await checkLinks(params.urls, {
    timeout: options.timeout,
    // Send at most two requests at a time to one host, so that documents with many links to a host are not rate-limited.
    maxConcurrencyPerHost: 2,
    maxRedirects: options.maxRedirects,
    retries: options.maxRetries,
    retryDelay: 1000,
    retryBackoff: 2,
    headers: {
      accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
    },
    checkFragments: options.checkAnchor,
    // Read every HTML page, so that the targets of meta refreshes are checked too.
    followMetaRefresh: true,
    cache: { ttl: TTL_FOR_SUCCESS, blockedTtl: TTL_FOR_BLOCKED, store },
  });
  return results.map((result) => ({
    url: result.url,
    status: toStatus(result, options),
  }));
}

/**
 * Convert a js-link-checker result to a status that can be passed to the rule.
 */
function toStatus(
  result: LinkCheckResult,
  options: Options,
): UrlStatus["status"] {
  if (result.state === "success") {
    return { type: "success" };
  }
  if (result.state === "blocked") {
    return {
      type: "blocked",
      status: result.status,
      challenge: result.challenge,
    };
  }
  return { type: "error", error: toError(result, options) };
}

/**
 * Convert a js-link-checker failure or error to an error that the rule reports.
 */
function toError(
  result: LinkCheckResult,
  options: Options,
): ErrorResult["error"] {
  if (result.state === "error") {
    if (result.error instanceof RedirectLimitError) {
      return {
        type: "max-redirect",
        redirects: result.redirects.length,
        maxRedirects: options.maxRedirects,
      };
    }
    if (result.error instanceof RedirectLoopError) {
      return { type: "redirect-loop" };
    }
    return { type: "fetch", message: result.reason };
  }
  if (result.missingFragment !== undefined) {
    return {
      type: "missing-anchor",
      url: result.resultUrl,
      fragment: result.missingFragment,
    };
  }
  if (result.invalidMetaRefresh !== undefined) {
    return {
      type: "shared-declarative-refresh",
      url: result.invalidMetaRefresh,
    };
  }
  return { type: "response", status: result.status ?? 0 };
}

/**
 * Apply environment variables of the rule to the worker.
 */
function applyEnvironment(options: Options) {
  /* eslint-disable no-process-env -- Apply environment variables. */
  if (options.NODE_TLS_REJECT_UNAUTHORIZED === undefined) {
    delete process.env.NODE_TLS_REJECT_UNAUTHORIZED;
  } else {
    process.env.NODE_TLS_REJECT_UNAUTHORIZED =
      options.NODE_TLS_REJECT_UNAUTHORIZED;
  }
  // js-link-checker uses the standard proxy environment variables. Also use the npm proxy configuration, as before.
  if (!process.env.https_proxy && !process.env.HTTPS_PROXY) {
    const proxy =
      process.env.npm_config_https_proxy ??
      process.env.http_proxy ??
      process.env.HTTP_PROXY ??
      process.env.npm_config_http_proxy;
    if (proxy) process.env.HTTPS_PROXY = proxy;
  }
  if (!process.env.http_proxy && !process.env.HTTP_PROXY) {
    const proxy =
      process.env.npm_config_http_proxy ??
      process.env.https_proxy ??
      process.env.HTTPS_PROXY ??
      process.env.npm_config_https_proxy;
    if (proxy) process.env.HTTP_PROXY = proxy;
  }
  /* eslint-enable no-process-env -- Apply environment variables. */
}

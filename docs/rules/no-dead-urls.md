---
pageClass: "rule-details"
sidebarDepth: 0
title: "markdown-links/no-dead-urls"
description: "disallow dead external link urls"
since: "v0.1.0"
---

# markdown-links/no-dead-urls

> disallow dead external link urls

## 📖 Rule Details

This rule checks external HTTP/HTTPS links in Markdown files and reports any that are dead or return error responses.

This rule is heavily inspired by [remark-lint-no-dead-urls], and many of its options are based on that library. Links are checked with [js-link-checker].

- Links that respond with `401`, `403`, `429` or `999`, or that serve a bot challenge such as Cloudflare's, are treated as blocked rather than dead, and are not reported, because those servers refuse automated checks.
- A host that responds with `429 Too Many Requests` is paused for its `Retry-After` delay before the link is checked again.
- Anchor fragments are checked against `id` attributes and `<a name>` anchors, also with the `user-content-` prefix that GitHub adds. `#top` and empty fragments are always valid. Fragments are checked on the final page after redirects and `<meta http-equiv="refresh">` redirects.
- Redirect loops, including `<meta http-equiv="refresh">` loops, are reported.
- Successful and blocked results are cached on disk, for a day and an hour respectively. Each page is requested once, however many of its fragments are linked.

<!-- eslint-skip -->

```md
<!-- eslint markdown-links/no-dead-urls: 'error' -->

<!-- ✓ GOOD -->

[Working link](https://www.google.com)

[GitHub][github]

[github]: https://github.com

<!-- ✗ BAD -->

[Dead link](https://this-domain-does-not-exist-12345.com)

[404 link](https://httpstat.us/404)

[broken]: https://non-existent-domain.example
```

## 🔧 Options

```json
{
  "markdown-links/no-dead-urls": [
    "error",
    {
      "ignoreLocalhost": true,
      "ignoreUrls": [],
      "checkAnchor": true,
      "allowedAnchors": { "/./": "/^:~:/" },
      "maxRedirects": 5,
      "maxRetries": 1,
      "timeout": 3000,
      "reportBlocked": false
    }
  ]
}
```

- `ignoreLocalhost` (type: `boolean`, default: `true`): Ignore links to localhost/127.0.0.1/0.0.0.0/::1.
- `ignoreUrls` (type: `string[]`, default: `[]`): List of URL patterns (string or RegExp) to ignore. When specifying a regular expression, use a string that looks like a regular expression literal, e.g., `"/\\/foo/u"`. Note that since it is a string, you need to double-escape backslashes. To avoid this, it is recommended to use `` String.raw`/\foo/u` ``.
- `checkAnchor` (type: `boolean`, default: `true`): Also check anchor fragments (the part after `#`) in URLs.
- `allowedAnchors` (type: `Record<string, string>`, default: `{ "/./u": "/^:~:/u" }`): A mapping of URL patterns to anchor fragment patterns (both as strings or regular expressions). Any anchor fragment matching the pattern for the given URL will always be considered valid, even if not present on the target page. You can also use regular expression strings for both URL and fragment.
- `maxRedirects` (type: `integer`, default: `5`): Maximum number of redirects to follow when checking a link.
- `maxRetries` (type: `integer`, default: `1`): Maximum number of retry attempts for each link check after a timeout, a connection error, or a `408`, `425`, `500`, `502`, `503` or `504` response. Retries wait 1 second, then twice as long each time.
- `timeout` (type: `integer`, default: `3000`): Timeout in milliseconds for each request, including reading the response body.
- `reportBlocked` (type: `boolean`, default: `false`): Report links that could not be verified because the site blocked an automated request: a final `401`, `403`, `429` or `999` response, or a bot challenge such as Cloudflare's. By default these links are not reported, because such sites often block link checkers although the page exists.
- Links are checked at most 10 at a time, with at most 2 requests at a time to one host.
- The `https_proxy`, `HTTPS_PROXY`, `http_proxy`, `HTTP_PROXY` and `NO_PROXY` environment variables, and npm's proxy configuration, are used to connect through a proxy.

## 📚 Further Reading

- [remark-lint-no-dead-urls] - A similar rule for Remark, which inspired this rule's implementation.

- [js-link-checker] - The link checker that this rule uses.

[js-link-checker]: https://github.com/dblock/js-link-checker
[remark-lint-no-dead-urls]: https://github.com/remarkjs/remark-lint-no-dead-urls

## 👫 Related Rules

- [markdown-links/no-missing-path](./no-missing-path.md)

## 🚀 Version

This rule was introduced in eslint-plugin-markdown-links v0.1.0

## 🔍 Implementation

- [Rule source](https://github.com/ota-meshi/eslint-plugin-markdown-links/blob/main/src/rules/no-dead-urls.ts)
- [Test source](https://github.com/ota-meshi/eslint-plugin-markdown-links/blob/main/tests/src/rules/no-dead-urls.ts)
- [Test fixture sources](https://github.com/ota-meshi/eslint-plugin-markdown-links/tree/main/tests/fixtures/rules/no-dead-urls)

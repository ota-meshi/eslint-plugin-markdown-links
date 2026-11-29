---
"eslint-plugin-markdown-links": minor
---

feat(no-dead-urls): check links with js-link-checker, which pauses rate-limited hosts, does not report links blocked by bot protection, accepts `<a name>` anchors, `#top` and GitHub `user-content-` ids, checks fragments after redirects, reports redirect loops, and stops retrying after `maxRetries`; requires Node.js `^22.19.0 || >=24.0.0`

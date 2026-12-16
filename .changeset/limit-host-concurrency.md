---
"eslint-plugin-markdown-links": minor
---

feat(no-dead-urls): add `maxConcurrencyPerHost` (default `2`), the maximum number of requests sent to one host at a time, so that sites such as github.com do not respond with 503 to files with many links to them

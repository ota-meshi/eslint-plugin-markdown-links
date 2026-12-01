---
"eslint-plugin-markdown-links": patch
---

fix(no-dead-urls): retry 429 (Too Many Requests) responses within `maxRetries`, after the delay in their `Retry-After` header

# eslint-plugin-markdown-links

## 0.11.0

### Minor Changes

- [#165](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/165) [`986d39f`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/986d39f53e0d3de3e7c662df3b672a4080b954ad) Thanks [@dblock](https://github.com/dblock)! - feat!: require Node.js `^22.19.0 || >=24.0.0`, dropping Node.js 20 (end-of-life) and Node.js 22 before 22.19, as required by `undici` v8

### Patch Changes

- [#164](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/164) [`618802c`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/618802c1fd69d4eaf50605d3ab9734fd3d695a27) Thanks [@dblock](https://github.com/dblock)! - fix(no-dead-urls): stop retrying server errors after `maxRetries` attempts instead of retrying indefinitely when `maxRetries` is greater than 1

- [#165](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/165) [`986d39f`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/986d39f53e0d3de3e7c662df3b672a4080b954ad) Thanks [@dblock](https://github.com/dblock)! - fix(deps): update `entities` to v9, `@mdit-vue/shared` to v4, `fast-content-type-parse` to v4, and `undici` to v8

## 0.10.0

### Minor Changes

- [#162](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/162) [`405c8df`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/405c8df2c5e8ddd8ae858f88c4d5e9683f192042) Thanks [@dblock](https://github.com/dblock)! - Add support for [`@eslint/markdown`](https://github.com/eslint/markdown) v9 and raise the Node.js 22 floor to `^22.13.0` to match it.

## 0.9.1

### Patch Changes

- [#122](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/122) [`46cbc5f`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/46cbc5f3307a4e1734cac9728d1e658c94951b65) Thanks [@ota-meshi](https://github.com/ota-meshi)! - Fix [`markdown-links/no-missing-path`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-path.html) to resolve URL-encoded local file paths and anchor fragments.

- [#122](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/122) [`46cbc5f`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/46cbc5f3307a4e1734cac9728d1e658c94951b65) Thanks [@ota-meshi](https://github.com/ota-meshi)! - Fix [`markdown-links/no-missing-fragments`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-fragments.html) to resolve URL-encoded anchor fragments.

## 0.9.0

### Minor Changes

- [#108](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/108) [`ea26b19`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/ea26b190f28c3702b95ee02fc11a27418931a41c) Thanks [@Amndeep7](https://github.com/Amndeep7)! - feat(ruleset): add 'all' config

## 0.8.1

### Patch Changes

- [#103](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/103) [`e76063d`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/e76063d173bfa532d3190acb146ad869a6a5fb9c) Thanks [@renovate](https://github.com/apps/renovate)! - fix(deps): update dependency entities to v8

## 0.8.0

### Minor Changes

- [#93](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/93) [`abb135c`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/abb135c0722ba28d7f3dc238755882bdd0a19a75) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: add meta.languages to rules

- [#92](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/92) [`c3f051b`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/c3f051bd76e9b370490be8aae0225ade26f8547d) Thanks [@copilot-swe-agent](https://github.com/apps/copilot-swe-agent)! - Support [`@eslint/markdown`](https://github.com/eslint/markdown) v8 in peer dependency range

## 0.7.1

### Patch Changes

- [#67](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/67) [`b64a735`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/b64a735e1005a7b9eee674aa3437178e1decf73c) Thanks [@ota-meshi](https://github.com/ota-meshi)! - Support npm fallback detection for `npmjs.com` links without `www` and without the `/package` path, including scoped packages.

## 0.7.0

### Minor Changes

- [#62](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/62) [`c3c3bd2`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/c3c3bd202a2fb7e8a43740a7509ac77d39b59da8) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: add fallback support for npm package related URLs

## 0.6.2

### Patch Changes

- [#49](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/49) [`dacf247`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/dacf247834d0b96d948006e547820f47d060241c) Thanks [@ota-meshi](https://github.com/ota-meshi)! - fix([markdown-links/no-missing-fragments](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-fragments.html)): correctly handle attribute values with entities

## 0.6.1

### Patch Changes

- [#41](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/41) [`da9a7c9`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/da9a7c9493ac18b304d876475194411473d3ef36) Thanks [@andreww2012](https://github.com/andreww2012)! - fix: disallow extra properties in rule options

## 0.6.0

### Minor Changes

- [#32](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/32) [`e1d4a63`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/e1d4a631ff1cb7b6825c9f0f548ef97a9d53efb0) Thanks [@renovate](https://github.com/apps/renovate)! - fix(deps): update dependency sdbm to v3

## 0.5.1

### Patch Changes

- [#37](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/37) [`baac1b2`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/baac1b2fc5551f5d52dc1d623f479568f5601e53) Thanks [@ota-meshi](https://github.com/ota-meshi)! - use trusted publisher

## 0.5.0

### Minor Changes

- [#24](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/24) [`0721145`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/0721145d8cd37556b23a81753028fbf25e583017) Thanks [@copilot-swe-agent](https://github.com/apps/copilot-swe-agent)! - feat: add [`markdown-links/no-self-destination`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-self-destination.html) rule

## 0.4.0

### Minor Changes

- [#15](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/15) [`8f736d0`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/8f736d0589e91cbe60b84ed35662c8e30588d484) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: add [`markdown-links/no-missing-fragments`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-fragments.html) rule

## 0.3.1

### Patch Changes

- [#13](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/13) [`74d005f`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/74d005fa53cb2e307db321107879d5d30463e2f7) Thanks [@ota-meshi](https://github.com/ota-meshi)! - fix: pass environment variables to workers.

## 0.3.0

### Minor Changes

- [#10](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/10) [`85a55db`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/85a55dbc8d21d4e6c5a8147733743322f8bf11b2) Thanks [@ota-meshi](https://github.com/ota-meshi)! - refactor: use URL.parse

- [#12](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/12) [`3ef09da`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/3ef09daa99958e347f616c98be56a58d43f94004) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: use `fetch` function instead of `dead-or-alive`

## 0.2.1

### Patch Changes

- [#8](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/8) [`fb3d3f7`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/fb3d3f770d4d4995ae4fb2820bfc9e47f9563fb4) Thanks [@ota-meshi](https://github.com/ota-meshi)! - fix([markdown-links/no-missing-path](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-path.html)): false positives for dupe anchors when use mdit-vue slugify

## 0.2.0

### Minor Changes

- [#5](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/5) [`02bc170`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/02bc1704ed8f32d4ca2c766218e5a368b3219ed5) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: add [`markdown-links/no-missing-path`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-missing-path.html) rule

## 0.1.0

### Minor Changes

- [#1](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/1) [`63869c1`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/63869c1d8b6a2644b90578f228a7393518922768) Thanks [@ota-meshi](https://github.com/ota-meshi)! - implement `eslint-plugin-markdown-links`

- [#1](https://github.com/ota-meshi/eslint-plugin-markdown-links/pull/1) [`63869c1`](https://github.com/ota-meshi/eslint-plugin-markdown-links/commit/63869c1d8b6a2644b90578f228a7393518922768) Thanks [@ota-meshi](https://github.com/ota-meshi)! - feat: add [`markdown-links/no-dead-urls`](https://ota-meshi.github.io/eslint-plugin-markdown-links/rules/no-dead-urls.html) rule

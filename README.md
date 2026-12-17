# Котормо Check

**Catch broken JSON translations before release.** Run the same checks in a local browser and in CI. No network requests, account, dependencies or API keys. The editor is in Russian. The bundled examples cover English, Kyrgyz and Russian.

[Руководство на русском](README.ru.md) · [Contributing](CONTRIBUTING.md) · [MIT](LICENSE)

## Try it in 30 seconds

Open **index.html** in a modern browser. The two panes contain a deliberately broken Kyrgyz checkout translation. Select a finding to jump to its key. Change `{{user}}` to `{{name}}`, restore the sign-out entry, fill in the payment label and translate “Help”. Or load **examples/ky.json** as the translation to see a clean result. Download either the edited translation or the diagnostic report. Edits live only in the current page.

For a single portable file, run `node build.js` and open **Kotormo-Check.html**. Share that file with a translator who has no development tools.

## Why compare plural rules?

A literal key diff between the example English and Russian catalogs would flag two valid Russian strings as extra. It would also miss those forms if nobody added them. Kotormo uses the target locale’s cardinal categories via Intl.PluralRules. This makes a small but reproducible regression test:

```sh
# Node.js 20+ with full ICU. No npm install needed.
node cli.js examples/en.json examples/ky.json --locale ky --strict
node cli.js examples/en.json examples/ru.json --locale ru --strict
node --test

# Intentionally apply the Russian rules to the Kyrgyz file.
node cli.js examples/en.json examples/ky.json --locale ru --json
```

The first two runs have 10/10 and 12/12 entries filled. The last exits with 1 and identifies missing `/cart/items_few` and `/cart/items_many`. It tests structural requirements, not the language of the words.

## CLI and library

```sh
node cli.js source.json translation.json --locale ky --json
```

| Option | Behavior |
| --- | --- |
| --locale | Target BCP 47 tag. Defaults to ky. Use a supported locale. |
| --strict | Fail on warnings too. |
| --literal-keys | Disable i18next cardinal suffix expansion. |
| --json | Write a machine-readable report to stdout. Input errors go to stderr. |

Exit codes are 0 for success, 1 for findings above the selected threshold, 2 for invalid input or usage. Use the CLI command in your test job. See [.github/workflows/test.yml](.github/workflows/test.yml).

```js
const {compare} = require('./check.js');
const report = compare({greeting:'Hi, {{name}}'}, {greeting:'Салам, {{user}}'}, 'ky');
console.log(report.issues[0]);
// { code: 'variables', key: '/greeting', severity: 'error', want: ['{{name}}'], got: ['{{user}}'] }
```

Paths use JSON Pointer escaping. The report includes locale, categories, total, filled, errors, warnings and issues. Coverage measures nonblank expected entries. A file with 100% coverage can still contain errors.

## Checks and boundaries

- **Errors** include missing keys, blank values, changed placeholder counts or names and U+FFFD replacement characters. Tokens include `{{ name }}`, `{name}`, `${name}`, plain printf %s/%d/%i/%f and indexed forms like %1$s. Names use ASCII letters, digits, underscores, dots and hyphens. Unnumbered printf order matters.
- **Warnings** include extra keys and likely untranslated values. Kyrgyz targets also flag adjacent Cyrillic letters and common Latin lookalikes. Brand names and bilingual text may cause false positives.
- A plural family requires a source `_other` plus a sibling with another cardinal suffix. Additional target forms inherit the source `_other` tokens. An explicit zero is allowed. Disable expansion for coincidental suffixes or other formats.
- Use UTF-8 JSON objects with string leaves. Arrays, empty objects, non-string leaves and nesting beyond 64 objects are rejected. JSON.parse keeps the last occurrence of duplicate keys. The editor displays the first 500 matching issues and exports all of them.
- This tool does not validate ICU MessageFormat, arbitrary printf patterns, grammar, meaning or translation quality. Review sensitive text locally. Exported reports can include keys and token names.

## Project status

Early release 0.1.0. The examples are synthetic. Help improve the rules by sharing minimal, anonymized cases from real localizations. Next priorities are duplicate-key detection, a Kyrgyz UI and more locale-specific fixtures.

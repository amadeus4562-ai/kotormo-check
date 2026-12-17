# Contributing

Start with a minimal example that fails. Reports in English, Kyrgyz and Russian are welcome.

1. Include two small, synthetic JSON objects, the locale, expected findings and actual output. Remove credentials, customer data and private text.
2. For a language-specific rule, explain the usage with a native example and a counterexample. Prefer a warning where human judgment is needed.
3. Add a regression case in test/ and run `node --test` from the repository root.
4. For editor changes, open index.html, try both example files, check keyboard navigation and test narrow screens. Verify that the exported JSON opens again.
5. Keep check.js usable in Node and the browser without network calls or dependencies. Include behavior changes in both guides.

Small first contributions include a localized test fixture, a clearer diagnostic or a reproducible false positive. Please avoid submitting machine-generated translations without review.

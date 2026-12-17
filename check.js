'use strict';

// Shared by the CLI and the static page. JSON Pointer keeps dotted keys unambiguous.
const Kotormo = (() => {
  const suffix = /_(zero|one|two|few|many|other)$/;
  const pointer = path => path.map(s => '/' + s.replaceAll('~','~0').replaceAll('/','~1')).join('');

  function flatten(data) {
    const leaves = new Map();
    function walk(obj, path) {
      if (typeof obj === 'string' && path.length) {
        leaves.set(pointer(path), obj);
        return;
      }
      if (!obj || typeof obj !== 'object' || Array.isArray(obj) || !Object.keys(obj).length)
        throw new Error('Expected a nonempty object or a string value at ' + (pointer(path) || 'root'));
      if (path.length >= 64) throw new Error('Too many nesting levels');
      for (const [key, value] of Object.entries(obj)) walk(value, [...path, key]);
    }
    walk(data, []);
    return leaves;
  }

  function variables(text) {
    // Named tokens only. Keep repeated occurrences and distinguish syntaxes.
    const pattern = /\{\{\s*[\w.-]+\s*\}\}|\$\{[\w.-]+\}|(?<!\{)\{[\w.-]+\}(?!\})|%\d+\$[sdif]|(?<!%)%[sdif]\b/gu;
    const tokens = (text.match(pattern) || []).map(s => s.replace(/\s/g, ''));
    // Named and indexed arguments can move. Plain printf arguments cannot.
    const named = tokens.filter(s => !/^%[sdif]$/.test(s)).sort();
    return named.concat(tokens.filter(s => /^%[sdif]$/.test(s)));
  }

  function compare(source, target, locale = 'ky', plurals = true) {
    if (!Intl.PluralRules.supportedLocalesOf([locale]).length)
      throw new Error('Unsupported locale: ' + locale);
    const categories = new Intl.PluralRules(locale).resolvedOptions().pluralCategories;
    const src = flatten(source), dst = flatten(target);
    const origins = new Map();
    const expected = new Map(), families = new Set();
    if (plurals) {
      for (const key of src.keys()) {
        const base = key.replace(suffix, '');
        if (key !== base && !key.endsWith('_other') && src.has(base + '_other'))
          families.add(base);
      }
    }
    for (const [key, value] of src) {
      const base = key.replace(suffix, '');
      if (base !== key && families.has(base)) {
        if (key.endsWith('_other')) {
          for (const category of categories) {
            const name = base + '_' + category;
            expected.set(name, src.get(name) ?? value);
            if (!src.has(name)) origins.set(name, key);
          }
          // i18next accepts an explicit zero even when CLDR doesn't require it.
          const zero = base + '_zero';
          if (dst.has(zero)) expected.set(zero, src.get(zero) ?? value);
        }
      } else expected.set(key, value);
    }
    const issues = [];
    let filled = 0;
    function report(code, key, severity = 'error', details = {}) {
      issues.push({code, key, severity, ...details});
    }
    for (const [key, value] of expected) {
      const translation = dst.get(key);
      if (translation === undefined) {
        report('missing', key, 'error', origins.has(key) ? {sourceKey:origins.get(key)} : {});
        continue;
      }
      if (!translation.trim()) {
        report('empty', key);
        continue;
      }
      filled++;
      const want = variables(value), got = variables(translation);
      if (JSON.stringify(want) !== JSON.stringify(got))
        report('variables', key, 'error', {want, got});
      if (value.trim() === translation.trim() && /\p{L}/u.test(value.replace(/\{[^}]*\}|%\w+/g,'')))
        report('unchanged', key, 'warning');
      if (translation.includes('\uFFFD')) report('encoding', key);
      if (/^ky(?:-|$)/i.test(locale) && /[а-яөүң][aceopxykmtbh]|[aceopxykmtbh][а-яөүң]/i.test(translation))
        report('mixed', key, 'warning');
    }
    for (const key of dst.keys()) if (!expected.has(key)) report('extra', key, 'warning');
    const errors = issues.filter(i => i.severity === 'error').length;
    return {locale, categories, total: expected.size, filled, errors, warnings: issues.length-errors, issues};
  }
  return {compare, variables};
})();
if (typeof module !== 'undefined') module.exports = Kotormo;

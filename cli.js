#!/usr/bin/env node
'use strict';
const {readFileSync} = require('node:fs');
const {parseArgs} = require('node:util');
const {compare} = require('./check.js');

function main() {
  const {values, positionals} = parseArgs({
    allowPositionals: true,
    options: {
      locale: {type:'string', default:'ky'},
      json: {type:'boolean'}, strict: {type:'boolean'},
      'literal-keys': {type:'boolean'}, help: {type:'boolean'}
    }
  });
  const usage = 'Usage: node cli.js SOURCE.json TRANSLATION.json [--locale ky] [--json] [--strict] [--literal-keys]';
  if (values.help) { console.log(usage); return 0; }
  if (positionals.length !== 2) throw new Error(usage);
  const [base, target] = positionals.map(path => JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,'')));
  const r = compare(base, target, values.locale, !values['literal-keys']);
  if (values.json) console.log(JSON.stringify(r,null,2));
  else {
    for (const i of r.issues) {
      const diff = i.want ? ' expected ' + JSON.stringify(i.want) + ', found ' + JSON.stringify(i.got) : '';
      console.log(i.severity, i.code, JSON.stringify(i.key), diff);
    }
    console.log(r.locale, r.filled + '/' + r.total, 'filled |', r.errors, 'errors |', r.warnings, 'warnings');
  }
  return r.errors || (values.strict && r.warnings) ? 1 : 0;
}
try { process.exitCode = main(); }
catch (err) { console.error('kotormo:', err.message); process.exitCode = 2; }

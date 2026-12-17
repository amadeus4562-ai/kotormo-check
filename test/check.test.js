'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const {spawnSync} = require('node:child_process');
const {compare, variables} = require('../check');
const en = require('../examples/en.json');
const ky = require('../examples/ky.json');
const ru = require('../examples/ru.json');
const codes = r => r.issues.map(i=>i.code);
const run = (...args) => spawnSync(process.execPath, ['cli.js',...args], {encoding:'utf8',cwd:require('node:path').join(__dirname,'..')});

test('Kyrgyz translation covers ten leaves', () => {
  const r = compare(en,ky);
  assert.equal(r.filled,10);
  assert.deepEqual(r.issues,[]);
});
test('Russian needs few and many', () => {
  assert.deepEqual(compare(en,ru,'ru').issues,[]);
  assert.deepEqual(compare(en,ky,'ru').issues.map(i=>i.key).sort(),['/cart/items_few','/cart/items_many']);
});
test('Russian to Kyrgyz drops unnecessary forms', () => {
  assert.equal(compare(ru,ky).total,10);
});
test('one category locale', () => {
  const r=compare({n_one:'unit',n_other:'units'},{n_other:'個'},'ja');
  assert.equal(r.total,1);
  assert.equal(r.errors,0);
});
test('optional explicit zero', () => {
  assert.equal(compare({n_one:'A',n_other:'B'},{n_zero:'Жок',n_one:'Бир',n_other:'Көп'}).warnings,0);
});
test('literal mode does not infer families', () => {
  assert.equal(compare(en,ru,'ru',false).warnings,2);
});
test('plain _other suffix remains a key', () => {
  assert.equal(compare({an_other:'A'},{an_other:'Б'},'ru').total,1);
});
test('keys containing slashes, dots, tildes and prototype names', () => {
  const base=JSON.parse('{"__proto__":"text","a.b":"flat","a":{"b":"leaf"},"~/":"c"}');
  const r=compare(base,{'a.b':'перевод'});
  assert.deepEqual(r.issues.map(i=>i.key),['/__proto__','/a/b','/~0~1']);
});
test('mixed script lookalike is flagged for ky', () => {
  const target={a:'Төлөө',b:'Төлөo'};
  assert.deepEqual(codes(compare({a:'Pay',b:'Pay'},target)),['mixed']);
});
test('whitespace, stale strings, extra entries and replacement characters', () => {
  const r=compare({a:'A',b:'B',c:'C'},{a:'  ',b:'B',c:'�',d:'4'});
  assert.deepEqual(codes(r),['empty','unchanged','encoding','extra']);
  assert.equal(r.filled,2);
});
test('whitespace in moustache and repeated tokens', () => {
  assert.deepEqual(variables('{{ a }} {{a}} %1$s %d {k} ${foo}').sort(),['{{a}}','{{a}}','%1$s','%d','{k}','${foo}'].sort());
});
test('reordering named placeholders is fine, removing one is not', () => {
  const base={key:'{a} {b} {b}'};
  assert.equal(compare(base,{key:'{b} {a} {b}'}).errors,0);
  assert.deepEqual(codes(compare(base,{key:'{b} {a}'})),['variables']);
});
test('plural fallback preserves token requirements', () => {
  const bad=structuredClone(ru);
  bad.cart.items_many='товаров';
  assert.deepEqual(compare(en,bad,'ru').issues[0].want,['{{count}}']);
});
test('bad catalogues are rejected', () => {
  for (const bad of [[], {n:0}, {}, null, 'value', {n:{}}])
    assert.throws(()=>compare(en,bad));
});
test('unknown locale does not silently fall back', () => assert.throws(()=>compare(en,ru,'zz')));
test('CLI JSON result', () => {
  const p=run('examples/en.json','examples/ru.json','--locale','ru','--json');
  assert.equal(p.status,0);
  assert.equal(JSON.parse(p.stdout).total,12);
});
test('CLI exit statuses', () => {
  assert.equal(run('examples/en.json','examples/en.json').status,0);
  assert.equal(run('examples/en.json','examples/en.json','--strict').status,1);
  assert.equal(run('examples/en.json','examples/ky.json','--locale','ru').status,1);
  assert.equal(run('examples/en.json','invalid.json').status,2);
  assert.equal(run('--wrong').status,2);
});
test('plain printf arguments preserve order', () => {
  assert.equal(compare({t:'%s costs %d'},{t:'%d для %s'}).errors,1);
  assert.equal(compare({t:'%1$s costs %2$d'},{t:'%2$d для %1$s'}).errors,0);
});
test('new plural keys reference their actual source', () => {
  assert.equal(compare(en,ky,'ru').issues[0].sourceKey,'/cart/items_other');
});

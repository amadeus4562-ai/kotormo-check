'use strict';
// Exercise app event handlers without a network, browser binary or DOM package.
const test = require('node:test');
const assert = require('node:assert/strict');
const {readFileSync} = require('node:fs');
const {join} = require('node:path');
const vm = require('node:vm');
function mount() {
  const load = file => readFileSync(join(__dirname,'..',file),'utf8');
  const elements = new Map();
  const item = () => ({
    style:{setProperty(){}}, children:[], value:'',
    append(...items) { this.children.push(...items); },
    replaceChildren(...items) { this.children=items; },
    getAttribute() {return 'JSON';},
    focus(){},setSelectionRange(a,b){this.selected=this.value.slice(a,b);}
  });
  for (const m of load('index.html').matchAll(/ id="([^"]+)"/g)) elements.set(m[1],item());
  const get = id => elements.get(id);
  vm.runInNewContext(load('check.js')+'\n'+load('app.js'),{
    document:{getElementById:get,createElement:item},
    getComputedStyle:()=>({lineHeight:'24px'})
  });
  return get;
}
test('demo, filtering and key selection', () => {
  const get=mount();
  assert.equal(get('errors').textContent,3);
  assert.equal(get('warnings').textContent,1);
  assert.equal(get('percent').textContent,'80%');
  get('issues').children[1].onclick();
  assert.equal(get('dst').selected,'"pay"');
  get('filter').value='warning';
  get('filter').onchange();
  assert.equal(get('issues').children.length,1);
});
test('invalid JSON disables downloads and a valid file restores them', async () => {
  const get=mount();
  get('dst').value='{';
  get('dst').oninput();
  assert.equal(get('save').disabled,true);
  get('dstFile').files=[{name:'ru.json',text:async()=>JSON.stringify(require('../examples/ru.json'))}];
  await get('dstFile').onchange();
  assert.equal(get('locale').value,'ru');
  assert.equal(get('errors').textContent,0);
  assert.equal(get('download').disabled,false);
});

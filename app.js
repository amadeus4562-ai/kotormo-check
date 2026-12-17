'use strict';
const el = id => document.getElementById(id);
const put = (id, text) => { el(id).textContent = text; };
const messages = {
  missing: 'Добавьте ключ из оригинала.',
  empty: 'Заполните пустой перевод.',
  unchanged: 'Текст совпадает с оригиналом. Проверьте, нужно ли его переводить.',
  encoding: 'Найден символ замены �. Проверьте кодировку.',
  extra: 'Ключ отсутствует в оригинале или не требуется для этого языка.',
  mixed: 'В одном слове встречаются кириллица и латиница. Проверьте похожие буквы.'
};
const sample = {
  welcome: 'Welcome, {{name}}!',
  cart: {items_one: '{{count}} item', items_other: '{{count}} items', total: 'Total: {amount} KGS', pay:'Pay'},
  account: {settings:'Settings', signOut:'Sign out', language:'Language'},
  help:'Help', search:'Search'
};
const translation = {
  welcome: 'Кош келиңиз, {{user}}!',
  cart: {items_one:'{{count}} товар', items_other:'{{count}} товар', total:'Жалпы сумма: {amount} сом', pay:''},
  account: {settings:'Жөндөөлөр', language:'Тил'},
  help:'Help', search:'Издөө'
};
let report;
function read(id) {
  try { return JSON.parse(el(id).value.replace(/^\uFEFF/, '')); }
  catch (err) {throw new Error(el(id).getAttribute('aria-label') + ' — ' + err.message);}
}
function jump(id, path) {
  const area = el(id);
  area.focus();
  // Locate the actual key, including duplicate leaf names in different objects.
  const stack = [];
  const tokens = /"(?:[^"\\]|\\.)*"\s*:?|[{}]/g;
  let key;
  for (const m of area.value.matchAll(tokens)) {
    if (m[0] === '{') stack.push(key);
    else if (m[0] === '}') stack.pop();
    else if (m[0].endsWith(':')) {
      key = JSON.parse(m[0].slice(0,-1)).replaceAll('~','~0').replaceAll('/','~1');
      if ([...stack,key].join('/') === path) {
        area.setSelectionRange(m.index, m.index+m[0].length-1);
        const line = area.value.slice(0,m.index).split('\n').length;
        area.scrollTop = (line-3)*parseFloat(getComputedStyle(area).lineHeight);
        return;
      }
    }
  }
  area.setSelectionRange(0,0);
}
function render() {
  const box = el('issues');
  box.replaceChildren();
  const list = report.issues.filter(i => !el('filter').value || i.severity === el('filter').value);
  const tokens = a => a.join(', ') || '∅';
  for (const i of list.slice(0,500)) {
    const row = document.createElement('button');
    const flag = document.createElement('span'), key = document.createElement('code'), text = document.createElement('span');
    flag.className = 'flag ' + i.severity;
    flag.textContent = i.severity === 'error' ? 'Ошибка' : 'Проверить';
    key.textContent = i.key;
    text.textContent = i.code === 'variables' ? 'Переменные → ожидается ' + tokens(i.want) + ', найдено ' + tokens(i.got) : messages[i.code];
    row.append(flag, key, text);
    row.onclick = () => jump(i.code === 'missing' ? 'src' : 'dst', i.sourceKey ?? i.key);
    box.append(row);
  }
  if (!list.length || list.length > 500) {
    const note = document.createElement('p');
    note.textContent = list.length ? 'Здесь показаны первые 500 замечаний. Скачайте полный отчёт.' : 'Замечаний по выбранному фильтру нет.';
    box.append(note);
  }
}
function update() {
  try {
    report = Kotormo.compare(read('src'), read('dst'), el('locale').value.trim(), el('plural').checked);
    const {total,filled,errors,warnings,categories} = report;
    const rate = Math.floor(100*filled/total) + '%';
    put('percent', rate);
    el('ring').style.setProperty('--p', rate);
    put('result', errors ? 'Есть ошибки' : warnings ? 'Проверьте предупреждения' : 'Проверка пройдена');
    put('detail', 'Заполнено ' + filled + ' из ' + total + ' строк');
    put('errors', errors); put('warnings', warnings);
    put('forms', el('plural').checked ? categories.join(' · ') : 'Буквальное сравнение ключей');
    render();
  } catch (e) {
    report = null;
    put('result','Проверьте JSON и код языка');
    put('detail','Невозможно сравнить файлы');
    for (const id of ['percent','errors','warnings','forms']) put(id,'—');
    el('ring').style.setProperty('--p','0%');
    const msg = document.createElement('p');
    msg.textContent = e.message;
    el('issues').replaceChildren(msg);
  }
  for (const id of ['save','download','filter']) el(id).disabled = !report;
}
function save(name, data) {
  const a = document.createElement('a');
  a.download = name;
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data,null,2)+'\n'],{type:'application/json'}));
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
function demo() {
  el('src').value = JSON.stringify(sample,null,2);
  el('dst').value = JSON.stringify(translation,null,2);
  el('locale').value = 'ky';
  el('plural').checked = true;
  el('filter').value = '';
  update();
}
for (const [id,button] of [['src','openSrc'],['dst','openDst']]) {
  const picker = el(id+'File');
  el(button).onclick = () => picker.click();
  picker.onchange = async () => {
    const file = picker.files[0];
    if (!file) return;
    try {
      el(id).value = await file.text();
      const lang = file.name.match(/^([a-z]{2}(?:-[A-Za-z]{2})?)\.json$/);
      if (id === 'dst' && lang) el('locale').value = lang[1];
      update();
    } catch { alert('Не удалось прочитать файл.'); }
    picker.value = '';
  };
}
for (const id of ['src','dst','locale','plural']) el(id).oninput = update;
el('filter').onchange = render;
el('save').onclick = () => save('kotormo-report.json',report);
el('download').onclick = () => save(report.locale+'.json',read('dst'));
el('demo').onclick = () => { if (confirm('Заменить содержимое обоих редакторов примером?')) demo(); };
demo();

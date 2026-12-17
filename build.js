'use strict';
// Emit a single offline HTML document. No package install or server required.
const {readFileSync,writeFileSync} = require('node:fs');
const {join} = require('node:path');
const load = file => readFileSync(join(__dirname,file),'utf8');
const html = load('index.html').replace(/<script src="(check|app)\.js"><\/script>/g,
  (_, file) => '<script>\n' + load(file+'.js').replace(/<\/script/gi,'<\\/script') + '\n</script>');
writeFileSync(process.argv[2] || 'Kotormo-Check.html',html);

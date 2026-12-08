// node tools/bump-version.js — index.html의 CSS·JS 주소에 붙은 ?v= 값을 현재 시각으로 바꿈
// 배포할 때마다 실행하면 브라우저가 캐시된 이전 파일 대신 새 파일을 받는다.
const fs = require('fs'), path = require('path');
const file = path.join(__dirname, '..', 'index.html');
const d = new Date(), p = (n) => String(n).padStart(2, '0');
const v = `${d.getFullYear()}${p(d.getMonth() + 1)}${p(d.getDate())}${p(d.getHours())}${p(d.getMinutes())}`;
let html = fs.readFileSync(file, 'utf8'), n = 0;
html = html.replace(/((?:href|src)="(?:css|js)\/[^"?]+\.(?:css|js))(?:\?v=[^"]*)?"/g, (m, url) => (n++, `${url}?v=${v}"`));
fs.writeFileSync(file, html);
console.log(`v=${v} (${n}개 파일)`);

// node tools/make-pdfs.js — 과목·주차별 내용 PDF(pdf/s{과목}-w{주차}.pdf)를 만든다.
// 화면의 'PDF로 저장'(인쇄)과 같은 인쇄 스타일을 쓰며, 공유 버튼이 이 파일을 공유한다.
// 내용(js/data)이나 인쇄 스타일을 바꾸면 다시 실행한다. macOS의 Chrome을 쓰며, 다른 경로는 CHROME 환경변수로 지정.
const fs = require('fs'), os = require('os'), path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const OUT = path.join(ROOT, 'pdf');
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'lis-pdf-'));
fs.mkdirSync(OUT, { recursive: true });

const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8')
  .replace('<head>', `<head><base href="file://${ROOT}/">`);

for (let s = 0; s < 4; s++) {
  for (let w = 8; w <= 14; w++) {
    const page = path.join(tmp, `s${s}-w${w}.html`);
    const run = `<script>pickSubject(${s});pickWeek(${w});pickView('study');` +
      `$('printTitle').textContent = subjects[${s}].name + ' · ${w}주차';</script></body>`;
    fs.writeFileSync(page, html.replace('</body>', run));
    const out = path.join(OUT, `s${s}-w${w}.pdf`);
    execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--allow-file-access-from-files',
      '--no-pdf-header-footer', `--print-to-pdf=${out}`, 'file://' + page], { stdio: 'ignore' });
    console.log(path.relative(ROOT, out), Math.round(fs.statSync(out).size / 1024) + 'KB');
  }
}
fs.rmSync(tmp, { recursive: true, force: true });

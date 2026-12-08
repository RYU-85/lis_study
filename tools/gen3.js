const W = require('./src3.js');
const out = process.argv[2];
let seed = 7;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const weeks = {}, bank = {};
const counts = [0, 0, 0, 0];
for (const w of Object.keys(W)) {
  weeks[w] = W[w].map(({ quiz, ...l }) => l);
  bank[w] = [];
  W[w].forEach((l) => {
    if (l.quiz.length !== 10) throw new Error(w + '-' + l.c + ' has ' + l.quiz.length);
    l.quiz.forEach(([q, o, a, e, ref, opt]) => {
      if (o.length !== 4 || a < 0 || a > 3) throw new Error('bad ' + q);
      let opts = o.map((t, i) => ({ t, ok: i === a }));
      if (!(opt && opt.keep)) {
        for (let i = 3; i > 0; i--) {
          const j = Math.floor(rnd() * (i + 1));
          [opts[i], opts[j]] = [opts[j], opts[i]];
        }
      }
      const na = opts.findIndex((x) => x.ok);
      counts[na]++;
      bank[w].push({ q, o: opts.map((x) => x.t), a: na, e, c: l.c, ref });
    });
  });
}
const src =
  '// 자료이용법(과목 3) 8~14주차 — 교안 86~155쪽 기준 학습 내용과 문제\n' +
  '// subjects.js, banks.js 다음에 로드되어 기존 데이터를 대체한다.\n' +
  '// 학습 내용: sections[{ h: 학습 단위, items: [{ t: 용어, d: 설명, sub: [세부], table }] }]\n' +
  '// 문제: { q: 문제, o: 보기 4개, a: 정답 번호(0~3), e: 해설, c: 차시, ref: 교안 쪽수 }\n\n' +
  'subjects[3].weeks = ' + JSON.stringify(weeks, null, 2) + ';\n\n' +
  'banks[3] = ' + JSON.stringify(bank, null, 2) + ';\n\n' +
  "bankVersions[3] = 'v2-2026-12';\n";
require('fs').writeFileSync(out, src);
console.log('answer distribution', counts, 'weeks', Object.keys(bank).map((w) => w + ':' + bank[w].length).join(' '));

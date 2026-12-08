// node gen.js <과목번호> <출력파일>
// sN/w8.js ~ w14.js (각각 [1차시, 2차시] 배열)를 모아 js/data/subjectN.js 생성
const S = Number(process.argv[2]), out = process.argv[3];
const META = {
  0: ['문헌데이터베이스론', 'v2-2026-12'],
  1: ['문헌정보학개론', 'v2-2026-12'],
  2: ['연속간행물관리', 'v2-2026-12'],
};
const W = {};
for (let w = 8; w <= 14; w++) W[w] = require('./s' + S + '/w' + w + '.js');

// 위계 정리 규칙(자료이용법과 동일)은 원고에서 직접 반영: d는 문자열 또는 배열, sub는 문자열 또는 {g, rows}
let seed = 7 + S;
const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const weeks = {}, bank = {}, counts = [0, 0, 0, 0];
let first = Infinity, last = 0;
for (const w of Object.keys(W)) {
  weeks[w] = W[w].map(({ quiz, ...l }) => l);
  bank[w] = [];
  W[w].forEach((l) => {
    first = Math.min(first, l.start); last = Math.max(last, l.end);
    if (l.quiz.length !== 10) throw new Error(w + '-' + l.c + ' has ' + l.quiz.length);
    l.quiz.forEach(([q, o, a, e, ref, opt]) => {
      if (o.length !== 4 || a < 0 || a > 3 || !e || !ref) throw new Error('bad ' + q);
      let opts = o.map((t, i) => ({ t, ok: i === a }));
      if (!(opt && opt.keep)) for (let i = 3; i > 0; i--) {
        const j = Math.floor(rnd() * (i + 1));
        [opts[i], opts[j]] = [opts[j], opts[i]];
      }
      const na = opts.findIndex((x) => x.ok);
      counts[na]++;
      bank[w].push({ q, o: opts.map((x) => x.t), a: na, e, c: l.c, ref });
    });
  });
}
const [name, ver] = META[S];
const src =
  `// ${name}(과목 ${S}) 8~14주차 — 교안 ${first}~${last}쪽 기준 학습 내용과 문제\n` +
  '// subjects.js, banks.js 다음에 로드되어 기존 데이터를 대체한다.\n' +
  '// 학습 내용: sections[{ h: 학습 단위, items: [{ t: 용어, d: 설명(문자열 또는 같은 위계의 문장 배열), sub: [세부 또는 { g: 상위 문장, rows }], table }] }]\n' +
  '// 문제: { q: 문제, o: 보기 4개, a: 정답 번호(0~3), e: 해설, c: 차시, ref: 교안 쪽수 }\n\n' +
  `subjects[${S}].weeks = ` + JSON.stringify(weeks, null, 2) + ';\n\n' +
  `banks[${S}] = ` + JSON.stringify(bank, null, 2) + ';\n\n' +
  `bankVersions[${S}] = '${ver}';\n`;
require('fs').writeFileSync(out, src);
console.log(name, 'answers', counts, Object.keys(bank).map((w) => w + ':' + bank[w].length).join(' '));

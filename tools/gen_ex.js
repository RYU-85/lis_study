// node gen_ex.js <출력파일> — sN/ex.js(과목별 예상문제 50)를 검증·셔플하여 js/data/exams.js 생성
const fs = require('fs'), vm = require('vm'), out = process.argv[2];
const ROOT = require('path').join(__dirname, '..', 'js', 'data') + '/';
const ctx = { subjects: {}, banks: {}, bankVersions: {} };
for (let i = 0; i < 4; i++) ctx.subjects[i] = {};
vm.createContext(ctx);
for (let i = 0; i < 4; i++) vm.runInContext(fs.readFileSync(ROOT + 'subject' + i + '.js', 'utf8'), ctx);

const bigrams = (s) => { s = s.replace(/[\s.,?‘’“”()·]/g, ''); const b = new Set(); for (let i = 0; i < s.length - 1; i++) b.add(s.slice(i, i + 2)); return b; };
const sim = (a, b) => { const A = bigrams(a), B = bigrams(b); let n = 0; A.forEach((x) => B.has(x) && n++); return n / Math.max(1, Math.min(A.size, B.size)); };

const exams = {}, report = [];
for (let S = 0; S < 4; S++) {
  const list = require('./s' + S + '/ex.js');
  if (list.length !== 50) throw new Error(S + ' has ' + list.length);
  let seed = 101 + S;
  const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
  const counts = [0, 0, 0, 0], perWeek = {};
  const old = Object.values(ctx.banks[S]).flat();
  exams[S] = list.map(([q, o, a, e, w, c], k) => {
    if (o.length !== 4 || new Set(o).size !== 4 || a < 0 || a > 3 || !e) throw new Error('bad ' + S + ':' + q);
    const l = ctx.subjects[S].weeks[w].find((x) => x.c === c);
    if (!l) throw new Error('no lesson ' + S + ' ' + w + '-' + c);
    const opts = o.map((t, i) => ({ t, ok: i === a }));
    for (let i = 3; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [opts[i], opts[j]] = [opts[j], opts[i]]; }
    const na = opts.findIndex((x) => x.ok);
    counts[na]++; perWeek[w] = (perWeek[w] || 0) + 1;
    // 기존 퀴즈와 문제·정답이 모두 비슷하면 중복으로 보고
    old.forEach((p) => { const s1 = sim(q, p.q), s2 = sim(o[a], p.o[p.a]); if (s1 > 0.7 && s2 > 0.7) report.push(`S${S} #${k + 1} ${q.slice(0, 40)} ~ ${p.q.slice(0, 40)}`); });
    return { q, o: opts.map((x) => x.t), a: na, e, w, c, ref: `교안 ${l.start}~${l.end}쪽` };
  });
  // 시험처럼 주차를 섞어 출제
  for (let i = exams[S].length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [exams[S][i], exams[S][j]] = [exams[S][j], exams[S][i]]; }
  console.log('S' + S, 'answers', counts, JSON.stringify(perWeek));
}
console.log(report.length ? '중복 의심:\n' + report.join('\n') : '중복 의심 없음');
const src =
  '// 과목별 예상문제(과목당 50문항) — 8~14주차 교안의 핵심 내용 기준, 주차 섞어 출제\n' +
  '// 문제: { q: 문제, o: 보기 4개, a: 정답 번호(0~3), e: 해설, w: 주차, c: 차시, ref: 출처 }\n' +
  '// examVersion이 바뀌면 예상문제 풀이 기록을 한 번 비운다.\n\n' +
  'const exams = ' + JSON.stringify(exams, null, 2) + ';\n\n' +
  "const examVersion = 'v1-2026-12';\n";
fs.writeFileSync(out, src);

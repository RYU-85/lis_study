// =========================================================
// 상태
// =========================================================
let subject = 0,
  week = 8,
  pos = 0,
  mode = 'all',
  records = {},
  view = 'study',
  lastView = 'study',
  active = [];

const $ = (id) => document.getElementById(id),
  labels = '①②③④',
  storageKey = 'lisStudyV7';

try {
  records = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
} catch (e) {}

// 문제 은행이 바뀐 과목은 이전 풀이 기록(문제 번호 기준)을 비움
(function syncBankVersions() {
  const v = records._v || (records._v = {});
  let changed = false;
  Object.keys(bankVersions).forEach((s) => {
    if (v[s] !== bankVersions[s]) {
      delete records[s];
      v[s] = bankVersions[s];
      changed = true;
    }
  });
  // 예상문제가 바뀌면 예상문제 풀이 기록만 비움
  if (records._ev !== examVersion) {
    delete records.exam;
    records._ev = examVersion;
    changed = true;
  }
  if (changed) save();
})();

// =========================================================
// 데이터 접근 · 저장
// =========================================================

// 현재 풀이 기록 { 문제번호: 선택한 보기 } — 퀴즈는 과목·주차별, 예상문제는 과목별
function rec() {
  if (view === 'exam') {
    const e = records.exam || (records.exam = {});
    return e[subject] || (e[subject] = {});
  }
  const r = records[subject] || (records[subject] = {});
  return r[week] || (r[week] = {});
}

function save() {
  try {
    localStorage.setItem(storageKey, JSON.stringify(records));
    return true;
  } catch (e) {
    return false;
  }
}

function lessons() {
  return subjects[subject].weeks[week];
}

function bank() {
  return view === 'exam' ? exams[subject] : banks[subject][week];
}

// 현재 풀이 범위(전체 / 오답만 / 미응답만)에 해당하는 문제 번호 목록
function ids() {
  return bank()
    .map((q, i) => i)
    .filter(
      (i) =>
        mode === 'all' ||
        (mode === 'new'
          ? rec()[i] === undefined
          : rec()[i] !== undefined && rec()[i] !== bank()[i].a)
    );
}

function refresh() {
  active = ids();
  pos = 0;
  renderQuiz();
}

function elem(tag, cls, txt) {
  let e = document.createElement(tag);
  if (cls) e.className = cls;
  if (txt !== undefined) e.textContent = txt;
  return e;
}

// =========================================================
// 학습 내용 화면
// =========================================================
function study() {
  const ls = lessons(),
    body = document.querySelector('tbody');
  body.replaceChildren();

  ls.forEach((l, j) => {
    const tr = elem('tr');
    tr.dataset.week = week;

    // '차시(교안 쪽수)' / 주제명 (주차는 표 머리글의 주차 선택에 표시되므로 생략)
    const th = elem('th', 'week-session');
    th.scope = 'row';
    th.append(
      elem('div', 'week-label', l.c + '차시(' + l.start + '~' + l.end + ')'),
      elem('div', 'topic-title', l.title)
    );
    tr.append(th);

    // 핵심 학습 내용
    const td = elem('td', 'learning');
    // 소제목(sections)이 있는 차시는 학습 단위 요약이 소제목과 겹치므로 생략
    if (!l.sections) td.append(elem('div', 'lesson-units', l.units.join(' · ')));

    function appendFact(f, target) {
      const row = elem('div', 'fact');
      row.append(elem('strong', 'term', f.t));
      row.append(elem('span', 'definition', f.d));
      target.append(row);
    }

    // 세부 항목
    //  - 문자열: 점 목록. 단, '라벨 : 설명'이 2개 이상 연속되면 2열 표
    //  - { g: 상위 문장, rows: [...] }: 교안의 상위 문장 아래에 하위 항목을 묶어 표시
    function splitLabel(x) {
      const k = x.indexOf(' : ');
      return k > 0 ? [x.slice(0, k), x.slice(k + 3)] : [null, x];
    }

    function kvTable(pairs) {
      const table = elem('table', 'mini-table kv-table'),
        tb = elem('tbody');
      pairs.forEach(([label, text]) => {
        const tr = elem('tr');
        tr.append(elem('th', '', label), elem('td', '', text));
        tb.append(tr);
      });
      table.append(tb);
      const wrap = elem('div', 'mini-table-wrap');
      wrap.append(table);
      return wrap;
    }

    function appendRun(list, target) {
      let ul = null,
        pairs = [];
      const flush = () => {
        if (pairs.length >= 2) {
          target.append(kvTable(pairs));
          ul = null;
        } else {
          pairs.forEach(([label, text]) => {
            if (!ul) target.append((ul = elem('ul', 'sub-list')));
            const li = elem('li');
            li.append(elem('span', 'sub-label', label), text);
            ul.append(li);
          });
        }
        pairs = [];
      };
      list.forEach((x) => {
        const p = splitLabel(x);
        if (p[0]) return pairs.push(p);
        flush();
        if (!ul) target.append((ul = elem('ul', 'sub-list')));
        ul.append(elem('li', '', x));
      });
      flush();
    }

    function subBlock(list) {
      const frag = document.createDocumentFragment();
      let run = [];
      list.forEach((x) => {
        if (typeof x === 'string') return run.push(x);
        appendRun(run, frag);
        run = [];
        const box = elem('div', 'sub-group');
        box.append(elem('p', 'sub-lead', x.g));
        appendRun(x.rows, box);
        frag.append(box);
      });
      appendRun(run, frag);
      return frag;
    }

    function miniTable(t) {
      const table = elem('table', 'mini-table'),
        head = elem('tr');
      t.head.forEach((h) => head.append(elem('th', '', h)));
      table.append(elem('thead'), elem('tbody'));
      table.tHead.append(head);
      t.rows.forEach((r) => {
        const tr = elem('tr');
        r.forEach((c, k) => tr.append(elem(k ? 'td' : 'th', '', c)));
        table.tBodies[0].append(tr);
      });
      const wrap = elem('div', 'mini-table-wrap');
      wrap.append(table);
      return wrap;
    }

    function appendItem(it, target) {
      const row = elem('div', 'fact'),
        body = elem('div', 'fact-body');
      row.append(elem('strong', 'term', it.t));
      // 설명이 표의 라벨을 나열만 하는 경우는 데이터에서 비워 두었으므로 생략
      // 설명이 여러 개(배열)면 같은 위계의 정의로 한 줄씩 표시
      [].concat(it.d || []).forEach((d) => body.append(elem('p', 'definition', d)));
      if (it.sub) body.append(subBlock(it.sub));
      if (it.table) body.append(miniTable(it.table));
      row.append(body);
      target.append(row);
    }

    if (l.sections) {
      l.sections.forEach((sec) => {
        const box = elem('section', 'study-section');
        sec.items.forEach((it) => appendItem(it, box));
        td.append(box);
      });
    } else {
      l.facts.forEach((f) => appendFact(f, td));
    }
    tr.append(td);
    body.append(tr);
  });

  const note = $('sourceNote');
  note.hidden = !(subject === 1 && week === 11);
  note.textContent =
    '교안 167쪽 학습목표는 목록의 4대 기능으로 표기하나, 168쪽 본문과 175쪽 학습정리는 검색·식별·소재지시 3가지 기능을 제시함. 본문·학습정리를 기준으로 구성함.';
}

// =========================================================
// 퀴즈 화면
// =========================================================
function renderQuiz() {
  const b = bank(),
    a = rec(),
    all = b.map((q, i) => i),
    done = all.filter((i) => a[i] !== undefined).length,
    correct = all.filter((i) => a[i] === b[i].a).length;

  // 통계 · 진행률
  $('stats').replaceChildren(
    '풀이 ' + done + '/' + all.length + ' · ',
    elem('span', 'stat-correct', '정답 ' + correct),
    ' · ',
    elem('span', 'stat-wrong', '오답 ' + (done - correct))
  );
  $('progress').max = all.length;
  $('progress').value = done;

  // 문제 번호 선택
  $('jump').replaceChildren();
  active.forEach((i, j) => {
    let o = new Option(
      i + 1 + '번' + (a[i] === undefined ? '' : a[i] === b[i].a ? ' · 정답' : ' · 오답'),
      j
    );
    $('jump').add(o);
  });
  $('jump').value = String(pos);
  $('prev').disabled = pos <= 0;
  $('next').disabled = pos >= active.length - 1;

  // 화면 초기화
  $('options').replaceChildren();
  $('feedback').textContent = '';
  $('qmeta').replaceChildren();
  $('retry').disabled = true;

  if (!active.length) {
    $('stem').textContent = '해당하는 문제가 없습니다.';
    return;
  }

  let i = active[pos],
    q = b[i],
    v = a[i];

  // 문제
  $('qmeta').append(
    elem('span', '', q.w ? q.w + '주차 ' + q.c + '차시' : q.c ? q.c + '차시' : '1·2차시 통합'),
    document.createTextNode(q.ref)
  );
  $('stem').textContent = i + 1 + '. ' + q.q;

  // 보기
  q.o.forEach((o, j) => {
    let bt = elem('button', 'option', labels[j] + ' ' + o);
    bt.type = 'button';
    if (v !== undefined) {
      bt.disabled = true;
      if (j === q.a) bt.classList.add('correct');
      else if (j === v) bt.classList.add('wrong');
    }
    bt.onclick = () => {
      a[i] = j;
      save();
      renderQuiz();
    };
    $('options').append(bt);
  });

  // 해설
  if (v !== undefined) {
    // 정답 여부는 보기 색으로 보이므로 화면에는 해설만 표시 (화면 낭독기에는 정답 여부도 읽어 줌)
    $('feedback').replaceChildren(
      elem('span', 'sr-only', v === q.a ? '정답. ' : '오답. 정답 ' + labels[q.a] + '. '),
      '해설: ' + q.e
    );
    $('retry').disabled = false;
  }
}

// =========================================================
// 화면 · 주차 · 과목 전환
// =========================================================
// 내용 화면의 스크롤 위치를 과목·주차별로 기억했다가, 다시 돌아오면 보던 위치로 복원
const studyScroll = {};
const scrollKey = () => subject + '-' + week;

function saveScroll() {
  if (view === 'study') studyScroll[scrollKey()] = window.scrollY;
}

function restoreScroll() {
  window.scrollTo(0, view === 'study' ? studyScroll[scrollKey()] || 0 : 0);
}

function pickView(v) {
  saveScroll();
  closeReset();
  $('resetStatus').textContent = '';
  const bankChanged = (v === 'exam') !== (view === 'exam');
  view = v;
  if (v !== 'exam') lastView = v;
  $('studyPanel').hidden = v !== 'study';
  $('quizPanel').hidden = v === 'study';
  // 기말 예상문제: 과목 탭을 보이고, 주차를 섞어 출제하므로 주차 선택은 숨김
  $('examToolbar').hidden = v !== 'exam';
  $('quizWeek').hidden = v === 'exam';
  syncNav();
  if (bankChanged) {
    setMode('all');
    refresh();
  }
  restoreScroll();
}

function pickWeek(w) {
  saveScroll();
  loadWeek(w);
}

// 주차 화면을 다시 그림 (스크롤 저장은 호출하는 쪽에서 처리)
function loadWeek(w) {
  closeReset();
  $('resetStatus').textContent = '';
  week = w;
  $('weekSelect').value = $('quizWeek').value = String(w);
  $('weekPrint').textContent = w + '주차';
  preloadPdf();
  setMode('all');
  study();
  refresh();
  restoreScroll();
}

// LNB · 과목 탭 · 패널 연결 상태를 현재 화면에 맞춤
function syncNav() {
  const exam = view === 'exam';
  document.querySelectorAll('#lnb .lnb-group').forEach((g, s) => {
    const on = !exam && s === subject;
    g.querySelector('.lnb-subject').setAttribute('aria-pressed', String(on));
    // 선택된 과목 아래에 내용/퀴즈 하위 메뉴를 펼침
    g.querySelector('.lnb-sub').hidden = !on;
    g.querySelectorAll('.lnb-sub button').forEach((t) => {
      if (on && t.dataset.view === view) t.setAttribute('aria-current', 'page');
      else t.removeAttribute('aria-current');
    });
  });
  $('examMenu').setAttribute('aria-pressed', String(exam));
  document.querySelectorAll('#examTabs button').forEach((t) => {
    const on = Number(t.dataset.subject) === subject;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  // 예상문제에서는 과목 탭이 패널 이름이 되고, 퀴즈에서는 '퀴즈'라는 이름을 씀
  if (exam) {
    $('quizPanel').setAttribute('aria-labelledby', 'examTab' + subject);
  } else {
    $('quizPanel').removeAttribute('aria-labelledby');
  }
  $('quizPanel').setAttribute('role', exam ? 'tabpanel' : 'region');
}

function pickSubject(s) {
  saveScroll();
  subject = s;
  syncNav();
  loadWeek(8);
}

function closeReset() {
  $('resetConfirm').hidden = true;
  $('reset').setAttribute('aria-expanded', 'false');
}

// =========================================================
// 이벤트 연결
// =========================================================
// 주차 선택: 내용 표 머리글과 퀴즈 상단 바에 하나씩 있음
['weekSelect', 'quizWeek'].forEach((id) => ($(id).onchange = (e) => pickWeek(Number(e.target.value))));

// 과목 메뉴 (기말 예상문제 화면에서 누르면 직전의 내용/퀴즈 화면으로 돌아감)
document.querySelectorAll('#lnb .lnb-subject').forEach(
  (t) =>
    (t.onclick = () => {
      if (view === 'exam') pickView(lastView);
      pickSubject(Number(t.dataset.subject));
    })
);

// 과목 하위 메뉴(내용/퀴즈): 스크롤 위치와 관계없이 바로 전환하고 맨 위로 이동
document.querySelectorAll('#lnb .lnb-sub button').forEach(
  (t) =>
    (t.onclick = () => {
      const s = Number(t.dataset.subject);
      pickView(t.dataset.view);
      if (s !== subject) pickSubject(s);
    })
);

// 맨 위로 버튼: 어느 정도 내려갔을 때만 표시
const toTop = $('toTop');
window.addEventListener(
  'scroll',
  () => (toTop.hidden = window.scrollY < 400),
  { passive: true }
);
toTop.onclick = () => window.scrollTo({ top: 0, behavior: 'smooth' });

// 기말 예상문제 메뉴
$('examMenu').onclick = () => pickView('exam');

// PDF로 저장: 브라우저 인쇄 창을 열어 'PDF로 저장'을 고르게 함
// 인쇄본 맨 위에 과목·주차 제목을 넣고, 저장 파일 이름도 '과목_N주차'가 되도록 문서 제목을 잠시 바꿈
const pageTitle = document.title;
$('savePdf').onclick = () => {
  const name = subjects[subject].name;
  $('printTitle').textContent = name + ' · ' + week + '주차';
  document.title = name + '_' + week + '주차';
  window.print();
};
window.addEventListener('afterprint', () => (document.title = pageTitle));

// 공유: 미리 만들어 둔 주차별 PDF(pdf/s과목-w주차.pdf)를 공유 시트로 넘김 (아이패드에서 노타빌리티 등으로 바로 보내기)
// 파일 공유를 지원하는 브라우저(아이패드·아이폰 사파리 등)에서만 버튼을 보임
const canShareFiles = (() => {
  try {
    return !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'a.pdf', { type: 'application/pdf' })] }));
  } catch (e) {
    return false;
  }
})();
const assetVersion = (document.querySelector('link[href*="style.css"]').getAttribute('href').split('?v=')[1] || '');
const pdfBlobs = {}, pdfLoading = {};
const pdfKey = () => subject + '-' + week;

// 공유 시트는 버튼을 누른 직후에만 열 수 있으므로, 주차를 열 때 PDF를 미리 받아 둠
function preloadPdf() {
  const k = pdfKey(), [s, w] = k.split('-');
  if (!canShareFiles || pdfBlobs[k] || pdfLoading[k]) return;
  pdfLoading[k] = fetch('pdf/s' + s + '-w' + w + '.pdf?v=' + assetVersion)
    .then((r) => (r.ok ? r.blob() : Promise.reject(r.status)))
    .then((b) => (pdfBlobs[k] = b))
    .catch(() => {})
    .finally(() => delete pdfLoading[k]);
}

function shareStatus(msg) {
  $('shareStatus').textContent = msg;
  clearTimeout(shareStatus.t);
  if (msg) shareStatus.t = setTimeout(() => ($('shareStatus').textContent = ''), 4000);
}

$('sharePdf').hidden = !canShareFiles;
$('sharePdf').onclick = () => {
  const blob = pdfBlobs[pdfKey()];
  if (!blob) {
    shareStatus('PDF를 불러오는 중이에요. 잠시 후 다시 눌러 주세요.');
    preloadPdf();
    return;
  }
  const name = subjects[subject].name + '_' + week + '주차.pdf';
  const file = new File([blob], name, { type: 'application/pdf' });
  shareStatus('');
  navigator.share({ files: [file], title: name }).catch((e) => {
    if (e.name !== 'AbortError') shareStatus('공유하지 못했어요. 다시 시도해 주세요.');
  });
};

// 모바일 메뉴: 햄버거 버튼으로 LNB 서랍을 열고, 화면을 고르면 닫음
const mobileMenu = window.matchMedia('(max-width:750px)');
function setMenu(open) {
  if (open && !mobileMenu.matches) return;
  const wasOpen = document.body.classList.contains('menu-open');
  document.body.classList.toggle('menu-open', open);
  $('lnbBackdrop').hidden = !open;
  $('menuToggle').setAttribute('aria-expanded', String(open));
  if (open) $('menuClose').focus();
  else if (wasOpen && mobileMenu.matches) $('menuToggle').focus();
}
$('menuToggle').onclick = () => setMenu(true);
$('menuClose').onclick = () => setMenu(false);
$('lnbBackdrop').onclick = () => setMenu(false);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && document.body.classList.contains('menu-open')) setMenu(false);
});
// 과목을 누르면 하위 메뉴(내용/퀴즈)를 고를 수 있게 열어 두고, 하위 메뉴·예상문제를 고르면 닫음
document.querySelectorAll('#lnb .lnb-sub button, #examMenu').forEach((t) =>
  t.addEventListener('click', () => setMenu(false))
);
mobileMenu.addEventListener('change', () => setMenu(false));

// 기말 예상문제 과목 탭 (방향키 · Home · End 지원)
document.querySelectorAll('#examTabs button').forEach((t) => {
  t.onclick = () => pickSubject(Number(t.dataset.subject));
  t.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const n = 4,
        s =
          e.key === 'Home'
            ? 0
            : e.key === 'End'
              ? n - 1
              : (subject + (e.key === 'ArrowRight' ? 1 : n - 1)) % n;
      pickSubject(s);
      $('examTab' + s).focus();
    }
  };
});

// 퀴즈 이동
// 풀이 범위(전체 / 오답 / 미응답) 세그먼트 탭
function setMode(m) {
  mode = m;
  document.querySelector('#mode input[value="' + m + '"]').checked = true;
}
document.querySelectorAll('#mode input').forEach(
  (r) =>
    (r.onchange = () => {
      setMode(r.value);
      refresh();
    })
);
$('prev').onclick = () => {
  if (pos > 0) {
    pos--;
    renderQuiz();
  }
};
$('next').onclick = () => {
  if (pos < active.length - 1) {
    pos++;
    renderQuiz();
  }
};
$('jump').onchange = (e) => {
  pos = Number(e.target.value);
  renderQuiz();
};

// 풀이 기록 초기화
$('reset').onclick = () => {
  if (!$('resetConfirm').hidden) {
    closeReset();
    return;
  }
  $('resetStatus').textContent = '';
  $('resetMessage').textContent =
    subjects[subject].name + (view === 'exam' ? ' 기말 예상문제' : ' ' + week + '주차') + ' 풀이 기록만 초기화할까요?';
  $('resetConfirm').hidden = false;
  $('reset').setAttribute('aria-expanded', 'true');
  $('resetCancel').focus();
};
$('resetCancel').onclick = () => {
  closeReset();
  $('reset').focus();
};
$('resetAccept').onclick = () => {
  if ($('resetConfirm').hidden) return;
  Object.keys(rec()).forEach((k) => delete rec()[k]);
  const saved = save();
  setMode('all');
  closeReset();
  refresh();
  $('resetStatus').textContent = saved
    ? (view === 'exam' ? '기말 예상문제' : '현재 주차') + '의 풀이 기록을 초기화했어.'
    : '현재 화면의 풀이 기록은 초기화했지만, 브라우저 저장소에 반영하지 못했어.';
  $('reset').focus();
};
$('resetConfirm').onkeydown = (e) => {
  if (e.key === 'Escape') {
    closeReset();
    $('reset').focus();
  }
};

// 이 문제 다시 풀기
$('retry').onclick = () => {
  if (!active.length) return;
  delete rec()[active[pos]];
  save();
  renderQuiz();
};

// =========================================================
// 시작
// =========================================================
pickSubject(0);
pickView('study');

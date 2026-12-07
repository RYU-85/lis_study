// =========================================================
// 상태
// =========================================================
let subject = 0,
  week = 8,
  pos = 0,
  mode = 'all',
  records = {},
  view = 'study',
  memorize = false,
  unmasked = new Set(),
  active = [];

const $ = (id) => document.getElementById(id),
  labels = '①②③④',
  storageKey = 'lisStudyV7';

try {
  records = JSON.parse(localStorage.getItem(storageKey) || '{}') || {};
} catch (e) {}

// =========================================================
// 데이터 접근 · 저장
// =========================================================

// 현재 과목·주차의 풀이 기록 { 문제번호: 선택한 보기 }
function rec() {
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
  return banks[subject][week];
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

    // 주차: 'N주차 N차시' / 주제명 / 페이지
    const th = elem('th', 'week-session');
    th.scope = 'row';
    th.append(
      elem('div', 'week-label', week + '주차 ' + l.c + '차시'),
      elem('div', 'topic-title', l.title),
      elem('div', 'topic-pages', l.start + '–' + l.end)
    );
    tr.append(th);

    // 핵심 학습 내용
    const td = elem('td', 'learning');
    td.append(elem('div', 'lesson-units', l.units.join(' · ')));

    function appendFact(f, i, target) {
      const row = elem('div', 'fact'),
        key = j + '-' + i;
      row.append(elem('strong', 'term', f.t));
      if (memorize && !unmasked.has(key)) {
        // 암기 모드: 설명을 가리고 버튼으로 확인
        const d = elem('button', 'definition masked', '설명 확인');
        d.type = 'button';
        d.onclick = () => {
          unmasked.add(key);
          study();
        };
        row.append(d);
      } else {
        row.append(elem('span', 'definition', f.d));
      }
      target.append(row);
    }

    l.facts.forEach((f, i) => appendFact(f, i, td));
    tr.append(td);
    body.append(tr);
  });

  const note = $('sourceNote');
  note.hidden = !(subject === 1 && week === 11);
  note.textContent =
    '교안 167쪽 학습목표는 목록의 4대 기능으로 표기하나, 169쪽 본문과 175쪽 학습정리는 검색·식별·소재지시 3가지 기능을 제시함. 본문·학습정리를 기준으로 구성함.';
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
  $('stats').textContent =
    '풀이 ' + done + '/' + all.length + ' · 정답 ' + correct + ' · 오답 ' + (done - correct);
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
    elem('span', '', q.kind),
    elem('span', '', q.c ? q.c + '차시' : '1·2차시 통합'),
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
    $('feedback').textContent = (v === q.a ? '정답. ' : '오답. 정답 ' + labels[q.a] + '. ') + q.e;
    $('retry').disabled = false;
  }
}

// =========================================================
// 화면 · 주차 · 과목 전환
// =========================================================
function pickView(v) {
  closeReset();
  view = v;
  document.querySelectorAll('.view-tabs button').forEach((t) => {
    const on = t.dataset.view === v;
    t.setAttribute('aria-selected', String(on));
    t.tabIndex = on ? 0 : -1;
  });
  $('studyPanel').hidden = v !== 'study';
  $('quizPanel').hidden = v !== 'quiz';
  $('memoryTools').hidden = v !== 'study';
}

function pickWeek(w) {
  closeReset();
  $('resetStatus').textContent = '';
  week = w;
  $('weekSelect').value = String(w);
  unmasked.clear();
  mode = 'all';
  $('mode').value = 'all';
  study();
  refresh();
}

function pickSubject(s) {
  subject = s;
  document
    .querySelectorAll('#lnb button')
    .forEach((t) => t.setAttribute('aria-pressed', String(Number(t.dataset.subject) === s)));
  pickWeek(8);
}

function closeReset() {
  $('resetConfirm').hidden = true;
  $('reset').setAttribute('aria-expanded', 'false');
}

// =========================================================
// 이벤트 연결
// =========================================================
$('weekSelect').onchange = (e) => pickWeek(Number(e.target.value));

// 내용/퀴즈 탭 (방향키 · Home · End 지원)
document.querySelectorAll('.view-tabs button').forEach((t) => {
  t.onclick = () => pickView(t.dataset.view);
  t.onkeydown = (e) => {
    if (['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) {
      e.preventDefault();
      const v =
        e.key === 'Home' ? 'study' : e.key === 'End' ? 'quiz' : view === 'study' ? 'quiz' : 'study';
      pickView(v);
      $(v + 'Tab').focus();
    }
  };
});

// 과목 메뉴
document
  .querySelectorAll('#lnb button')
  .forEach((t) => (t.onclick = () => pickSubject(Number(t.dataset.subject))));

// 퀴즈 이동
$('mode').onchange = (e) => {
  mode = e.target.value;
  refresh();
};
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
  $('resetMessage').textContent = subjects[subject].name + ' ' + week + '주차 풀이 기록만 초기화할까요?';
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
  mode = 'all';
  $('mode').value = 'all';
  closeReset();
  refresh();
  $('resetStatus').textContent = saved
    ? '현재 주차의 풀이 기록을 초기화했어.'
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

// 암기 모드
$('memory').onclick = () => {
  memorize = !memorize;
  unmasked.clear();
  $('memory').setAttribute('aria-pressed', String(memorize));
  $('memory').textContent = memorize ? '암기 모드 해제' : '암기 모드';
  study();
};

// 인쇄 시 암기 모드 해제
window.addEventListener('beforeprint', () => {
  if (memorize) {
    memorize = false;
    study();
    $('memory').setAttribute('aria-pressed', 'false');
    $('memory').textContent = '암기 모드';
  }
});

// =========================================================
// 시작
// =========================================================
pickSubject(0);
pickView('study');

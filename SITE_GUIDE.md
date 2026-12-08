# 문헌정보학 스터디 사이트 구축 가이드

다음 학기나 다른 과목으로 같은 사이트를 다시 만들 때 따라 할 수 있도록 구조, 데이터 형식, 작성 규칙, 검증과 배포 절차를 정리한 문서입니다.

- 배포: GitHub Pages (`main` 브랜치 루트)
- 형태: 빌드 도구 없는 정적 사이트 (HTML + CSS + 순수 JS)
- 범위: 과목 4개 × 8~14주차 × 주차당 2차시. 차시마다 학습 내용과 퀴즈 10문항이 있고, 과목마다 기말 예상문제 50문항이 따로 있음

---

## 1. 파일 구조

```
index.html            화면 뼈대 (GNB, LNB, 탭, 내용 표, 퀴즈 패널, TOP 버튼)
css/style.css         스타일 전체 (맨 위 :root에 컬러 팔레트)
js/app.js             상태 관리, 렌더링, 이벤트 처리
js/data/subjects.js   과목 목록 (const subjects = [{ name, start, end, weeks }])
js/data/banks.js      문제 은행 초기값 (const banks = [...]; const bankVersions = {};)
js/data/subject0~3.js 과목별 8~14주차 학습 내용과 퀴즈 (subjects[N].weeks, banks[N]을 덮어씀)
js/data/exams.js      과목별 기말 예상문제 (const exams = { "0": [...], ... }; const examVersion)

tools/                원고와 생성 스크립트 (사이트에서 불러오지 않음)
  gen.js              과목 0~2 데이터 생성 (s0~s2/w8~w14.js → js/data/subjectN.js)
  gen3.js             자료이용법 데이터 생성 (src3.js → js/data/subject3.js)
  gen_ex.js           기말 예상문제 생성 (s0~s3/ex.js → js/data/exams.js)
  src3.js             자료이용법 8~14주차 원고 (한 파일)
  s0/ s1/ s2/         과목별 원고 w8.js ~ w14.js + ex.js
  s3/ex.js            자료이용법 예상문제 원고
```

스크립트는 일반 `<script>`로 이 순서대로 불러옵니다. 전역 변수를 공유하므로 순서가 바뀌면 동작하지 않습니다.

```
subjects.js → banks.js → subject0.js → subject1.js → subject2.js → subject3.js → exams.js → app.js
```

저장소에 올리지 않는 것:
- 교안 PDF (`docs/*.pdf`는 .gitignore 처리). 저장소가 공개되어 있으므로 교안 원본은 올리지 않습니다.
- 교안에서 추출한 원문 텍스트 (`les/*.txt`): 교안 원본과 같은 이유로 올리지 않습니다.
- 분리 전 원본 `lis_study_map_v15.html`
- 문제 형식 참고용 `quiz_sample/`

---

## 2. 화면 구성

| 영역 | 내용 |
|---|---|
| GNB | 맨 위 사이트 제목 "문헌정보학 스터디" |
| LNB | 과목 4개. 선택한 과목 아래에 **내용 / 퀴즈** 하위메뉴가 펼쳐짐. 맨 아래 구분선 뒤에 **기말 예상문제** 메뉴. 데스크톱(751px 이상)에서는 왼쪽에 고정되고, 모바일에서는 위쪽에 가로로 펼쳐지며 하위메뉴는 숨김 |
| 상단 툴바 | 내용/퀴즈 탭과 주차 선택(8~14주차). 기말 예상문제에서는 과목명 탭으로 바뀌고 주차 선택은 숨김 |
| 내용 | 2열 표. 왼쪽 칸은 "N주차 N차시 / 주제 / 쪽수", 오른쪽 칸은 학습 내용 |
| 퀴즈 | 풀이 통계, 범위 선택(전체/오답만/미응답만), 초기화(확인 단계 있음), 진행 막대, 문제와 보기, 해설, 이전/번호 이동/다음, "이 문제 다시 풀기" |
| TOP 버튼 | 오른쪽 아래 원형 버튼. 화살표 SVG 아이콘, `aria-label="맨 위로"`. 400px 넘게 스크롤하면 나타남 |

동작 규칙:
- 하위메뉴에서 선택된 항목은 배경 없이 굵은 글씨와 밑줄(`aria-current="page"`)로만 표시합니다.
- 내용 화면의 스크롤 위치는 `과목-주차`별로 기억합니다. 퀴즈를 풀다 내용으로 돌아오면 보던 위치로 돌아갑니다(`saveScroll`/`restoreScroll`). 과목이나 주차를 바꾸기 **전에** 먼저 저장해야 합니다.
- 기말 예상문제에서 LNB의 과목을 누르면 마지막으로 보던 화면(내용 또는 퀴즈)으로 돌아갑니다(`lastView`).
- 탭에서는 방향키, Home, End 키를 쓸 수 있습니다(ARIA tablist).
- 내용 표 맨 아래 행에는 아래 테두리를 넣지 않습니다.
- 암기 모드는 쓰기 애매해서 뺐습니다. 다시 넣지 않습니다.

### 컬러 팔레트 (`css/style.css`의 `:root`)

| 변수 | 값 | 쓰임 |
|---|---|---|
| `--color-primary` | `#5A81FA` | 선택 탭, 강조, 포커스 |
| `--color-secondary` | `#2C3D8F` | LNB 선택, 표 머리글, 제목 글자 |
| `--color-text` | `#1F1F1F` | 본문 |
| `--color-text-muted` | `#6A6E83` | 보조 글자 |
| `--color-border` | `#A8B1CE` | 입력칸·버튼 테두리 |
| `--color-primary-light` | `#CDDEFF` | 호버 |
| `--color-primary-lighter` | `#F2F5FF` | 주차 칸, 연한 면 |
| `--color-bg` | `#F8F9FD` | 페이지 배경 |
| `--color-line` | `#E4E8F5` | 표·목록 구분선 |

LNB는 흰 배경을 기준으로 합니다. 글꼴은 시스템 글꼴(`-apple-system`, `Apple SD Gothic Neo`, `Malgun Gothic`)을 14px로 씁니다.

---

## 3. 데이터 형식

### 3-1. 차시(학습 내용)

```js
subjects[N].weeks = {
  "8": [
    {
      c: 1,                       // 차시
      title: '데이터베이스 언어 SQL①',
      start: 117, end: 154,       // 교안 쪽수
      units: ['SQL 데이터 정의 기능', '...'],   // sections가 있으면 화면에 표시하지 않음
      sections: [
        { h: 'SQL 개요',          // 학습 단위 이름 (데이터 정리용, 화면에 표시하지 않음)
          items: [
            { t: '용어',
              d: '설명' 또는 ['같은 위계의 문장', '같은 위계의 문장'] 또는 '',
              sub: [ '일반 문장',
                     '라벨 : 설명',
                     { g: '상위 문장', rows: ['라벨 : 설명', '...'] } ],
              table: { head: ['구분', 'A', 'B'], rows: [['항목', '...', '...']] } }
          ] }
      ]
    },
    { c: 2, ... }
  ],
  ...
  "14": [...]
};
```

화면 표시 규칙(`app.js`의 `study()`):
- `t`는 굵은 용어로 표시합니다. `d`의 각 문장은 한 줄씩 정의로 표시하며, 빈 문자열이면 생략합니다.
- `sub`에서 `'라벨 : 설명'` 형식이 2개 이상 이어지면 2열 표(kv-table)로, 1개뿐이면 굵은 라벨이 붙은 글머리표로, 일반 문장은 글머리표로 표시합니다.
- `{ g, rows }`는 상위 문장(sub-lead) 아래에 rows를 묶어서 표시합니다.
- `table`은 머리글이 있는 비교표입니다. 각 행의 첫 칸은 `th`가 됩니다.

### 3-2. 퀴즈 문항

```js
banks[N] = { "8": [ { q, o: [보기 4개], a: 정답(0~3), e: 해설, c: 차시, ref: '교안 117–154쪽' }, ... ], ... };
bankVersions[N] = 'v2-2026-12';   // 바꾸면 그 과목의 퀴즈 풀이 기록이 한 번 초기화됨
```

### 3-3. 기말 예상문제

```js
const exams = { "0": [ { q, o, a, e, w: 주차, c: 차시, ref: '교안 N~M쪽' }, ... 50개 ], "1": [...], ... };
const examVersion = 'v1-2026-12'; // 바꾸면 예상문제 풀이 기록만 초기화됨
```

### 3-4. 풀이 기록 (localStorage)

- 키: `lisStudyV7`
- `records[과목][주차][문항번호] = 선택한 보기`: 퀴즈 기록
- `records.exam[과목][문항번호]`: 예상문제 기록
- `records._v`, `records._ev`: 문항 데이터의 버전. 앱이 시작할 때 데이터의 버전과 다르면 해당 기록을 지웁니다. 기록은 문항 번호로 저장하므로, **문항을 바꾸면 반드시 버전을 올려야** 다른 문제에 기록이 잘못 붙지 않습니다.

---

## 4. 학습 내용 작성 규칙 (교안 기준)

1. **교안 본문을 기준으로** 씁니다. 교안의 학습목표와 본문이 서로 다르면 본문과 학습정리를 따르고, 필요하면 해당 주차에 출처 안내(`sourceNote`)를 붙입니다(예: 문헌정보학개론 11주차의 목록 기능 3가지와 4가지).
2. **위계를 교안 그대로** 맞춥니다.
   - 교안에서 같은 단계(같은 `-` 기호)에 있는 문장은 `d` 배열에 나란히 넣습니다.
   - 글머리표(`sub`)는 예시(예), 공식, 나열, 하위 세부 내용에만 씁니다.
   - 어느 항목에 속하는지 애매한 문장은 `{ g: 상위 문장, rows }`로 묶어서 소속을 분명히 합니다.
3. **중복을 없앱니다.** 똑같은 표현이 두 번 나오면 하나를 지웁니다. 표의 라벨을 나열하기만 하는 `d`는 쓰지 않습니다(`d: ''`).
4. **줄글이 길게 이어지면 표로** 만듭니다. 비교할 거리가 있으면 `table`을, `라벨 : 설명` 형식이 이어지면 kv-table을 씁니다.
5. 표 위에는 교안의 도입 문장을 `g` 또는 `d`로 넣습니다.
6. 섹션 제목과 학습 단위 요약(`units`)은 화면에 표시하지 않습니다. 본문과 겹쳐서 학습에 도움이 되지 않기 때문입니다.
7. 오탈자는 원고 파일에서 고친 다음 다시 생성합니다. 생성된 파일만 고치면 다시 생성할 때 오류가 되살아납니다.

---

## 5. 문제 작성 규칙

### 퀴즈 (차시당 10문항, 주차당 20문항)
- 문제 형식: "~것은?", "옳지 않은 것은?", "연결로 옳지 않은 것은?", "무엇이라고 하는가?", "다음 설명에 해당하는 것은?"
- 보기는 4개이며 서로 겹치지 않게 씁니다. 해설은 정답의 근거를 교안 표현으로 적고, `ref`에 교안 쪽수를 넣습니다.
- 보기는 생성 스크립트가 섞습니다(LCG 시드 `7+과목번호`). 순서가 의미 있는 보기(①→②→③, "모두 옳다" 등)는 `{keep:true}`로 섞지 않습니다.
- 섞은 뒤 정답 위치가 한쪽에 몰리지 않았는지 분포를 확인합니다.
- 문항 유형 칩(kind)은 표시하지 않습니다.

### 기말 예상문제 (과목당 50문항)
- 제목은 "기말 예상문제"로 씁니다. "기출", "실제 문제" 같은 표현은 쓰지 않습니다. 실제 기출문제가 아니라 교안 핵심 내용으로 만든 문제이기 때문입니다.
- 8~14주차에서 고르게 출제합니다(주차당 약 7문항). 문항마다 `w`와 `c`를 적어서 출처 차시를 연결합니다.
- **퀴즈와 겹치지 않게** 씁니다. 생성 스크립트가 문제와 정답의 글자 2-gram 유사도를 비교해서 두 값이 모두 0.7을 넘으면 중복으로 보고하므로, 보고된 문항은 다른 내용으로 바꿉니다.
- 보기 셔플 시드는 `101+과목번호`입니다.

---

## 6. 제작 절차

### 6-1. 교안 텍스트 추출
PDF 도구를 설치하지 않고, macOS PDFKit을 쓰는 Swift 스크립트로 추출합니다.

```swift
// pdftext.swift — 사용법: swift pdftext.swift <pdf> <시작쪽> <끝쪽>
import PDFKit
let a = CommandLine.arguments
let doc = PDFDocument(url: URL(fileURLWithPath: a[1]))!
let from = Int(a[2])!, to = min(Int(a[3])!, doc.pageCount)
for i in from...to { print("=== page \(i)"); print(doc.page(at: i-1)?.string ?? "") }
```

추출한 텍스트는 Python으로 NFC 정규화(`unicodedata.normalize('NFC', s)`)하고 NUL 문자를 지운 다음, 차시별로 `les/{과목}_{주차}_{차시}.txt`로 나눕니다.

### 6-2. 원고 작성 (`tools/`)
- `tools/s{N}/w8.js` ~ `w14.js`: 각 파일은 `module.exports = [1차시, 2차시]`입니다. 차시 객체는 3-1 형식에 `quiz: [[문제, [보기4], 정답, 해설, '교안 N쪽', {keep:true}?], ...]`(10개)를 더한 것입니다.
- 자료이용법은 처음에 만들어서 주차별 파일 대신 `tools/src3.js` 한 파일(`{ "8": [1차시, 2차시], ... }`)로 되어 있습니다. 새로 만들 때는 `s{N}/w*.js` 방식을 쓰고, `gen.js`의 `META`에 과목 이름과 버전을 추가합니다.
- `tools/s{N}/ex.js`: `module.exports = [[문제, [보기4], 정답, 해설, 주차, 차시], ...]` 형식으로 50개를 씁니다.

### 6-3. 데이터 파일 생성
저장소 루트에서 실행합니다.

- `node tools/gen.js <과목번호> js/data/subject<과목번호>.js` (자료이용법: `node tools/gen3.js js/data/subject3.js`)
  - 차시마다 문항이 10개인지, 보기가 4개인지, 정답·해설·쪽수가 있는지 검사합니다.
  - 보기를 섞고 정답 분포를 출력합니다.
  - `subjects[N].weeks = …; banks[N] = …; bankVersions[N] = '…';`를 출력합니다.
- `node tools/gen_ex.js js/data/exams.js` (과목 데이터 파일을 먼저 만든 뒤 실행. 퀴즈와의 중복 검사에 씁니다)
  - 과목마다 50문항인지, 주차와 차시가 실제로 있는지 검사합니다.
  - 보기를 섞고, 퀴즈와 겹치는 문항을 보고합니다.
  - `exams`와 `examVersion`을 출력합니다.
- 새 데이터 파일을 만들면 `index.html`에 script 태그를 순서대로 추가합니다.
- 문항을 바꿨으면 `bankVersions`(`gen.js`의 `META`, `gen3.js`) 또는 `examVersion`(`gen_ex.js`)을 올립니다.
- 셔플 시드가 고정되어 있어서, 원고를 바꾸지 않고 다시 만들면 지금 데이터와 똑같은 파일이 나옵니다.

권장 순서: **한 과목을 먼저 완성해서 확인받은 뒤** 같은 기준으로 나머지 과목에 적용합니다. 이번에는 자료이용법을 먼저 만들었습니다.

### 6-4. 검증 (헤드리스 Chrome)
```bash
CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
"$CHROME" --headless=new --disable-gpu --allow-file-access-from-files --dump-dom file:///…/test.html
"$CHROME" --headless=new --disable-gpu --allow-file-access-from-files --window-size=1280,800 --screenshot=out.png file:///…/test.html
```
- 테스트 페이지는 `index.html` 사본에 `<base href="file:///…/lis_study/">`와 실행할 스크립트(예: `pickSubject(1);pickView('quiz');`)를 넣어서 만듭니다. 선택자에 `#`이 들어가면 sed가 깨지므로 **Python으로 치환**합니다.
- 헤드리스 Chrome의 창은 500px보다 좁아지지 않습니다. 모바일(375px)은 375px 너비 iframe에 넣어서 확인합니다.
- 스크롤한 다음에 찍은 스크린샷은 비어 나올 수 있습니다. 스크롤 없이 찍거나 DOM 값으로 확인합니다.
- 확인할 것: 과목·주차마다 렌더링 수(fact, kv-table, mini-table), 퀴즈 풀이·초기화·오답만 보기, 예상문제 탭 전환, 스크롤 위치 복원, 콘솔 오류.

### 6-5. 배포
```bash
git add css/style.css index.html js/ tools/ SITE_GUIDE.md
git commit -m "…"
GIT_TERMINAL_PROMPT=0 git push origin main
```
GitHub Pages에는 1~2분 뒤에 반영됩니다.

---

## 7. 작업 요청 예시 (다음 학기용)

> 새 학기 교안 PDF(과목 4개, N~M주차)를 줄게. `SITE_GUIDE.md` 기준으로 같은 구조의 학습 사이트를 만들어줘. 한 과목 먼저 만들어서 보여주고, 확인하면 나머지 과목도 같은 기준으로 적용해줘. 퀴즈는 차시당 10문항, 기말 예상문제는 과목당 50문항이야.

# 🧪 알고리즘 랩 (Algorithm Lab) `v11`

> **2022 개정 교육과정 중학교 정보과 '알고리즘과 프로그래밍' 단원 실감형 웹앱**  
> 블록을 끌고, 슬라이더를 움직이며 알고리즘의 원리를 직접 체험하는 학생 참여형 학습 도구입니다.

---

## 📌 주요 특징

- **1인 1기기 맞춤**: 태블릿 가로(최소 1024×768) 및 노트북 최적화
- **간편한 로그인**: 번거로운 회원가입 없이 **학번 4자리(예: 1315) + 성명**만으로 바로 시작
- **체계적인 6단계 차시 흐름**: 학습 목표 ➔ 개념 카드 ➔ 탐구 활동 ➔ 형성평가 ➔ 이해도 신호등(🟢🟡🔴) ➔ 한 줄 성찰
- **실감형 차시별 탐구 활동**:
  - **1차시**: 🤖 격자 로봇 길 안내하기 (명령 블록 조립 + 단계별 장애물 회피 주행)
  - **2차시**: 🔀 조건 실험실 (온도·점수 슬라이더에 따른 순서도 실시간 분기 + 반복 루프)
  - **3차시**: 📦 변수 상자와 리스트 창고 (값 덮어쓰기 애니메이션 + 과일 리스트 정렬/추가/삭제)
  - **4차시**: 🚀 미로 탈출 블록 코딩 (순차·선택·반복 구조를 결합한 미로 탈출 자율 프로그램)
- **단원 마무리 종합 평가**: 5문항 종합 퀴즈 + 서술형 과제 + **오답 다시 풀기(Retry)** 지원
- **🤖 AI 서답형 실시간 채점 및 맞춤 피드백 보고서 (v11 신규)**:
  - 서답형/서술형 문항 제출 즉시 **AI 알고리즘 튜터**가 학생의 답안을 분석하여 개인별 피드백 보고서 카드 제공:
    1. 🎯 **성취수준 등급 및 별점**: 탁월(⭐⭐⭐⭐⭐) / 우수(⭐⭐⭐⭐) / 보통(⭐⭐⭐)
    2. 👏 **잘한 점 (칭찬과 격려)**: 학생이 논리적으로 잘 서술한 핵심 강점 칭찬
    3. 💡 **성장을 위한 조언 (보완점)**: 컴퓨팅 사고력 관점에서 더 보완할 점 구체적 제시
    4. 📝 **AI 튜터 한 줄 총평**: 종합적인 학습 응원 및 코멘트
    5. 📖 **교과서 모범 답안 및 채점 기준** 나란히 비교 열람
  - **이중화 AI 엔진 (`src/utils/aiFeedbackService.js`)**:
    - **Google Gemini 1.5/2.0 Flash API**: API 키 등록 시 초정밀 생성형 AI 첨삭 피드백 제공
    - **2022 개정 교육과정 내장 루브릭 AI**: API 키가 없거나 오프라인 환경에서도 100% 무중단 즉시 자동 피드백 제공
- **✍️ 별도 서술형 수행 과제 (`/#/essay`) & 🔍 은닉 타이핑 정직도 판정 엔진 (v10)**:
  - **문항 1**: 문제 분해와 일상 속 알고리즘 설계
  - **문항 2**: 순차·선택·반복 제어 구조 실생활 사례 분석
  - **문항 3**: 변수와 리스트의 차이점 및 대량 데이터 처리 효율성 논리적 서술
  - **학생 화면 복붙감지 비노출 (은닉 측정)**: 학생 화면에는 작성 편의를 위한 기본 글자 수만 표시되며, 복사·붙여넣기 감지 경고나 타수 통계는 일절 노출되지 않습니다.
  - **교사용 4대 정직도 분석 (백그라운드 측정)**:
    1. 📝 **적힌 글자 수**: 최종 제출된 글의 총 글자 수
    2. ⌨️ **직접 입력한 글자 수**: 클립보드 붙여넣기를 제외하고 순수하게 손으로 직접 타이핑한 글자 수
    3. ⚡ **타수 (키입력 횟수)**: 작성 중 발생한 유효 키 입력 이벤트 수
    4. 📋 **복사·붙여넣기 판정**: `onPaste` 이벤트를 가로채어 붙여넣은 글자 수 및 횟수 자동 감지
- **⚡ Supabase 클라우드 실시간 데이터베이스 (v09 기본 연동 완료)**:
  - 학생이 차시 학습, 단원평가, 서술형 과제, AI 피드백 결과를 작성·제출하는 즉시 Supabase의 `student_results` 테이블로 실시간 Upsert 동기화
  - 인터넷 불안정 시 학생 기기 내부(`LocalStorage`) 자동 보관 및 Google Sheets 보조 백업 유지
- **선생님 전용 결과 대시보드 (`/teacher`)**:
  - **비밀번호 보안 강화 (v10)**: 비밀번호 힌트 및 오류 메시지에서의 번호 노출을 완전 제거하고, 매 접속 시 엄격한 인증을 요구하여 학생들의 무단 접근을 원천 차단
  - **데이터 소스 동적 표시**: `⚡ Supabase 클라우드 실시간` / `☁️ 구글 시트 연동` / `💻 이 기기 로컬`
  - **Supabase & AI 설정 모달 지원**: 교사 대시보드에서 Project URL, Anon Key 및 Google Gemini API Key 입력 지원
  - **전체 학생 테이블**: 학번, 성명, 차시별 점수·성찰, 단원평가와 함께 **`서술형 정직도 (타수·복붙)`** 배지(`✍️ 직접 입력` vs `⚠️ 복붙 감지`) 실시간 조회
  - **학생별 상세 모달**: 서술형 1~3문항별로 적힌 글자 수, 직접 입력 글자 수, 타수, 복붙 상세 내역 및 **AI 튜터 채점 결과(등급, 칭찬, 조언)** 열람
  - **한글 엑셀 호환 CSV 다운로드**: 15개 서술형 분석 열(문항별 답변, 적힌글자, 직접입력, 타수, 복붙상세)을 포함하여 UTF-8 BOM CSV로 즉시 내보내기
  - **가상 학생 3명 데이터 생성(🧪)**: AI 채점 결과와 복붙 감지 사례가 포함된 시연 데이터 1클릭 생성
  - **학생 상세 모달**: 서술형 1~3문항별로 적힌 글자 수, 직접 입력 글자 수, 타수, 복붙 상세 내역을 카드형태로 정밀 분석
  - **한글 엑셀 호환 CSV 다운로드**: 15개 서술형 분석 열(문항별 답변, 적힌글자, 직접입력, 타수, 복붙상세)을 포함하여 UTF-8 BOM CSV로 즉시 내보내기
  - **가상 학생 3명 데이터 생성(🧪)**: 정상 직접 입력 사례(김민준)와 복붙 감지 사례(이서연)를 포함한 시연 데이터 1클릭 생성

---

## 📚 단원 및 차시 구성

| 차시 | 주제 | 핵심 탐구 활동 |
|:---:|---|---|
| **1차시** | 문제 분해와 알고리즘 | 명령 블록(앞으로, 좌회전, 우회전)으로 로봇 이동 시뮬레이션 |
| **2차시** | 순차·선택·반복 구조 | 슬라이더 조절로 순서도(Flowchart) 참/거짓 경로 실시간 하이라이트 |
| **3차시** | 변수와 리스트 | 단일 값을 덮어쓰는 변수 상자 & 여러 값을 순서대로 담는 리스트 창고 |
| **4차시** | 간단한 프로그램 만들기 | 제어 구조와 변수를 결합하여 미로를 탈출하는 블록 코딩 조립 및 주행 |
| **마무리** | 단원 종합 평가 | 객관식/OX/단답 5문항 + 일상 속 구조 적용 서술형 1문항 |
| **과제** | ✍️ 서술형 수행 과제 | 문제분해·제어구조·변수리스트 3대 핵심 성취기준 + 타이핑 정직도 판정 |

---

## ⚡ Supabase 클라우드 데이터베이스 설정

선생님의 Supabase 무료 프로젝트와 연결하면 학생 전체의 학습 결과와 서술형 타이핑 정직도 데이터가 실시간으로 수합됩니다.

### 1. 테이블 생성 SQL (Supabase SQL Editor에서 실행)

```sql
-- 학생 학습 결과 및 서술형 타이핑 정직도 테이블
CREATE TABLE IF NOT EXISTS public.student_results (
  student_key TEXT PRIMARY KEY,
  student_id TEXT NOT NULL,
  student_name TEXT NOT NULL,
  lesson_1 JSONB,
  lesson_2 JSONB,
  lesson_3 JSONB,
  lesson_4 JSONB,
  final_assessment JSONB,
  essay_assignments JSONB,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- RLS 익명 접근 허용 정책 (학생 간편 로그인 지원)
ALTER TABLE public.student_results ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Allow public read" ON public.student_results FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON public.student_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public update" ON public.student_results FOR UPDATE USING (true) WITH CHECK (true);
```

### 2. URL 및 Anon Key 설정 방법 (택 1)
- **방법 A (UI 간편 설정)**: 교사 대시보드(`/#/teacher`, 암호 `8688`) 접속 ➔ **[⚡ Supabase DB 연결 설정]** 버튼 클릭 ➔ URL과 Anon Key 입력 후 저장
- **방법 B (환경 변수 또는 코드)**: `.env` 또는 `src/config.js`에 `supabaseUrl`과 `supabaseAnonKey` 입력

---

## 🔒 선생님 전용 대시보드 접속 안내

- **접속 경로**: 
  - 시작 화면 하단의 **[🔒 선생님 결과 확인]** 버튼 클릭
  - 또는 좌측 사이드바 하단의 **[🔒 선생님 결과 확인]** 링크 클릭
  - URL 직접 접속: `/#/teacher`
- **관리자 비밀번호**: **`8688`**

---

## 💻 로컬 개발 및 빌드

```bash
# 의존성 설치
npm install

# 로컬 개발 서버 실행 (localhost:5173)
npm run dev

# 프로덕션 빌드 (Vercel 배포용 dist 생성)
npm run build
```

---

## 🛠️ 기술 스택

- **Frontend**: React 19, Vite, React Router DOM (HashRouter)
- **Cloud Database**: Supabase (`@supabase/supabase-js`, PostgreSQL REST/Realtime)
- **Drag & Drop**: `@dnd-kit/core`, `@dnd-kit/sortable`
- **Styling**: Pure CSS Design System (CSS Custom Properties)
- **Deployment**: GitHub (`Parkhorim/com-quiz2`), Vercel
- **Secondary Backup**: Serverless Google Apps Script Web App

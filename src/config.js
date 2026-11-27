/**
 * 알고리즘 랩 설정 파일
 */

export const config = {
  // 앱 배포 확인용 버전
  appVersion: 'v11',

  // Google Gemini API Key (선택 사항: 미설정 시 내장 교육 AI 엔진 작동)
  geminiApiKey:
    import.meta.env.VITE_GEMINI_API_KEY ||
    '',

  // Supabase 클라우드 데이터베이스 설정 (진행 결과 실시간 저장 및 교사 대시보드 조회)
  supabaseUrl:
    import.meta.env.VITE_SUPABASE_URL ||
    'https://dpnymlzysbixsgojsupe.supabase.co',
  supabaseAnonKey:
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_nccnEw374fhfcsEQ23B92w_h_ETXcD7',

  // 구글 Apps Script 웹 앱 배포 URL (데이터 수합 및 하위 호환)
  googleSheetUrl:
    import.meta.env.VITE_GOOGLE_SHEET_URL ||
    'https://script.google.com/macros/s/AKfycbxZ3jUm7l6wXvLRk8yLDA_pF84wdotZiS6C804X75inlrqd3Gbn_bYDqgfeLvRUR10lcw/exec',

  // 선생님의 실제 구글 스프레드시트 바로가기 URL
  spreadsheetViewUrl:
    import.meta.env.VITE_SPREADSHEET_VIEW_URL ||
    'https://sheets.google.com',
};

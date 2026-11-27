import { getSupabaseClient, isSupabaseConfigured } from './supabaseClient'

export const SUPABASE_SQL_SCHEMA = `-- 1. 학생 학습 결과 테이블 생성 (Supabase SQL Editor에서 실행)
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

-- 2. RLS 활성화 및 익명(공개) 읽기/쓰기 허용 정책
ALTER TABLE public.student_results ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Allow public read"
  ON public.student_results
  FOR SELECT
  USING (true);

CREATE POLICY "Allow public insert"
  ON public.student_results
  FOR INSERT
  WITH CHECK (true);

CREATE POLICY "Allow public update"
  ON public.student_results
  FOR UPDATE
  USING (true)
  WITH CHECK (true);`

/**
 * Sync student data to Supabase table 'student_results'
 */
export async function syncStudentToSupabase(studentData) {
  if (!studentData || !studentData.studentId || !studentData.name) {
    return false
  }

  const supabase = getSupabaseClient()
  if (!supabase) {
    // Supabase not configured yet
    return null
  }

  try {
    const row = {
      student_key: `${studentData.studentId}_${studentData.name}`,
      student_id: studentData.studentId,
      student_name: studentData.name,
      lesson_1: studentData.lessons?.[1] || null,
      lesson_2: studentData.lessons?.[2] || null,
      lesson_3: studentData.lessons?.[3] || null,
      lesson_4: studentData.lessons?.[4] || null,
      final_assessment: studentData.finalAssessment || null,
      essay_assignments: studentData.essayAssignments || null,
      updated_at: new Date().toISOString(),
    }

    const { error } = await supabase
      .from('student_results')
      .upsert(row, { onConflict: 'student_key' })

    if (error) {
      console.warn('Supabase sync warning:', error.message)
      return false
    }

    return true
  } catch (err) {
    console.warn('Supabase sync error:', err)
    return false
  }
}

/**
 * Fetch all students from Supabase
 */
export async function fetchStudentsFromSupabase() {
  const supabase = getSupabaseClient()
  if (!supabase) return null

  try {
    const { data, error } = await supabase
      .from('student_results')
      .select('*')
      .order('student_id', { ascending: true })

    if (error) {
      console.warn('Supabase fetch error:', error.message)
      return null
    }

    if (!Array.isArray(data)) return []

    return data.map((row) => ({
      studentId: row.student_id,
      name: row.student_name,
      lessons: {
        1: row.lesson_1 || {},
        2: row.lesson_2 || {},
        3: row.lesson_3 || {},
        4: row.lesson_4 || {},
      },
      finalAssessment: row.final_assessment,
      essayAssignments: row.essay_assignments,
      updatedAt: row.updated_at,
    }))
  } catch (err) {
    console.warn('Supabase fetch exception:', err)
    return null
  }
}

/**
 * Test Supabase connection
 */
export async function testSupabaseConnection() {
  if (!isSupabaseConfigured()) {
    return {
      success: false,
      message: 'Supabase URL 또는 Anon Key가 설정되지 않았습니다.',
    }
  }

  const supabase = getSupabaseClient()
  if (!supabase) {
    return {
      success: false,
      message: 'Supabase 클라이언트 생성에 실패했습니다. URL 형식을 확인해 주세요.',
    }
  }

  try {
    const { error } = await supabase
      .from('student_results')
      .select('student_key')
      .limit(1)

    if (error) {
      return {
        success: false,
        message: `Supabase 연결 에러: ${error.message} (테이블이 생성되었는지 확인해 주세요)`,
      }
    }

    return {
      success: true,
      message: 'Supabase 연결 성공! student_results 테이블과 정상 통신 중입니다.',
    }
  } catch (err) {
    return {
      success: false,
      message: `연결 실패: ${err.message || '네트워크 오류'}`,
    }
  }
}

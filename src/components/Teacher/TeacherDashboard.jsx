import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { getAllStudentsData, clearAllStudentsData, seedSampleData } from '../../utils/storage'
import { sendToGoogleSheet } from '../../utils/sheetService'
import {
  fetchStudentsFromSupabase,
  testSupabaseConnection,
  SUPABASE_SQL_SCHEMA
} from '../../utils/supabaseService'
import {
  getSupabaseCredentials,
  isSupabaseConfigured
} from '../../utils/supabaseClient'
import { getGeminiApiKey } from '../../utils/aiFeedbackService'
import { config } from '../../config'
import './TeacherDashboard.css'

const TEACHER_PIN = '8688'

export default function TeacherDashboard() {
  const navigate = useNavigate()
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [pinInput, setPinInput] = useState('')
  const [pinError, setPinError] = useState('')

  const [students, setStudents] = useState([])
  const [dataSource, setDataSource] = useState('local') // 'supabase' | 'sheet' | 'local'
  const [isLoading, setIsLoading] = useState(false)
  const [selectedStudent, setSelectedStudent] = useState(null)
  const [syncStatus, setSyncStatus] = useState(null)

  // Supabase & AI Settings Modal State
  const [showSupabaseModal, setShowSupabaseModal] = useState(false)
  const [supabaseUrlInput, setSupabaseUrlInput] = useState(getSupabaseCredentials().url)
  const [supabaseKeyInput, setSupabaseKeyInput] = useState(getSupabaseCredentials().key)
  const [geminiKeyInput, setGeminiKeyInput] = useState(getGeminiApiKey())
  const [supabaseTestMsg, setSupabaseTestMsg] = useState(null)
  const [isTestingSupabase, setIsTestingSupabase] = useState(false)
  const [copiedSql, setCopiedSql] = useState(false)

  // Direct spreadsheet view URL
  const [sheetViewUrl, setSheetViewUrl] = useState(
    localStorage.getItem('teacher_custom_sheet_url') || config.spreadsheetViewUrl || 'https://sheets.google.com'
  )

  // Load students data: tries Supabase first, then Google Sheet, falls back to LocalStorage
  const loadData = async () => {
    setIsLoading(true)
    let dataLoaded = false

    // 1. Try to fetch from Supabase
    try {
      const supabaseData = await fetchStudentsFromSupabase()
      if (Array.isArray(supabaseData) && supabaseData.length > 0) {
        setStudents(supabaseData)
        setDataSource('supabase')
        dataLoaded = true
      }
    } catch (err) {
      console.warn('Supabase fetch error:', err)
    }

    // 2. Try to fetch from Google Sheet Web App (doGet) if Supabase returned nothing
    if (!dataLoaded && config.googleSheetUrl) {
      try {
        const res = await fetch(config.googleSheetUrl, { method: 'GET' })
        if (res.ok) {
          const json = await res.json()
          if (json.result === 'success' && Array.isArray(json.data) && json.data.length > 0) {
            setStudents(json.data)
            setDataSource('sheet')
            dataLoaded = true
          }
        }
      } catch (err) {
        console.warn('Google Sheet fetch error:', err)
      }
    }

    // 3. Fallback to LocalStorage on this device
    if (!dataLoaded) {
      const list = getAllStudentsData()
      setStudents(list)
      setDataSource('local')
    }

    setIsLoading(false)
  }

  useEffect(() => {
    if (isAuthenticated) {
      loadData()
    }
  }, [isAuthenticated])

  // Authentication handler
  const handlePinSubmit = (e) => {
    e.preventDefault()
    if (pinInput.trim() === TEACHER_PIN) {
      sessionStorage.setItem('teacher_auth', TEACHER_PIN)
      setIsAuthenticated(true)
      setPinError('')
    } else {
      setPinError('비밀번호가 올바르지 않습니다. 다시 입력해 주세요.')
      setPinInput('')
    }
  }

  const handleLogout = () => {
    sessionStorage.removeItem('teacher_auth')
    setIsAuthenticated(false)
    navigate('/')
  }

  // Edit custom spreadsheet URL
  const handleEditSheetUrl = () => {
    const input = window.prompt(
      '선생님의 구글 스프레드시트 주소(URL)를 입력해 주세요:\n(예: https://docs.google.com/spreadsheets/d/시트ID/edit)',
      sheetViewUrl
    )
    if (input && input.trim()) {
      localStorage.setItem('teacher_custom_sheet_url', input.trim())
      setSheetViewUrl(input.trim())
      alert('스프레드시트 주소가 설정되었습니다!')
    }
  }

  // Supabase & AI Settings Modal actions
  const handleSaveSupabaseConfig = () => {
    localStorage.setItem('teacher_supabase_url', supabaseUrlInput.trim())
    localStorage.setItem('teacher_supabase_key', supabaseKeyInput.trim())
    localStorage.setItem('teacher_gemini_api_key', geminiKeyInput.trim())
    alert('Supabase 및 AI 설정이 저장되었습니다! 데이터를 다시 로드합니다.')
    loadData()
  }

  const handleTestSupabase = async () => {
    setIsTestingSupabase(true)
    setSupabaseTestMsg(null)
    localStorage.setItem('teacher_supabase_url', supabaseUrlInput.trim())
    localStorage.setItem('teacher_supabase_key', supabaseKeyInput.trim())
    const res = await testSupabaseConnection()
    setSupabaseTestMsg(res)
    setIsTestingSupabase(false)
    if (res.success) {
      loadData()
    }
  }

  const handleCopySql = () => {
    navigator.clipboard.writeText(SUPABASE_SQL_SCHEMA)
    setCopiedSql(true)
    setTimeout(() => setCopiedSql(false), 3000)
  }

  // Clear all data
  const handleClearAll = () => {
    if (window.confirm('이 기기에 저장된 모든 학생 기록을 초기화하시겠습니까?')) {
      clearAllStudentsData()
      loadData()
      alert('기록이 초기화되었습니다.')
    }
  }

  // Create sample student records for demonstration
  const handleSeedSamples = () => {
    seedSampleData()
    loadData()
    alert('가상 학생 3명(김민준, 이서연, 홍길동)의 학습 및 서술형 타이핑 정직도 데이터가 생성되었습니다!')
  }

  // Test Google Sheet connection
  const handleTestSync = async () => {
    setSyncStatus('sending')
    const success = await sendToGoogleSheet({
      type: 'lesson',
      studentId: '9999',
      name: '선생님테스트',
      lessonId: 1,
      quizScore: 100,
      understanding: 'green',
      reflection: '선생님 대시보드 연결 테스트 성공!',
    })

    if (success !== false) {
      setSyncStatus('success')
      setTimeout(() => {
        setSyncStatus(null)
        loadData()
      }, 2000)
    } else {
      setSyncStatus('fail')
      setTimeout(() => setSyncStatus(null), 4000)
    }
  }

  // Export to CSV (Excel compatible with UTF-8 BOM)
  const handleExportCSV = () => {
    if (students.length === 0) {
      alert('내보낼 학생 데이터가 없습니다.')
      return
    }

    const headers = [
      '학번',
      '성명',
      '1차시 점수',
      '1차시 이해도',
      '1차시 성찰',
      '2차시 점수',
      '2차시 이해도',
      '2차시 성찰',
      '3차시 점수',
      '3차시 이해도',
      '3차시 성찰',
      '4차시 점수',
      '4차시 이해도',
      '4차시 성찰',
      '단원평가 점수',
      '단원평가 서술형답변',
      '서술형1(문제분해)',
      '서술형1 적힌글자수',
      '서술형1 직접입력',
      '서술형1 타수',
      '서술형1 복붙여부',
      '서술형2(제어구조)',
      '서술형2 적힌글자수',
      '서술형2 직접입력',
      '서술형2 타수',
      '서술형2 복붙여부',
      '서술형3(변수·리스트)',
      '서술형3 적힌글자수',
      '서술형3 직접입력',
      '서술형3 타수',
      '서술형3 복붙여부',
    ]

    const getLightText = (level) => {
      if (level === 'green') return '🟢 잘 이해함'
      if (level === 'yellow') return '🟡 보통'
      if (level === 'red') return '🔴 어려움'
      return '-'
    }

    const rows = students.map((s) => {
      const l1 = s.lessons?.[1] || {}
      const l2 = s.lessons?.[2] || {}
      const l3 = s.lessons?.[3] || {}
      const l4 = s.lessons?.[4] || {}
      const final = s.finalAssessment || {}
      const essays = s.essayAssignments || {}
      const metrics = essays.metrics || {}

      const getMetricsCols = (qId) => {
        const text = essays[qId] || essays[`essay${qId}`] || ''
        const m = metrics[qId] || {}
        const total = m.totalChars !== undefined ? m.totalChars : text.length
        const typed = m.typedChars !== undefined ? m.typedChars : text.length
        const keys = m.keystrokes !== undefined ? m.keystrokes : text.length
        const isPaste = m.isPasted || (m.pasteCount > 0) || (m.pastedChars && m.pastedChars >= 10)
        const pasteStatus = isPaste
          ? `복붙감지(${m.pastedChars || 0}자/${m.pasteCount || 1}회)`
          : text.length > 0
          ? '정상직접입력(100%)'
          : '-'

        return [
          `"${text.replace(/"/g, '""')}"`,
          `${total}자`,
          `${typed}자`,
          `${keys}타`,
          `"${pasteStatus}"`,
        ]
      }

      return [
        s.studentId,
        `"${s.name}"`,
        l1.quizScore !== null && l1.quizScore !== undefined ? `${l1.quizScore}점` : '-',
        getLightText(l1.understanding),
        `"${(l1.reflection || '').replace(/"/g, '""')}"`,
        l2.quizScore !== null && l2.quizScore !== undefined ? `${l2.quizScore}점` : '-',
        getLightText(l2.understanding),
        `"${(l2.reflection || '').replace(/"/g, '""')}"`,
        l3.quizScore !== null && l3.quizScore !== undefined ? `${l3.quizScore}점` : '-',
        getLightText(l3.understanding),
        `"${(l3.reflection || '').replace(/"/g, '""')}"`,
        l4.quizScore !== null && l4.quizScore !== undefined ? `${l4.quizScore}점` : '-',
        getLightText(l4.understanding),
        `"${(l4.reflection || '').replace(/"/g, '""')}"`,
        final.score !== null && final.score !== undefined ? `${final.score}점` : '-',
        `"${(final.essayAnswer || '').replace(/"/g, '""')}"`,
        ...getMetricsCols(1),
        ...getMetricsCols(2),
        ...getMetricsCols(3),
      ]
    })

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map((r) => r.join(','))].join('\r\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `알고리즘랩_학생학습결과_${new Date().toISOString().slice(0, 10)}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // 1. Password Screen
  if (!isAuthenticated) {
    return (
      <div className="teacher-auth-screen animate-fade-in">
        <div className="card teacher-auth-card animate-scale-in">
          <div className="auth-lock-icon">🔒</div>
          <h1 className="auth-title">선생님 전용 결과 확인</h1>
          <p className="auth-desc">학습 결과 대시보드에 접근하려면 비밀번호를 입력해 주세요.</p>

          <form onSubmit={handlePinSubmit} className="auth-form">
            <input
              type="password"
              inputMode="numeric"
              maxLength={8}
              placeholder="비밀번호 4자리 입력"
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              className="form-input auth-pin-input"
              autoFocus
            />

            {pinError && <div className="auth-error-msg animate-fade-in">{pinError}</div>}

            <button type="submit" className="btn btn-primary btn-lg w-full">
              확인 ➔
            </button>
          </form>

          <button className="btn btn-ghost mt-md" onClick={() => navigate('/')}>
            ← 학생 화면으로 돌아가기
          </button>
        </div>
      </div>
    )
  }

  // 2. Dashboard Screen
  return (
    <div className="teacher-dashboard animate-fade-in">
      {/* Top Header */}
      <div className="td-header card">
        <div className="td-header-left">
          <span className="badge badge-accent">선생님 관리자 모드 · {config.appVersion}</span>
          <h1 className="td-title">🎓 학생 학습 결과 대시보드</h1>
          <p className="td-desc">
            학생들의 차시별 형성평가 점수, 이해도 신호등, 성찰 내용 및 단원평가 결과를 확인합니다.
          </p>
        </div>

        <div className="td-header-right">
          <div className="stat-pill">
            <span className="stat-label">조회된 학생 수</span>
            <span className="stat-num">{students.length}명</span>
          </div>

          <div className="stat-pill">
            <span className="stat-label">데이터 소스</span>
            <span className="stat-val font-bold text-primary">
              {dataSource === 'supabase'
                ? '⚡ Supabase 클라우드 실시간'
                : dataSource === 'sheet'
                ? '☁️ 구글 시트 연동'
                : '💻 이 기기 로컬'}
            </span>
          </div>

          <button className="btn btn-outline" onClick={handleLogout}>
            🚪 나가기
          </button>
        </div>
      </div>

      {/* Action Toolbar */}
      <div className="td-toolbar card">
        <div className="toolbar-left">
          {/* Supabase Config Button */}
          <button
            className={`btn ${isSupabaseConfigured() ? 'btn-outline' : 'btn-accent'}`}
            onClick={() => setShowSupabaseModal(true)}
          >
            ⚡ Supabase DB {isSupabaseConfigured() ? '연결됨 (설정)' : '연결 설정'}
          </button>

          {/* Direct Link to Google Spreadsheet */}
          <div className="sheet-open-group">
            <a
              href={sheetViewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn btn-outline btn-sheet-link"
            >
              📊 구글 시트 ↗
            </a>
            <button
              className="btn btn-ghost btn-sm"
              onClick={handleEditSheetUrl}
              title="내 구글 시트 주소 직접 입력"
            >
              ⚙️
            </button>
          </div>

          <button className="btn btn-primary" onClick={handleExportCSV} disabled={students.length === 0}>
            📥 엑셀(CSV) 다운로드
          </button>
          <button className="btn btn-outline" onClick={loadData} disabled={isLoading}>
            {isLoading ? '불러오는 중...' : '🔄 새로고침'}
          </button>
          <button className="btn btn-outline" onClick={handleTestSync} disabled={syncStatus === 'sending'}>
            🚀 구글 시트 테스트
          </button>

          {syncStatus === 'sending' && <span className="sync-msg text-info">전송 중...</span>}
          {syncStatus === 'success' && <span className="sync-msg text-success">✅ 시트 전송 성공!</span>}
          {syncStatus === 'fail' && <span className="sync-msg text-error">❌ 시트 전송 실패</span>}
        </div>

        <div className="toolbar-right">
          <button className="btn btn-outline" onClick={handleSeedSamples} title="테스트용 가상 학생 3명을 생성합니다">
            🧪 가상 학생 3명 생성
          </button>
          <button className="btn btn-ghost text-error" onClick={handleClearAll} disabled={students.length === 0}>
            🗑️ 기록 비우기
          </button>
        </div>
      </div>

      {/* Main Table */}
      <div className="td-table-card card">
        {students.length === 0 ? (
          <div className="td-empty-box">
            <span className="empty-icon">📂</span>
            <h3>현재 대시보드 표에 표시할 학생 데이터가 없습니다.</h3>
            <div className="empty-explanation">
              <p>💡 <strong>학생들이 제출한 결과는 어디에 있나요?</strong></p>
              <ul>
                <li>학생들이 각자의 태블릿에서 제출한 기록은 <strong>선생님의 구글 스프레드시트</strong>로 모이고 있습니다.</li>
                <li>위의 <strong>[📊 구글 스프레드시트 열기 ↗]</strong> 링크를 누르시면 학생 전원의 결과가 모인 시트가 새 창으로 바로 열립니다.</li>
                <li>대시보드 기능(표, 모달, 엑셀 다운로드)을 시험해 보시려면 아래 <strong>[🧪 가상 학생 3명 데이터 생성해보기]</strong> 버튼을 클릭해 보세요!</li>
              </ul>
            </div>
            <div className="empty-actions mt-md">
              <a
                href={sheetViewUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-accent btn-lg"
              >
                📊 구글 스프레드시트 확인하기 ↗
              </a>
              <button className="btn btn-primary btn-lg" onClick={handleSeedSamples}>
                🧪 가상 학생 3명 데이터 생성해보기
              </button>
            </div>
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="td-table">
              <thead>
                <tr>
                  <th>학번</th>
                  <th>성명</th>
                  <th>1차시 (문제 분해)</th>
                  <th>2차시 (제어 구조)</th>
                  <th>3차시 (변수·리스트)</th>
                  <th>4차시 (프로그램)</th>
                  <th>단원평가 점수</th>
                  <th>서술형 정직도 (타수·복붙)</th>
                  <th>상세</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s) => {
                  const l1 = s.lessons?.[1]
                  const l2 = s.lessons?.[2]
                  const l3 = s.lessons?.[3]
                  const l4 = s.lessons?.[4]
                  const final = s.finalAssessment

                  const renderLessonCell = (lessonData) => {
                    if (!lessonData || lessonData.quizScore === null || lessonData.quizScore === undefined) {
                      return <span className="text-muted">-</span>
                    }
                    const emoji =
                      lessonData.understanding === 'green'
                        ? '🟢'
                        : lessonData.understanding === 'yellow'
                        ? '🟡'
                        : lessonData.understanding === 'red'
                        ? '🔴'
                        : ''
                    return (
                      <div className="table-lesson-cell">
                        <span className="cell-score font-bold">{lessonData.quizScore}점</span>
                        <span className="cell-light" title={lessonData.understanding}>{emoji}</span>
                        {lessonData.reflection && (
                          <span className="cell-reflection-snippet" title={lessonData.reflection}>
                            "{lessonData.reflection.slice(0, 15)}..."
                          </span>
                        )}
                      </div>
                    )
                  }

                  const renderEssayBadge = () => {
                    const essays = s.essayAssignments || {}
                    const metrics = essays.metrics || {}
                    const hasAny = Boolean(essays[1] || essays[2] || essays[3] || essays.essay1)
                    if (!hasAny) {
                      if (final && final.essayAnswer) {
                        return (
                          <span className="essay-snippet" title={final.essayAnswer}>
                            단원평가: {final.essayAnswer.slice(0, 15)}...
                          </span>
                        )
                      }
                      return <span className="text-muted">-</span>
                    }

                    const anyPasted = [1, 2, 3].some((qId) => {
                      const m = metrics[qId]
                      return m && (m.isPasted || m.pasteCount > 0 || (m.pastedChars && m.pastedChars >= 10))
                    })

                    if (anyPasted) {
                      return (
                        <span className="badge badge-warning font-bold" title="서술형 작성 중 클립보드 붙여넣기가 감지되었습니다">
                          ⚠️ 복붙 감지
                        </span>
                      )
                    }

                    return (
                      <span className="badge badge-success font-bold" title="3문항 모두 학생 본인이 직접 타이핑하였습니다">
                        ✍️ 직접 입력
                      </span>
                    )
                  }

                  return (
                    <tr key={`${s.studentId}-${s.name}`}>
                      <td className="font-bold">{s.studentId}</td>
                      <td className="font-bold">{s.name}</td>
                      <td>{renderLessonCell(l1)}</td>
                      <td>{renderLessonCell(l2)}</td>
                      <td>{renderLessonCell(l3)}</td>
                      <td>{renderLessonCell(l4)}</td>
                      <td>
                        {final && final.score !== null && final.score !== undefined ? (
                          <span className="final-score-badge font-bold">{final.score}점</span>
                        ) : (
                          <span className="text-muted">-</span>
                        )}
                      </td>
                      <td>
                        {renderEssayBadge()}
                      </td>
                      <td>
                        <button
                          className="btn btn-sm btn-outline"
                          onClick={() => setSelectedStudent(s)}
                        >
                          보기
                        </button>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Student Detail Modal */}
      {selectedStudent && (
        <div className="modal-backdrop animate-fade-in" onClick={() => setSelectedStudent(null)}>
          <div className="card student-detail-modal animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>
                👤 [{selectedStudent.studentId}] {selectedStudent.name} 학생의 전체 기록
              </h2>
              <button className="modal-close-btn" onClick={() => setSelectedStudent(null)}>
                ✕
              </button>
            </div>

            <div className="modal-body">
              <div className="detail-section">
                <h3>📚 차시별 학습 내역</h3>
                <div className="detail-grid">
                  {[1, 2, 3, 4].map((id) => {
                    const l = selectedStudent.lessons?.[id]
                    return (
                      <div key={id} className="detail-lesson-box card">
                        <div className="detail-lesson-title font-bold">{id}차시</div>
                        {l && l.quizScore !== null && l.quizScore !== undefined ? (
                          <>
                            <div className="detail-row">
                              <span>점수:</span>
                              <strong>{l.quizScore}점</strong>
                            </div>
                            <div className="detail-row">
                              <span>이해도:</span>
                              <span>
                                {l.understanding === 'green'
                                  ? '🟢 잘 이해함'
                                  : l.understanding === 'yellow'
                                  ? '🟡 보통'
                                  : '🔴 어려움'}
                              </span>
                            </div>
                            <div className="detail-row-col">
                              <span>한 줄 성찰:</span>
                              <div className="reflection-quote">"{l.reflection || '(미작성)'}"</div>
                            </div>
                          </>
                        ) : (
                          <span className="text-muted">아직 완료하지 않음</span>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Essay Assignments (3 Questions) with Typing Analytics */}
              <div className="detail-section mt-md">
                <h3>✍️ 서술형 수행 과제 (3문항) 및 입력 정직도 분석</h3>
                {selectedStudent.essayAssignments && (selectedStudent.essayAssignments[1] || selectedStudent.essayAssignments.essay1) ? (
                  <div className="essay-detail-list">
                    {[
                      { id: 1, title: 'Q1. 문제 분해와 알고리즘 설계' },
                      { id: 2, title: 'Q2. 제어 구조(순차·선택·반복) 분석' },
                      { id: 3, title: 'Q3. 변수와 리스트의 차이점 및 필요성' },
                    ].map((item) => {
                      const ansText =
                        selectedStudent.essayAssignments[item.id] ||
                        selectedStudent.essayAssignments[`essay${item.id}`] ||
                        ''
                      const m = selectedStudent.essayAssignments.metrics?.[item.id] || {}
                      const total = m.totalChars !== undefined ? m.totalChars : ansText.length
                      const typed = m.typedChars !== undefined ? m.typedChars : ansText.length
                      const keys = m.keystrokes !== undefined ? m.keystrokes : ansText.length
                      const isPasted = m.isPasted || (m.pasteCount > 0) || (m.pastedChars && m.pastedChars >= 10)
                      const pastedChars = m.pastedChars || 0
                      const pasteCount = m.pasteCount || 0

                      return (
                        <div key={item.id} className="essay-detail-item card mt-xs">
                          <div className="essay-item-title-row">
                            <span className="essay-item-title font-bold">{item.title}</span>
                            {isPasted ? (
                              <span className="badge badge-warning font-bold">⚠️ 복사·붙여넣기 감지됨</span>
                            ) : (
                              <span className="badge badge-success font-bold">✅ 100% 직접 입력</span>
                            )}
                          </div>

                          {/* Typing Analytics Strip */}
                          <div className="essay-metrics-strip">
                            <div className="metric-chip">
                              <span className="chip-label">📝 적힌 글자 수</span>
                              <span className="chip-val">{total}자</span>
                            </div>
                            <div className="metric-chip">
                              <span className="chip-label">⌨️ 직접 입력</span>
                              <span className="chip-val">{typed}자</span>
                            </div>
                            <div className="metric-chip">
                              <span className="chip-label">⚡ 타수 (키입력)</span>
                              <span className="chip-val">{keys}타</span>
                            </div>
                            <div className={`metric-chip ${isPasted ? 'chip-alert' : 'chip-clean'}`}>
                              <span className="chip-label">📋 복붙 판정</span>
                              <span className="chip-val">
                                {isPasted
                                  ? `⚠️ 붙여넣기 ${pastedChars}자 (${pasteCount}회)`
                                  : '✅ 직접 타이핑'}
                              </span>
                            </div>
                          </div>

                          <div className="essay-item-body mt-xs">
                            {ansText || '(미작성)'}
                          </div>

                          {/* AI Feedback for Teacher */}
                          {selectedStudent.essayAssignments.aiFeedback?.[item.id] && (
                            <div className="essay-teacher-ai-card mt-xs">
                              <div className="ai-teacher-title font-bold">
                                🤖 AI 튜터 채점 결과: <span className="badge badge-accent">{selectedStudent.essayAssignments.aiFeedback[item.id].scoreLevel}</span> ({'⭐'.repeat(selectedStudent.essayAssignments.aiFeedback[item.id].scoreStars || 4)})
                              </div>
                              <div className="ai-teacher-content">
                                <p className="text-success"><strong>👏 칭찬:</strong> {selectedStudent.essayAssignments.aiFeedback[item.id].praise}</p>
                                <p className="text-primary mt-xxs"><strong>💡 조언:</strong> {selectedStudent.essayAssignments.aiFeedback[item.id].improvement}</p>
                              </div>
                            </div>
                          )}
                        </div>
                      )
                    })}
                  </div>
                ) : (
                  <p className="text-muted">아직 서술형 과제를 제출하지 않았습니다.</p>
                )}
              </div>

              {/* Final Assessment Detail */}
              <div className="detail-section mt-md">
                <h3>🏆 단원 마무리 평가</h3>
                {selectedStudent.finalAssessment ? (
                  <div className="final-detail-box card">
                    <div className="detail-row">
                      <span>종합 평가 점수:</span>
                      <strong className="text-primary font-bold">
                        {selectedStudent.finalAssessment.score}점
                      </strong>
                    </div>

                    <div className="detail-row-col mt-sm">
                      <div className="essay-item-title-row">
                        <span className="font-bold">단원평가 서술형 답변:</span>
                        {selectedStudent.finalAssessment.essayMetrics?.isPasted ? (
                          <span className="badge badge-warning font-bold">⚠️ 붙여넣기 감지</span>
                        ) : selectedStudent.finalAssessment.essayMetrics ? (
                          <span className="badge badge-success font-bold">✅ 직접 입력</span>
                        ) : null}
                      </div>

                      {selectedStudent.finalAssessment.essayMetrics && (
                        <div className="essay-metrics-strip mt-xs">
                          <div className="metric-chip">
                            <span className="chip-label">📝 적힌 글자</span>
                            <span className="chip-val">{selectedStudent.finalAssessment.essayMetrics.totalChars}자</span>
                          </div>
                          <div className="metric-chip">
                            <span className="chip-label">⌨️ 직접 입력</span>
                            <span className="chip-val">{selectedStudent.finalAssessment.essayMetrics.typedChars}자</span>
                          </div>
                          <div className="metric-chip">
                            <span className="chip-label">⚡ 타수</span>
                            <span className="chip-val">{selectedStudent.finalAssessment.essayMetrics.keystrokes}타</span>
                          </div>
                        </div>
                      )}

                      <div className="essay-full-text mt-xs">
                        {selectedStudent.finalAssessment.essayAnswer || '(미작성)'}
                      </div>
                    </div>
                  </div>
                ) : (
                  <p className="text-muted">아직 단원 마무리를 완료하지 않았습니다.</p>
                )}
              </div>
            </div>

            <div className="modal-footer">
              <button className="btn btn-primary" onClick={() => setSelectedStudent(null)}>
                닫기
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Supabase Settings Modal */}
      {showSupabaseModal && (
        <div className="modal-backdrop animate-fade-in" onClick={() => setShowSupabaseModal(false)}>
          <div className="card supabase-settings-modal animate-scale-in" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>⚡ Supabase 클라우드 데이터베이스 설정</h2>
              <button className="modal-close-btn" onClick={() => setShowSupabaseModal(false)}>✕</button>
            </div>

            <div className="modal-body">
              <p className="modal-desc">
                선생님의 Supabase 프로젝트와 연동하면 학생들의 학습 결과가 실시간으로 안전하게 클라우드 DB에 동기화됩니다.
              </p>

              <div className="form-group mt-sm">
                <label className="font-bold">1. Supabase Project URL</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="https://your-project.supabase.co"
                  value={supabaseUrlInput}
                  onChange={(e) => setSupabaseUrlInput(e.target.value)}
                />
              </div>

              <div className="form-group mt-sm">
                <label className="font-bold">2. Supabase Anon Public Key</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
                  value={supabaseKeyInput}
                  onChange={(e) => setSupabaseKeyInput(e.target.value)}
                />
              </div>

              <div className="form-group mt-sm">
                <label className="font-bold">3. Google Gemini API Key (선택 사항)</label>
                <input
                  type="password"
                  className="form-input"
                  placeholder="AIzaSy... (미입력 시에도 내장 교육과정 AI 루브릭 엔진으로 즉시 자동 채점)"
                  value={geminiKeyInput}
                  onChange={(e) => setGeminiKeyInput(e.target.value)}
                />
                <span className="text-muted" style={{ fontSize: '12px' }}>
                  💡 Google Gemini API 키를 입력하시면 초정밀 맞춤형 AI 첨삭 피드백이 제공됩니다. (미입력 시 내장 교육 AI 엔진 작동)
                </span>
              </div>

              {supabaseTestMsg && (
                <div className={`supabase-test-feedback animate-fade-in mt-sm ${supabaseTestMsg.success ? 'feedback-success' : 'feedback-error'}`}>
                  {supabaseTestMsg.message}
                </div>
              )}

              <div className="sql-guide-box mt-md">
                <div className="sql-guide-header">
                  <span className="font-bold">4. Supabase 테이블 생성 SQL</span>
                  <button className="btn btn-sm btn-outline" onClick={handleCopySql}>
                    {copiedSql ? '✅ 복사 완료!' : '📋 SQL 복사하기'}
                  </button>
                </div>
                <p className="sql-guide-hint">
                  Supabase 대시보드의 <strong>SQL Editor</strong>에 붙여넣고 [Run]을 누르면 필요한 테이블(`student_results`)이 자동으로 생성됩니다.
                </p>
                <pre className="sql-code-block">{SUPABASE_SQL_SCHEMA}</pre>
              </div>
            </div>

            <div className="modal-footer">
              <button
                className="btn btn-outline"
                onClick={handleTestSupabase}
                disabled={isTestingSupabase}
              >
                {isTestingSupabase ? '테스트 중...' : '🔍 연결 테스트'}
              </button>
              <button
                className="btn btn-primary"
                onClick={() => {
                  handleSaveSupabaseConfig()
                  setShowSupabaseModal(false)
                }}
              >
                💾 설정 저장하고 닫기
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

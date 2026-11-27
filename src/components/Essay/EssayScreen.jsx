import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { essayQuestions } from '../../data/essayQuestions'
import { saveEssayAssignments, getStudentData, getSession } from '../../utils/storage'
import { sendToGoogleSheet } from '../../utils/sheetService'
import { getAiFeedbackForEssay } from '../../utils/aiFeedbackService'
import './EssayScreen.css'

export default function EssayScreen() {
  const navigate = useNavigate()
  const session = getSession()
  const studentData = getStudentData()

  // Initial answers from storage if previously saved
  const initialSaved = studentData.essayAssignments || {}
  const initialMetrics = initialSaved.metrics || {}
  const initialAiFeedback = initialSaved.aiFeedback || {}

  const [activeTab, setActiveTab] = useState(1) // 1, 2, 3
  const [answers, setAnswers] = useState({
    1: initialSaved[1] || '',
    2: initialSaved[2] || '',
    3: initialSaved[3] || '',
  })
  const [metrics, setMetrics] = useState({
    1: initialMetrics[1] || { keystrokes: 0, pasteCount: 0, pastedChars: 0 },
    2: initialMetrics[2] || { keystrokes: 0, pasteCount: 0, pastedChars: 0 },
    3: initialMetrics[3] || { keystrokes: 0, pasteCount: 0, pastedChars: 0 },
  })
  const [aiFeedback, setAiFeedback] = useState(initialAiFeedback)
  const [isEvaluatingAi, setIsEvaluatingAi] = useState(false)
  const [isSubmitted, setIsSubmitted] = useState(Boolean(initialSaved.completedAt))
  const [showSample, setShowSample] = useState(Boolean(initialSaved.completedAt))

  const currentQ = essayQuestions.find((q) => q.id === activeTab)

  const handleAnswerChange = (val) => {
    setAnswers((prev) => ({ ...prev, [activeTab]: val }))
  }

  // Keystroke / Typing tracking
  const handleKeyDown = (e) => {
    const nonTyping = [
      'Shift', 'Control', 'Alt', 'Meta', 'CapsLock',
      'Tab', 'Escape', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'
    ]
    if (!nonTyping.includes(e.key)) {
      setMetrics((prev) => ({
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          keystrokes: (prev[activeTab]?.keystrokes || 0) + 1,
        },
      }))
    }
  }

  // Paste tracking
  const handlePaste = (e) => {
    const pasted = e.clipboardData?.getData('text') || ''
    const pLen = pasted.length
    if (pLen > 0) {
      setMetrics((prev) => ({
        ...prev,
        [activeTab]: {
          ...prev[activeTab],
          pasteCount: (prev[activeTab]?.pasteCount || 0) + 1,
          pastedChars: (prev[activeTab]?.pastedChars || 0) + pLen,
        },
      }))
    }
  }

  const getCompiledMetrics = (qId) => {
    const text = answers[qId] || ''
    const m = metrics[qId] || { keystrokes: 0, pasteCount: 0, pastedChars: 0 }
    const totalChars = text.length
    const effectivePastedChars = Math.min(totalChars, m.pastedChars || 0)
    const typedChars = Math.max(0, totalChars - effectivePastedChars)
    const keystrokes = Math.max(m.keystrokes || 0, typedChars)
    const pasteCount = m.pasteCount || 0
    const isPasted = pasteCount > 0 || effectivePastedChars > 0
    const pasteRatio = totalChars > 0 ? Math.min(100, Math.round((effectivePastedChars / totalChars) * 100)) : 0

    return {
      totalChars,
      typedChars,
      keystrokes,
      pasteCount,
      pastedChars: effectivePastedChars,
      isPasted,
      pasteRatio,
    }
  }

  const handleNext = () => {
    if (activeTab < 3) {
      setActiveTab((prev) => prev + 1)
    }
  }

  const handlePrev = () => {
    if (activeTab > 1) {
      setActiveTab((prev) => prev - 1)
    }
  }

  const isAllAnswered =
    answers[1].trim().length >= 10 &&
    answers[2].trim().length >= 10 &&
    answers[3].trim().length >= 10

  const handleSubmit = async () => {
    if (!isAllAnswered) {
      alert('모든 문항을 최소 10자 이상 성실히 작성해 주세요.')
      return
    }

    setIsEvaluatingAi(true)

    const compiledMetrics = {
      1: getCompiledMetrics(1),
      2: getCompiledMetrics(2),
      3: getCompiledMetrics(3),
    }

    // Generate AI Feedback for all 3 questions
    const q1Data = essayQuestions.find((q) => q.id === 1)
    const q2Data = essayQuestions.find((q) => q.id === 2)
    const q3Data = essayQuestions.find((q) => q.id === 3)

    const [fb1, fb2, fb3] = await Promise.all([
      getAiFeedbackForEssay(1, q1Data, answers[1]),
      getAiFeedbackForEssay(2, q2Data, answers[2]),
      getAiFeedbackForEssay(3, q3Data, answers[3]),
    ])

    const feedbackMap = { 1: fb1, 2: fb2, 3: fb3 }
    setAiFeedback(feedbackMap)

    // 1. Save to local storage (auto syncs to Supabase including AI feedback)
    saveEssayAssignments({
      1: answers[1],
      2: answers[2],
      3: answers[3],
      metrics: compiledMetrics,
      aiFeedback: feedbackMap,
    })

    // 2. Background sync to Google Sheet (for secondary backup)
    if (session) {
      sendToGoogleSheet({
        type: 'essay_assignments',
        studentId: session.studentId,
        name: session.name,
        essay1: answers[1],
        essay2: answers[2],
        essay3: answers[3],
        metrics: JSON.stringify(compiledMetrics),
        aiFeedback: JSON.stringify(feedbackMap),
      })
    }

    setIsEvaluatingAi(false)
    setIsSubmitted(true)
    setShowSample(true)
  }

  return (
    <div className="essay-screen animate-fade-in">
      {/* Header */}
      <div className="essay-header-card card">
        <div className="essay-header-left">
          <span className="badge badge-accent">컴퓨팅 사고력 서술형 평가</span>
          <h1 className="essay-main-title">✍️ 단원 핵심 역량 서술형 과제</h1>
          <p className="essay-main-desc">
            '알고리즘과 프로그래밍' 단원에서 배운 핵심 개념을 일상생활의 문제와 스마트 기기에 적용하여 서술해 보세요.
          </p>
        </div>

        {isSubmitted && (
          <div className="essay-submitted-tag animate-scale-in">
            ✅ 과제 제출 완료
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="essay-nav-tabs">
        {essayQuestions.map((q) => {
          const isDone = answers[q.id]?.trim().length >= 10
          return (
            <button
              key={q.id}
              className={`essay-tab-btn ${activeTab === q.id ? 'active' : ''}`}
              onClick={() => setActiveTab(q.id)}
            >
              <span className="tab-icon">{q.icon}</span>
              <span className="tab-text">{q.category}</span>
              {isDone && <span className="tab-check">✓</span>}
            </button>
          )
        })}
      </div>

      {/* Main Question Body */}
      <div className="essay-content-card card animate-fade-in" key={currentQ.id}>
        <div className="q-title-row">
          <span className="q-badge">{currentQ.icon} 문항 {currentQ.id}</span>
          <h2 className="q-title-text">{currentQ.title}</h2>
        </div>

        <div className="q-prompt-box">
          <p className="q-prompt-text">{currentQ.question}</p>
        </div>

        <div className="q-guide-box">
          <div className="q-guide-content">
            {currentQ.guide.split('\n').map((line, idx) => (
              <p key={idx}>{line}</p>
            ))}
          </div>
        </div>

        {/* Textarea Input */}
        <div className="essay-textarea-wrapper">
          <label className="textarea-label">내 생각 작성하기:</label>
          <textarea
            className="essay-input-area"
            rows={7}
            placeholder="여기에 서술형 답변을 논리적이고 자세하게 작성해 주세요. (최소 10자 이상)"
            value={answers[activeTab]}
            onChange={(e) => handleAnswerChange(e.target.value)}
            onKeyDown={handleKeyDown}
            onPaste={handlePaste}
          />
          <div className="textarea-footer">
            <span className="char-count">
              현재 작성 글자 수: <strong>{answers[activeTab].length}</strong>자
              {answers[activeTab].trim().length < 10 && (
                <span className="char-warning"> (최소 10자 이상 작성 필요)</span>
              )}
            </span>
          </div>
        </div>

        {/* AI Evaluating Loading Card */}
        {isEvaluatingAi && (
          <div className="ai-evaluating-card card animate-scale-in">
            <div className="ai-loading-header">
              <span className="ai-pulse-robot animate-bounce">🤖</span>
              <div className="ai-loading-text-group">
                <h3 className="ai-loading-title">AI 알고리즘 튜터가 답변을 정밀 분석하고 있어요...</h3>
                <p className="ai-loading-desc">
                  컴퓨팅 사고력과 교육과정 성취기준에 맞추어 맞춤 칭찬과 보완 피드백을 작성 중입니다.
                </p>
              </div>
            </div>
            <div className="ai-progress-track">
              <div className="ai-progress-bar-active"></div>
            </div>
          </div>
        )}

        {/* AI Feedback Report (Revealed upon submit) */}
        {!isEvaluatingAi && showSample && aiFeedback && aiFeedback[activeTab] && (
          <div className="ai-feedback-report card animate-fade-in">
            <div className="ai-report-header">
              <div className="ai-badge-group">
                <span className="badge badge-accent font-bold">🤖 AI 튜터 맞춤 피드백</span>
                <span className={`badge ${aiFeedback[activeTab].badgeColor === 'green' ? 'badge-success' : 'badge-warning'} font-bold`}>
                  {aiFeedback[activeTab].scoreLevel} ({'⭐'.repeat(aiFeedback[activeTab].scoreStars || 4)})
                </span>
              </div>
              <span className="ai-source-tag">
                {aiFeedback[activeTab].source === 'gemini' ? '✨ Gemini AI 분석' : '🧠 정보과 교육과정 AI 채점'}
              </span>
            </div>

            <div className="ai-feedback-grid">
              <div className="ai-feedback-box praise-box">
                <div className="box-title font-bold text-success">👏 잘한 점 (칭찬과 격려)</div>
                <p className="box-desc">{aiFeedback[activeTab].praise}</p>
              </div>

              <div className="ai-feedback-box improve-box">
                <div className="box-title font-bold text-primary">💡 한 단계 더 성장하기 위한 조언</div>
                <p className="box-desc">{aiFeedback[activeTab].improvement}</p>
              </div>
            </div>

            <div className="ai-summary-bar">
              <span className="font-bold">📝 튜터의 총평:</span> {aiFeedback[activeTab].summary}
            </div>
          </div>
        )}

        {/* Sample Answer Box (Revealed upon submit or toggle) */}
        {!isEvaluatingAi && showSample && (
          <div className="sample-answer-box animate-fade-in">
            <div className="sample-header">
              <span className="sample-badge">💡 교과서 모범 예시 답안 및 채점 기준</span>
            </div>
            <div className="sample-content">
              {currentQ.sampleAnswer.split('\n').map((line, idx) => (
                <p key={idx}>{line}</p>
              ))}
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="essay-bottom-actions">
          <div className="left-step-buttons">
            <button
              className="btn btn-outline"
              onClick={handlePrev}
              disabled={activeTab === 1}
            >
              ← 이전 문항
            </button>
            <button
              className="btn btn-outline"
              onClick={handleNext}
              disabled={activeTab === 3}
            >
              다음 문항 →
            </button>
          </div>

          <div className="right-submit-buttons">
            <button
              className={`btn btn-lg ${isAllAnswered ? 'btn-accent' : 'btn-primary'}`}
              onClick={handleSubmit}
            >
              {isSubmitted ? '🔄 수정하여 다시 제출하기' : '🚀 3문항 전체 최종 제출하기'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

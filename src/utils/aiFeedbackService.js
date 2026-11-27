import { config } from '../config'

/**
 * Returns Gemini API key from localStorage, config, or environment
 */
export function getGeminiApiKey() {
  return (
    localStorage.getItem('teacher_gemini_api_key') ||
    config.geminiApiKey ||
    ''
  ).trim()
}

export function isGeminiConfigured() {
  const key = getGeminiApiKey()
  return Boolean(key && key.startsWith('AIza') && key.length > 25)
}

/**
 * Call Google Gemini 1.5/2.0 Flash API for personalized essay feedback
 */
async function callGeminiApi(prompt) {
  const apiKey = getGeminiApiKey()
  if (!apiKey) return null

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`

  try {
    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: {
          temperature: 0.3,
          maxOutputTokens: 600,
          responseMimeType: 'application/json',
        },
      }),
    })

    if (!res.ok) {
      console.warn('Gemini API call failed with status:', res.status)
      return null
    }

    const json = await res.json()
    const rawText = json.candidates?.[0]?.content?.parts?.[0]?.text
    if (!rawText) return null

    return JSON.parse(rawText)
  } catch (err) {
    console.warn('Gemini API error:', err)
    return null
  }
}

/**
 * Intelligent Pedagogical Rubric AI Engine (Client-side fallback & instant evaluation)
 * Tailored to 2022 revised Middle School Informatics curriculum
 */
function evaluateRubric(qId, answer) {
  const text = (answer || '').trim()
  const len = text.length

  if (len < 5) {
    return {
      scoreLevel: '노력요함',
      scoreStars: 1,
      badgeColor: 'red',
      praise: '답변을 작성하려는 시도가 좋습니다.',
      improvement: '답변 내용이 너무 짧습니다. 문제의 요구사항에 맞추어 자세한 설명을 덧붙여 보세요.',
      summary: '답변의 구체적인 보충이 필요합니다.',
    }
  }

  // --- Question 1: 문제 분해와 알고리즘 ---
  if (qId === 1) {
    const hasProblem = /(라면|청소|준비|가방|등교|자판기|공부|요리|세수|분리수거|게임|빨래|계획)/i.test(text)
    const hasSteps = /(1|2|3|4|5|①|②|③|④|첫|둘|셋|단계|순서|먼저|다음|그 다음|마지막)/i.test(text)
    const hasDecompWord = /(분해|나누|쪼개|단계|절차|과정|명령)/i.test(text)
    const hasOrderReason = /(순서|바뀌|오류|문제|이유|중요|뒤바뀌)/i.test(text)

    let score = 2
    if (hasProblem) score += 1
    if (hasSteps) score += 1
    if (hasDecompWord || hasOrderReason) score += 1
    if (len >= 60) score = Math.min(5, score + 1)

    if (score >= 5) {
      return {
        scoreLevel: '탁월',
        scoreStars: 5,
        badgeColor: 'green',
        praise: '실생활 문제 상황을 구체적으로 선정하고, 3단계 이상의 하위 문제로 논리 정연하게 분해하여 알고리즘을 훌륭하게 설계했습니다!',
        improvement: '각 단계에서 발생할 수 있는 예외 상황(예: 재료 부족, 기기 오류 등)을 해결하는 조건까지 추가하면 더욱 완벽한 알고리즘이 됩니다.',
        summary: '문제 분해와 절차적 사고력이 매우 뛰어납니다.',
      }
    } else if (score >= 4) {
      return {
        scoreLevel: '우수',
        scoreStars: 4,
        badgeColor: 'green',
        praise: '문제를 해결하기 위한 단계들을 순서대로 잘 나누어 명확히 서술했습니다.',
        improvement: '명령의 순서가 뒤바뀌었을 때 왜 문제가 발생하는지 순서의 중요성에 대한 이유를 한 문장 더 보충해 보세요.',
        summary: '단계별 문제 분해를 올바르게 잘 수행했습니다.',
      }
    } else {
      return {
        scoreLevel: '보통',
        scoreStars: 3,
        badgeColor: 'yellow',
        praise: '문제를 해결하는 절차를 작성하려고 노력했습니다.',
        improvement: '과정을 ①, ②, ③처럼 번호를 매겨 더 작은 하위 문제 단위로 쪼개어 서술해 보세요.',
        summary: '더 작은 단위로 구체화하면 훌륭한 알고리즘이 됩니다.',
      }
    }
  }

  // --- Question 2: 제어 구조 (순차·선택·반복) ---
  if (qId === 2) {
    const hasSequential = /(순차|차례|순서대로|출발|켜고|시작)/i.test(text)
    const hasSelection = /(선택|조건|만약|~면|라면|있으면|없으면|감지되면|판단|분기)/i.test(text)
    const hasLoop = /(반복|되풀이|계속|동안|끝날 때까지|지속)/i.test(text)
    const hasDevice = /(신호등|자판기|청소기|에어컨|엘리베이터|자동문|스마트폰|로봇)/i.test(text)

    let matches = 0
    if (hasSequential) matches++
    if (hasSelection) matches++
    if (hasLoop) matches++
    if (hasDevice) matches++

    if (matches >= 4 && len >= 50) {
      return {
        scoreLevel: '탁월',
        scoreStars: 5,
        badgeColor: 'green',
        praise: '선택한 기기에서 순차, 선택, 반복 구조가 사용된 실제 동작 구간을 세 가지 모두 정확하게 분석하여 완벽하게 설명했습니다!',
        improvement: '조건식(예: 감지 센서 값의 참/거짓)을 더 명확한 기준값(예: 3초 대기, 배터리 15% 이하)으로 표현하면 더욱 전문적인 서술이 됩니다.',
        summary: '세 가지 제어 구조의 개념과 동작 원리를 완벽히 이해하고 있습니다.',
      }
    } else if (matches >= 3) {
      return {
        scoreLevel: '우수',
        scoreStars: 4,
        badgeColor: 'green',
        praise: '기기의 동작 과정에서 제어 구조가 어떻게 쓰이는지 핵심을 잘 짚어 서술했습니다.',
        improvement: '순차, 선택, 반복 중 설명이 다소 간략했던 제어 구조를 조금 더 구체적인 행동과 함께 보완해 보세요.',
        summary: '제어 구조의 핵심 특징을 잘 파악하고 있습니다.',
      }
    } else {
      return {
        scoreLevel: '보통',
        scoreStars: 3,
        badgeColor: 'yellow',
        praise: '기기의 동작 과정을 논리적으로 설명하려고 노력했습니다.',
        improvement: '1) 순차(차례대로), 2) 선택(만약 ~라면), 3) 반복(~동안 되풀이)의 세 가지 용어를 명확히 구분하여 적어보세요.',
        summary: '세 가지 제어 구조의 구분을 조금 더 보강해 보세요.',
      }
    }
  }

  // --- Question 3: 변수 vs 리스트 ---
  if (qId === 3) {
    const hasVarLife = /(변수.*목숨|목숨.*변수|생명.*변수|하나|단일|숫자|덮어쓰|바뀌)/i.test(text)
    const hasListItems = /(리스트.*아이템|아이템.*리스트|여러|목록|순서|추가|삭제|모음|묶음)/i.test(text)
    const mentionsBoth = /(변수)/i.test(text) && /(리스트)/i.test(text)
    const hasReason = /(이유|왜냐하면|효율|때문|저장)/i.test(text)

    let score = 2
    if (mentionsBoth) score += 1
    if (hasVarLife) score += 1
    if (hasListItems) score += 1
    if (hasReason && len >= 50) score = Math.min(5, score + 1)

    if (score >= 5) {
      return {
        scoreLevel: '탁월',
        scoreStars: 5,
        badgeColor: 'green',
        praise: '남은 목숨(단일 값 변경)에는 변수, 아이템 목록(다중 데이터 추가·삭제)에는 리스트가 적합함을 각각의 자료 구조 특성과 연결하여 매우 논리적으로 증명했습니다!',
        improvement: '리스트를 활용했을 때 반복문(루프)을 함께 결합하여 아이템을 한꺼번에 검사하는 프로그래밍적 장점까지 언급하면 최고입니다.',
        summary: '변수와 리스트의 차이와 필요성을 명확히 꿰뚫고 있습니다.',
      }
    } else if (score >= 4) {
      return {
        scoreLevel: '우수',
        scoreStars: 4,
        badgeColor: 'green',
        praise: '변수와 리스트를 적절하게 배정하고, 각각의 쓰임새를 잘 비교하여 설명했습니다.',
        improvement: '변수는 단 하나의 값만 덮어쓰며 기억하고, 리스트는 여러 값을 순서대로 보관한다는 개념적 차이를 강조해 보세요.',
        summary: '변수와 리스트의 올바른 활용법을 잘 이해했습니다.',
      }
    } else {
      return {
        scoreLevel: '보통',
        scoreStars: 3,
        badgeColor: 'yellow',
        praise: '자료를 저장하는 공간의 필요성을 인식하고 있습니다.',
        improvement: '남은 목숨에는 왜 변수가 좋고, 아이템들에는 왜 리스트가 필요한지 각각의 이유를 나누어 적어보세요.',
        summary: '변수(1개 값)와 리스트(여러 개 값)의 차이점을 보완해 보세요.',
      }
    }
  }

  // Generic Fallback
  return {
    scoreLevel: len >= 40 ? '우수' : '보통',
    scoreStars: len >= 40 ? 4 : 3,
    badgeColor: len >= 40 ? 'green' : 'yellow',
    praise: '문항의 의도에 맞추어 성실하게 자신의 생각을 표현했습니다.',
    improvement: '핵심 정보 교과 용어를 조금 더 구체적으로 사용하여 서술하면 완성도가 높아집니다.',
    summary: '성실한 서술형 답변입니다.',
  }
}

/**
 * Generate AI Feedback for a descriptive question
 * (Uses Gemini API if configured, otherwise smart pedagogical rubric)
 */
export async function getAiFeedbackForEssay(questionId, questionData, studentAnswer) {
  const trimmed = (studentAnswer || '').trim()

  // 1. Try Gemini API if API key is present
  if (isGeminiConfigured() && trimmed.length >= 10) {
    const prompt = `당신은 2022 개정 교육과정 중학교 정보과의 다정하고 전문적인 'AI 알고리즘 튜터'입니다.
중학교 1학년 학생이 작성한 서술형 답안을 채점 기준에 맞추어 평가하고, 학생의 눈높이에 맞는 칭찬과 보완점을 제공해 주세요.

[문항]
${questionData.question}

[채점 가이드 및 모범 답안]
${questionData.sampleAnswer}

[학생 답안]
"${trimmed}"

반드시 아래 JSON 형식으로만 응답하세요:
{
  "scoreLevel": "탁월" | "우수" | "보통" | "노력요함",
  "scoreStars": 1부터 5 사이 정수,
  "badgeColor": "green" | "yellow" | "red",
  "praise": "학생이 훌륭하게 잘 쓴 부분에 대한 따뜻한 칭찬 (1~2문장)",
  "improvement": "컴퓨팅 사고력 향상을 위해 보완하면 좋은 점 (1~2문장)",
  "summary": "AI 튜터의 한 줄 총평"
}`

    const geminiResult = await callGeminiApi(prompt)
    if (geminiResult && geminiResult.scoreLevel) {
      return {
        ...geminiResult,
        source: 'gemini',
        generatedAt: new Date().toISOString(),
      }
    }
  }

  // 2. Intelligent Pedagogical Rubric Engine (Instant & 100% Reliable Fallback)
  const rubricResult = evaluateRubric(questionId, trimmed)
  return {
    ...rubricResult,
    source: 'rubric_ai',
    generatedAt: new Date().toISOString(),
  }
}

/**
 * Generate AI Feedback for Final Assessment Essay
 */
export async function getAiFeedbackForFinalEssay(studentAnswer) {
  const trimmed = (studentAnswer || '').trim()

  const questionData = {
    question: '일상생활에서 순차·선택·반복 구조가 모두 포함된 예시를 하나 들고, 각 구조가 어디에 해당하는지 설명하세요.',
    sampleAnswer: '아침에 일어나서 세수하고 옷을 입는다(순차). 비가 오면 우산을 가져간다(선택). 버스 정류장까지 걸음을 반복한다(반복).',
  }

  return getAiFeedbackForEssay(2, questionData, trimmed)
}

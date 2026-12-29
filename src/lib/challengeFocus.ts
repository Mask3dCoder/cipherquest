export interface FocusableElement {
  disabled?: boolean
  focus: () => void
}

export function isCoarsePointerDevice(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false
  }
  return window.matchMedia('(pointer: coarse)').matches
}

export function getLevelChangeFocusTarget(params: {
  isCoarsePointer: boolean
  hasAnswerInput: boolean
}): 'answer' | 'heading' {
  if (params.isCoarsePointer || !params.hasAnswerInput) {
    return 'heading'
  }
  return 'answer'
}

export function focusChallengeLevelTarget(params: {
  isCoarsePointer: boolean
  answerEl: FocusableElement | null
  headingEl: FocusableElement | null
}): 'answer' | 'heading' | null {
  const hasAnswerInput = Boolean(params.answerEl && !params.answerEl.disabled)
  const target = getLevelChangeFocusTarget({
    isCoarsePointer: params.isCoarsePointer,
    hasAnswerInput,
  })

  if (target === 'answer' && params.answerEl) {
    params.answerEl.focus()
    return 'answer'
  }

  if (params.headingEl) {
    params.headingEl.focus()
    return 'heading'
  }

  return null
}

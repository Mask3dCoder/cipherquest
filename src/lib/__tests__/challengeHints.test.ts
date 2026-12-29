import { describe, expect, it } from 'vitest'
import { CHALLENGES } from '@/data/challenges'
import { getChallengeHintSteps, getSolvedExplanation } from '../challengeHints'

describe('two-step hints and solved explanations', () => {
  it.each(CHALLENGES)('$id produces both hint steps and a solved explanation', (challenge) => {
    const steps = getChallengeHintSteps(challenge)
    expect(steps.method.trim().length).toBeGreaterThan(15)
    expect(steps.workedFirstLetter.trim().length).toBeGreaterThan(10)

    const firstChar = challenge.solution.trim().slice(0, 1).toUpperCase()
    expect(steps.workedFirstLetter.toUpperCase()).toContain(firstChar)

    const explanation = getSolvedExplanation(challenge)
    expect(explanation.trim().length).toBeGreaterThan(20)
  })
})

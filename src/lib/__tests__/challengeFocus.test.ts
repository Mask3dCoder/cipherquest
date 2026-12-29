import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  focusChallengeLevelTarget,
  getLevelChangeFocusTarget,
  isCoarsePointerDevice,
} from '@/lib/challengeFocus'

describe('challengeFocus', () => {
  const originalWindow = globalThis.window

  afterEach(() => {
    vi.restoreAllMocks()
    Object.defineProperty(globalThis, 'window', {
      value: originalWindow,
      configurable: true,
      writable: true,
    })
  })

  describe('isCoarsePointerDevice', () => {
    it('returns false when window is undefined', () => {
      Object.defineProperty(globalThis, 'window', {
        value: undefined,
        configurable: true,
        writable: true,
      })
      expect(isCoarsePointerDevice()).toBe(false)
    })

    it('returns false when matchMedia is unavailable', () => {
      Object.defineProperty(globalThis, 'window', {
        value: {},
        configurable: true,
        writable: true,
      })
      expect(isCoarsePointerDevice()).toBe(false)
    })

    it('returns false when pointer is not coarse', () => {
      Object.defineProperty(globalThis, 'window', {
        value: {
          matchMedia: vi.fn().mockReturnValue({ matches: false }),
        },
        configurable: true,
        writable: true,
      })
      expect(isCoarsePointerDevice()).toBe(false)
    })

    it('returns true when pointer is coarse', () => {
      const matchMedia = vi.fn().mockReturnValue({ matches: true })
      Object.defineProperty(globalThis, 'window', {
        value: { matchMedia },
        configurable: true,
        writable: true,
      })
      expect(isCoarsePointerDevice()).toBe(true)
      expect(matchMedia).toHaveBeenCalledWith('(pointer: coarse)')
    })
  })

  describe('getLevelChangeFocusTarget', () => {
    it('returns answer for fine pointer with an enabled answer input', () => {
      expect(getLevelChangeFocusTarget({ isCoarsePointer: false, hasAnswerInput: true })).toBe(
        'answer',
      )
    })

    it('returns heading for coarse pointer even when an answer input exists', () => {
      expect(getLevelChangeFocusTarget({ isCoarsePointer: true, hasAnswerInput: true })).toBe(
        'heading',
      )
    })

    it('returns heading for fine pointer when there is no answer input', () => {
      expect(getLevelChangeFocusTarget({ isCoarsePointer: false, hasAnswerInput: false })).toBe(
        'heading',
      )
    })

    it('returns heading for coarse pointer when there is no answer input', () => {
      expect(getLevelChangeFocusTarget({ isCoarsePointer: true, hasAnswerInput: false })).toBe(
        'heading',
      )
    })
  })

  describe('focusChallengeLevelTarget', () => {
    it('focuses answer input on fine pointer devices when enabled', () => {
      const answerEl = { disabled: false, focus: vi.fn() }
      const headingEl = { focus: vi.fn() }

      const result = focusChallengeLevelTarget({
        isCoarsePointer: false,
        answerEl,
        headingEl,
      })

      expect(result).toBe('answer')
      expect(answerEl.focus).toHaveBeenCalledTimes(1)
      expect(headingEl.focus).not.toHaveBeenCalled()
    })

    it('focuses heading on coarse pointer (touch) devices instead of answer input', () => {
      const answerEl = { disabled: false, focus: vi.fn() }
      const headingEl = { focus: vi.fn() }

      const result = focusChallengeLevelTarget({
        isCoarsePointer: true,
        answerEl,
        headingEl,
      })

      expect(result).toBe('heading')
      expect(headingEl.focus).toHaveBeenCalledTimes(1)
      expect(answerEl.focus).not.toHaveBeenCalled()
    })

    it('focuses heading on fine pointer when answer input is disabled', () => {
      const answerEl = { disabled: true, focus: vi.fn() }
      const headingEl = { focus: vi.fn() }

      const result = focusChallengeLevelTarget({
        isCoarsePointer: false,
        answerEl,
        headingEl,
      })

      expect(result).toBe('heading')
      expect(headingEl.focus).toHaveBeenCalledTimes(1)
      expect(answerEl.focus).not.toHaveBeenCalled()
    })

    it('focuses heading on fine pointer when answer input is null', () => {
      const headingEl = { focus: vi.fn() }

      const result = focusChallengeLevelTarget({
        isCoarsePointer: false,
        answerEl: null,
        headingEl,
      })

      expect(result).toBe('heading')
      expect(headingEl.focus).toHaveBeenCalledTimes(1)
    })

    it('returns null without throwing when both elements are null', () => {
      expect(
        focusChallengeLevelTarget({
          isCoarsePointer: false,
          answerEl: null,
          headingEl: null,
        }),
      ).toBeNull()
    })
  })
})

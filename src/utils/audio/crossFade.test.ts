import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const settings = vi.hoisted(() => ({ volume_gain: 1, use_crossfade: true }))
vi.mock('../../stores/settings', () => ({ default: () => settings }))

import { crossFade } from './crossFade'

const DURATION = 5000

function element() {
    return {
        muted: false,
        volume: 1,
        paused: false,
        src: 'track',
        pause() {
            this.paused = true
        },
    }
}

// both sides of a crossfade, sampled every tenth of the way through
function listen(volume = 1) {
    settings.volume_gain = volume
    const leaving = element()
    const arriving = element()
    crossFade({ audio: leaving as any, duration: DURATION, fade_out: true, then_destroy: true })
    crossFade({ audio: arriving as any, duration: DURATION })

    const heard = [{ out: leaving.volume, in: arriving.volume, stopped: leaving.paused }]
    for (let i = 1; i <= 10; i++) {
        vi.advanceTimersByTime(DURATION / 10)
        heard.push({ out: leaving.volume, in: arriving.volume, stopped: leaving.paused })
    }
    return { heard, leaving, arriving }
}

describe('a crossfade, as it is heard', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'performance'] })
        settings.use_crossfade = true
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it('starts with the old track at full volume and the new one silent', () => {
        const { heard } = listen()
        expect(heard[0].out).toBeCloseTo(1, 2)
        expect(heard[0].in).toBeCloseTo(0, 2)
    })

    it('keeps the loudness steady the whole way, with no dip or swell in the middle', () => {
        for (const step of listen().heard.slice(0, 10)) {
            expect(step.out ** 2 + step.in ** 2).toBeGreaterThan(0.9)
            expect(step.out ** 2 + step.in ** 2).toBeLessThan(1.1)
        }
    })

    it('has both tracks clearly audible halfway through', () => {
        const half = listen().heard[5]
        expect(half.out).toBeGreaterThan(0.6)
        expect(half.in).toBeGreaterThan(0.6)
    })

    it('still lets the old track be heard three quarters of the way through', () => {
        const { heard } = listen()
        // a quarter of full amplitude is about 12 dB down: quiet, but not gone
        expect(heard[7].out).toBeGreaterThan(0.25)
        expect(heard[8].out).toBeGreaterThan(0.25)
    })

    it('does not let the new track burst in: it is still quiet a tenth of the way in', () => {
        expect(listen().heard[1].in).toBeLessThan(0.25)
    })

    it('only ever turns the old track down and the new track up', () => {
        const { heard } = listen()
        for (let i = 1; i < heard.length; i++) {
            expect(heard[i].out).toBeLessThanOrEqual(heard[i - 1].out)
            expect(heard[i].in).toBeGreaterThanOrEqual(heard[i - 1].in)
        }
    })

    it('keeps the old track playing until the fade is over, then stops and unloads it', () => {
        const { heard, leaving, arriving } = listen()
        expect(heard.slice(0, 10).every(step => !step.stopped)).toBe(true)

        vi.advanceTimersByTime(100)
        expect(leaving.paused).toBe(true)
        expect(leaving.src).toBe('')
        expect(arriving.volume).toBeCloseTo(1, 2)
        expect(arriving.paused).toBe(false)
    })

    it('stays within the volume the listener has set', () => {
        const { heard } = listen(0.3)
        expect(heard[0].out).toBeCloseTo(0.3, 2)
        expect(Math.max(...heard.map(step => Math.max(step.out, step.in)))).toBeLessThanOrEqual(0.3 + 1e-9)
        expect(heard[10].in).toBeCloseTo(0.3, 2)
    })

    it('cuts straight over when crossfade is off', () => {
        settings.use_crossfade = false
        settings.volume_gain = 1
        const leaving = element()
        const arriving = element()
        arriving.volume = 0
        crossFade({ audio: leaving as any, duration: DURATION, fade_out: true, then_destroy: true })
        crossFade({ audio: arriving as any, duration: DURATION })

        expect(leaving.paused).toBe(true)
        expect(arriving.volume).toBe(1)
    })
})

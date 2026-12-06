import { describe, expect, it } from 'vitest'
import { smoothClock, wordFill } from './karaoke'

it('fills a word from fully unlit to fully lit, linearly', () => {
    expect(wordFill(0.9, 1, 2)).toContain('#fff -16.0%, rgba(255, 255, 255, 0.314) 0.0%')
    expect(wordFill(1.5, 1, 2)).toContain('#fff 42.0%, rgba(255, 255, 255, 0.314) 58.0%')
    expect(wordFill(2.5, 1, 2)).toContain('#fff 100.0%, rgba(255, 255, 255, 0.314) 116.0%')
})

describe('smoothClock', () => {
    // a player that reports its time every `every` ms, sampled on 60fps frames
    const play = (clock: ReturnType<typeof smoothClock>, from: number, frames: number, every: number, start = 0) =>
        Array.from({ length: frames }, (_, i) => {
            const now = start + i * 16.7
            return clock(from + Math.floor((i * 16.7) / every) * every, now, true)
        })

    it.each([33, 83, 120])('moves on every frame when the player reports every %ims', every => {
        const times = play(smoothClock(), 1000, 120, every)
        const steps = times.slice(1).map((t, i) => t - times[i])

        // once playback has settled after the start
        expect(Math.min(...steps.slice(30))).toBeCloseTo(16.7)
        // a late report can nudge it forward, by less than a frame
        expect(Math.max(...steps.slice(30))).toBeLessThan(21)
        // and stays within a frame of the real position
        expect(Math.abs(times[119] - (1000 + 119 * 16.7))).toBeLessThan(17)
    })

    it('never steps back when pausing and resuming', () => {
        const clock = smoothClock()
        const playing = play(clock, 1000, 60, 83)
        const at = playing[59]

        // paused: the player still reports the stale time of its last step
        const paused = [1100, 1300, 1500].map(now => clock(1000 + 913, now, false))
        expect(paused).toEqual([at, at, at])

        const resumed = Array.from({ length: 40 }, (_, i) =>
            clock(1913 + Math.floor((i * 16.7) / 83) * 83, 1600 + i * 16.7, true)
        )
        expect(Math.min(...resumed.map((t, i) => t - (resumed[i - 1] ?? at)))).toBeGreaterThanOrEqual(0)
        expect(resumed[39]).toBeGreaterThan(at + 500)
    })

    it('jumps on a seek, in either direction, and waits for the audio to move again', () => {
        const clock = smoothClock()
        play(clock, 1000, 60, 83)

        expect(clock(90000, 1010, true)).toBe(90000)
        expect(clock(1500, 1030, true)).toBe(1500)
        // audio restarts in fits after a seek: no running ahead of it
        expect([clock(1500, 1050, true), clock(1523, 1070, true), clock(1523, 1200, true)]).toEqual([1500, 1523, 1523])

        const settled = play(clock, 1600, 40, 83, 1300)
        const steps = settled.slice(1).map((t, i) => t - settled[i])
        expect(Math.min(...steps)).toBeGreaterThanOrEqual(0)
        expect(Math.min(...steps.slice(20))).toBeCloseTo(16.7)
    })

    it('holds when the player stalls', () => {
        const clock = smoothClock()
        const playing = play(clock, 1000, 60, 83)
        const stalled = [1400, 1600, 2000].map(now => clock(1000 + 913, now, true))

        expect(stalled[0]).toBeGreaterThanOrEqual(playing[59])
        expect(stalled[2]).toBe(stalled[1])
    })
})

const LIT = '#fff'
// same as an upcoming line in LyricsView
const UNLIT = 'rgba(255, 255, 255, 0.314)'

/**
 * Soft-edged left to right fill of one word, as a function of the audio time alone:
 * fully unlit at start, fully lit at fillEnd, linear in between.
 */
export function wordFill(t: number, start: number, fillEnd: number) {
    const p = Math.min(1, Math.max(0, (t - start) / Math.max(fillEnd - start, 0.001)))
    const pos = -8 + 116 * p

    return `linear-gradient(90deg, ${LIT} ${(pos - 8).toFixed(1)}%, ${UNLIT} ${(pos + 8).toFixed(1)}%)`
}

// audio restarts in fits after a seek: follow it as is until it has moved this far
const SETTLE_MS = 150
// a report this far from where the last one put us is a seek, not a late report
const JUMP_MS = 50
// reports can be as much as ~100ms apart (large output buffers); longer than this is a stall
const STALL_MS = 300

/**
 * The audio element reports its time in steps much coarser than a frame. Returns a clock (ms)
 * that runs on the frame time between reports, never steps back unless the user seeks,
 * freezes when paused or stalled and jumps on a seek.
 */
export function smoothClock() {
    // NaN while following the reported time as is: paused, or just after a seek
    let offset = NaN
    let held = NaN
    let last = NaN
    let lastAt = 0
    let shown = 0

    return (reported: number, now: number, playing: boolean) => {
        const changed = reported !== last

        if (changed) {
            const jumped = !(Math.abs(reported - last - (now - lastAt)) <= JUMP_MS)

            if (jumped) {
                offset = NaN
                held = reported
                // audio that resumes a few ms behind where we stopped is not a seek
                if (!(shown > reported && shown - reported < 2 * JUMP_MS)) shown = reported
            }

            last = reported
            lastAt = now
        }

        if (!playing) {
            offset = NaN
            lastAt = now
            return shown
        }

        if (Number.isNaN(offset)) {
            if (!changed || reported - held < SETTLE_MS) return (shown = Math.max(shown, reported))
            offset = reported - now
        } else if (changed && reported - now > offset) {
            // reports only ever lag, so the largest offset seen is the true one
            offset = reported - now
        }

        if (now - lastAt > STALL_MS) return shown

        return (shown = Math.max(shown, now + offset))
    }
}

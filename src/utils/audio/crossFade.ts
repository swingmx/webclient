import useSettings from '../../stores/settings'
import { clamp } from './volume'

// how often the ramp updates the gain, in milliseconds
const STEP_MS = 25

// fades already running, keyed by element, so a new fade can cancel the old one
const running = new WeakMap<HTMLAudioElement, number>()

// the share of the volume a track gets at a point in a crossfade. equal-power: the outgoing
// and incoming tracks add up to a steady loudness, each about 3 dB down halfway. a ramp along
// the volume slider's decibel scale dropped the outgoing track out of hearing in the first third
export function crossfadeShare(progress: number, fade_out: boolean) {
    const angle = (clamp(progress) * Math.PI) / 2
    return fade_out ? Math.cos(angle) : Math.sin(angle)
}

// fades an audio element in or out over the given duration
export function crossFade({
    audio,
    duration = 1000,
    fade_out = false,
    then_destroy = false,
}: {
    audio: HTMLAudioElement
    duration?: number
    fade_out?: boolean
    then_destroy?: boolean
}) {
    const settings = useSettings()

    cancelCrossFade(audio)

    if (audio.muted || duration < 1000 || !settings.use_crossfade) {
        audio.volume = settings.volume_gain
        return endCrossfade()
    }

    const started_at = performance.now()

    const tick = () => {
        const progress = (performance.now() - started_at) / duration

        // read the volume live so grabbing the slider mid-fade still works
        audio.volume = clamp(settings.volume_gain * crossfadeShare(progress, fade_out))

        if (progress >= 1) endCrossfade()
    }

    const interval = setInterval(tick, STEP_MS) as unknown as number
    running.set(audio, interval)

    // apply the starting gain now — waiting for the first interval tick would let a
    // fade-in play at full volume for STEP_MS before dropping to silence
    tick()

    function endCrossfade() {
        cancelCrossFade(audio)

        if (then_destroy) {
            audio.pause()
            audio.src = ''
        }
    }
}

// stops any fade running on the element without destroying it, so an element being
// re-used for a new track isn't paused or cleared by a stale fade-out
export function cancelCrossFade(audio: HTMLAudioElement) {
    const interval = running.get(audio)

    if (interval !== undefined) {
        clearInterval(interval)
        running.delete(audio)
    }
}

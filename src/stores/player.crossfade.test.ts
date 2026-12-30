import { createPinia, setActivePinia } from 'pinia'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

// The player with real fades and two stand-in audio elements: what comes out of each of them
// while one track hands over to the next.
const mocks = vi.hoisted(() => {
    class FakeAudio {
        id = ''
        style: Record<string, string> = {}
        src = ''
        volume = 1
        muted = false
        paused = true
        currentTime = 0
        duration = NaN
        onplay: (() => void) | null = null
        oncanplay: (() => void) | null = null
        onended: (() => void) | null = null
        onerror: (() => void) | null = null
        ontimeupdate: (() => void) | null = null
        addEventListener() {}
        removeEventListener() {}
        load() {}
        pause() {
            this.paused = true
        }
        play() {
            this.paused = false
            queueMicrotask(() => this.onplay?.())
            return Promise.resolve()
        }
    }

    const elements: FakeAudio[] = []
    const browser = {
        Audio: class extends FakeAudio {
            constructor() {
                super()
                elements.push(this)
            }
        },
        document: { body: { appendChild() {} }, createElement: () => ({}) },
        navigator: { mediaSession: { playbackState: 'none', setPositionState() {} } },
        location: { href: 'http://host/' },
    }
    for (const [name, value] of Object.entries(browser)) {
        Object.defineProperty(globalThis, name, { value, configurable: true, writable: true })
    }

    const tracks = ['a', 'b', 'c'].map(hash => ({ trackhash: hash, filepath: `/music/${hash}.flac`, duration: 200, title: hash, image: '' }))
    const queue = {
        currentindex: 0,
        playing: true,
        manual: true,
        get currenttrack() {
            return tracks[queue.currentindex]
        },
        get next() {
            return tracks[queue.currentindex + 1]
        },
        setManual: (value: boolean) => (queue.manual = value),
        moveForward: () => queue.currentindex++,
        setCurrentDuration() {},
        setDurationFromFile() {},
        playPause() {},
        playNext() {},
    }
    const settings = {
        volume_gain: 1,
        mute: false,
        use_crossfade: true,
        crossfade_duration: 5000,
        use_silence_skip: false,
        use_legacy_streaming_endpoint: false,
        repeat: 'all',
        streaming_quality: 'original',
        has_premium: false,
    }
    return { elements, tracks, queue, settings }
})

vi.mock('@/router', () => ({ router: {}, Routes: {} }))
vi.mock('@/config', () => ({
    getBaseUrl: () => 'http://host',
    paths: { api: { files: '/file' }, images: { thumb: { small: '/img/' } } },
}))
vi.mock('@/helpers/mediaNotification', () => ({ default: () => {} }))
vi.mock('@/i18n', () => ({ useT: () => ({ t: (key: string) => key }) }))
vi.mock('./colors', () => ({ default: () => ({ setTheme1Color() {} }) }))
vi.mock('./lyrics', () => ({ default: () => ({ getLyrics() {}, exists: false }) }))
vi.mock('./notification', () => ({ NotifType: {}, useToast: () => ({ showNotification() {} }) }))
vi.mock('./queue', () => ({ default: () => mocks.queue }))
vi.mock('./queue/tracklist', () => ({ default: () => ({ tracklist: mocks.tracks, length: mocks.tracks.length }) }))
vi.mock('./settings', () => ({ default: () => mocks.settings }))
vi.mock('./tracker', () => ({ default: () => ({ changeKey() {}, reassignEventListener() {}, submitData() {} }) }))
vi.mock('./remote', () => ({ default: () => ({ elsewhere: () => false }), local: (fn: () => unknown) => fn() }))

import { audioSource, usePlayer } from './player'

const FADE = 5000

// plays the first track up to 20 seconds from its end, with the next one preloaded
async function nearTheEnd() {
    const player = usePlayer()
    player.playCurrent()

    const first = audioSource.playingSource as any
    first.duration = 200
    first.oncanplay()
    await vi.advanceTimersByTimeAsync(0)

    first.currentTime = 180
    first.ontimeupdate()
    const second = audioSource.standbySource as any
    second.duration = 200
    second.oncanplay()
    first.ontimeupdate()
    return { first, second }
}

describe('one track handing over to the next with crossfade on', () => {
    beforeEach(() => {
        vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'setInterval', 'clearInterval', 'performance'] })
        setActivePinia(createPinia())
        Object.assign(mocks.queue, { currentindex: 0, playing: true, manual: true })
        Object.assign(mocks.settings, { volume_gain: 1, use_crossfade: true, crossfade_duration: FADE })
        for (const el of mocks.elements) Object.assign(el, { src: '', volume: 1, paused: true, currentTime: 0, duration: NaN })
    })
    afterEach(() => {
        vi.useRealTimers()
    })

    it('starts the next track a crossfade before the end, not earlier', async () => {
        const { second } = await nearTheEnd()

        // 20 seconds left and a 5 second crossfade: the hand-over is 15 seconds away
        await vi.advanceTimersByTimeAsync(14_900)
        expect(second.paused).toBe(true)
        expect(mocks.queue.currentindex).toBe(0)

        await vi.advanceTimersByTimeAsync(200)
        expect(second.paused).toBe(false)
        expect(mocks.queue.currentindex).toBe(1)
    })

    it('fades the next track in under the old one after a track the listener started by hand', async () => {
        const { first, second } = await nearTheEnd()
        await vi.advanceTimersByTimeAsync(15_050)

        // just after the hand-over: the old track is still near full, the new one barely there
        expect(first.paused).toBe(false)
        expect(first.volume).toBeGreaterThan(0.9)
        expect(second.volume).toBeLessThan(0.2)

        // halfway: both are playing and both can be heard
        await vi.advanceTimersByTimeAsync(FADE / 2 - 50)
        expect(first.paused).toBe(false)
        expect(second.paused).toBe(false)
        expect(first.volume).toBeGreaterThan(0.6)
        expect(second.volume).toBeGreaterThan(0.6)

        // near the end: the old track is low but not cut, the new one nearly at full
        await vi.advanceTimersByTimeAsync(FADE * 0.3)
        expect(first.paused).toBe(false)
        expect(first.volume).toBeGreaterThan(0.2)
        expect(first.volume).toBeLessThan(0.5)
        expect(second.volume).toBeGreaterThan(0.85)
    })

    it('ends with only the new track playing, at the set volume', async () => {
        mocks.settings.volume_gain = 0.5
        const { first, second } = await nearTheEnd()
        await vi.advanceTimersByTimeAsync(15_000 + FADE + 200)

        expect(first.paused).toBe(true)
        expect(first.src).toBe('')
        expect(second.paused).toBe(false)
        expect(second.volume).toBeCloseTo(0.5, 2)
    })

    it('never lets either track jump in volume during the hand-over', async () => {
        const { first, second } = await nearTheEnd()
        await vi.advanceTimersByTimeAsync(15_050)

        let last = { out: first.volume, in: second.volume }
        for (let t = 0; t < FADE - 200; t += 100) {
            await vi.advanceTimersByTimeAsync(100)
            expect(Math.abs(first.volume - last.out)).toBeLessThan(0.08)
            expect(Math.abs(second.volume - last.in)).toBeLessThan(0.08)
            last = { out: first.volume, in: second.volume }
        }
    })

    it('hands over with no overlap when crossfade is off', async () => {
        mocks.settings.use_crossfade = false
        const { first, second } = await nearTheEnd()

        await vi.advanceTimersByTimeAsync(19_900)
        expect(second.paused).toBe(true)

        await vi.advanceTimersByTimeAsync(200)
        expect(first.paused).toBe(true)
        expect(second.paused).toBe(false)
        expect(second.volume).toBe(1)
    })
})

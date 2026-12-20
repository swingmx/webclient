import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

import { Track } from '@/interfaces'

const mocks = vi.hoisted(() => {
    const element = () => ({
        addEventListener: () => {},
        getAttribute: () => null,
        pause: vi.fn(),
        src: '',
        currentTime: 0,
        paused: true,
        readyState: 0,
    })
    const queue = {
        currentindex: 0,
        currenttrack: {},
        playing: false,
        playPause: vi.fn(),
        setPlaying: (on: boolean) => (queue.playing = on),
        setCurrentIndex: () => {},
        setDurationFromFile: () => {},
        setCurrentDuration: () => {},
    }
    const tracklist = {
        tracklist: [] as any[],
        shuffled: false,
        baseOrder: [] as any[],
        from: {},
        setNewList: (tracks: any[]) => (tracklist.tracklist = tracks),
    }
    return {
        post: vi.fn(async (_url: string, _body: { ops: any[] }) => ({ data: {} })),
        tracklist,
        queue,
        setVolume: vi.fn(),
        audioSource: {
            playingSource: element(),
            standbySource: element(),
            playPlayingSource: vi.fn(),
            pausePlayingSource: vi.fn(),
        },
        get: vi.fn(async (): Promise<any> => ({ status: 204 })),
        settings: { repeat: 'none', volume: 0.6, remote_control_enabled: false, use_remote_control: false },
    }
})

vi.mock('axios', () => ({ default: { post: mocks.post, get: mocks.get } }))
vi.mock('@/config', () => ({ getBaseUrl: () => '', paths: { api: { remote: '/remote' } } }))
vi.mock('./colors', () => ({ default: () => ({}) }))
vi.mock('./lyrics', () => ({ default: () => ({}) }))
vi.mock('./player', () => ({ audioSource: mocks.audioSource, getUrl: () => '', usePlayer: () => ({ clearNextAudio() {}, setVolume: mocks.setVolume }) }))
vi.mock('./queue', () => ({ default: () => mocks.queue }))
vi.mock('./queue/tracklist', () => ({ default: () => mocks.tracklist }))
vi.mock('./settings', () => ({ default: () => mocks.settings }))
vi.mock('./tracker', () => ({ getSource: () => 'al:1', fromSource: () => ({}) }))

import useRemote, { busyElsewhere } from './remote'

const track = (hash: string) => ({ trackhash: hash }) as unknown as Track
const queueOps = () => mocks.post.mock.calls.filter(c => c[0] === '/remote/queue').flatMap(c => c[1].ops)

describe('a new queue shuffled before it reaches the server', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.clearAllTimers()
        vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
        vi.stubGlobal('document', { addEventListener: () => {} })
        vi.stubGlobal('HTMLMediaElement', { HAVE_METADATA: 1, HAVE_FUTURE_DATA: 3 })
        setActivePinia(createPinia())
        mocks.post.mockClear()
    })

    it('is sent as one replace in the shuffled order, with no separate reorder', async () => {
        const remote = useRemote()
        const tracks = ['a', 'b', 'c'].map(track)

        mocks.tracklist.tracklist = tracks
        remote.newList(tracks, {} as any)

        mocks.tracklist.tracklist = [tracks[2], tracks[0], tracks[1]]
        mocks.tracklist.shuffled = true
        remote.reordered(tracks)

        await vi.runAllTicks()
        await Promise.resolve()

        const ops = queueOps()
        expect(ops.map(op => op.type)).toEqual(['replace', 'repeat'])
        expect(ops[0].trackhashes).toEqual(['c', 'a', 'b'])
        expect(ops[0].shuffled).toBe(true)
        expect(ops[0].uids).toHaveLength(3)
        // the take carries this tab's own volume, so no separate report can land on another device
        expect(ops[0].volume).toBe(0.6)
    })
})

describe('audio that is not paused but has stopped advancing', () => {
    beforeEach(() => {
        vi.useFakeTimers()
        vi.clearAllTimers()
        vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} })
        vi.stubGlobal('document', { addEventListener: () => {} })
        vi.stubGlobal('HTMLMediaElement', { HAVE_METADATA: 1, HAVE_FUTURE_DATA: 3 })
        setActivePinia(createPinia())
        mocks.queue.playPause.mockClear()
        mocks.queue.playing = true
        Object.assign(mocks.audioSource.playingSource, { paused: false, readyState: 4, currentTime: 42 })
        useRemote()
    })

    it('is paused once the clock has stood still between two checks', () => {
        vi.advanceTimersByTime(5000)
        expect(mocks.queue.playPause).not.toHaveBeenCalled()

        vi.advanceTimersByTime(5000)
        expect(mocks.queue.playPause).toHaveBeenCalledTimes(1)
    })

    it('is left alone while the clock moves', () => {
        vi.advanceTimersByTime(5000)
        mocks.audioSource.playingSource.currentTime = 47
        vi.advanceTimersByTime(5000)

        expect(mocks.queue.playPause).not.toHaveBeenCalled()
    })
})

describe('coming back to a page whose stream died while it was away', () => {
    const streams: { close: ReturnType<typeof vi.fn> }[] = []
    const doc = { hidden: false, wake: () => {} }

    beforeEach(async () => {
        vi.useFakeTimers()
        vi.clearAllTimers()
        streams.length = 0
        doc.hidden = false
        const storage = { getItem: () => null, setItem: () => {}, removeItem: () => {} }
        vi.stubGlobal('localStorage', storage)
        vi.stubGlobal('sessionStorage', storage)
        vi.stubGlobal('navigator', { userAgent: '' })
        vi.stubGlobal('window', { addEventListener: () => {}, setTimeout: (fn: () => void, ms: number) => setTimeout(fn, ms) })
        vi.stubGlobal('BroadcastChannel', class { postMessage() {} })
        vi.stubGlobal('HTMLMediaElement', { HAVE_METADATA: 1, HAVE_FUTURE_DATA: 3 })
        vi.stubGlobal('document', {
            get hidden() {
                return doc.hidden
            },
            addEventListener: (event: string, fn: () => void) => event === 'visibilitychange' && (doc.wake = fn),
        })
        vi.stubGlobal(
            'EventSource',
            class {
                static CLOSED = 2
                close = vi.fn()
                constructor() {
                    streams.push(this)
                }
            }
        )
        setActivePinia(createPinia())
        mocks.queue.playing = false
        mocks.settings.use_remote_control = true
        mocks.get.mockResolvedValue({ data: { now: Date.now() / 1000, devices: [] } })

        const ready = useRemote().init()
        await vi.advanceTimersByTimeAsync(100)
        await ready

        return () => {
            mocks.settings.use_remote_control = false
            mocks.settings.remote_control_enabled = false
            mocks.get.mockResolvedValue({ status: 204 })
        }
    })

    // the clock jumps without timers running, as in a tab that was asleep
    const away = (ms: number) => vi.setSystemTime(Date.now() + ms)

    it('reconnects at once', async () => {
        expect(streams).toHaveLength(1)

        away(60_000)
        doc.wake()
        await vi.advanceTimersByTimeAsync(0)

        expect(streams[0].close).toHaveBeenCalled()
        expect(streams).toHaveLength(2)
    })

    it('keeps a stream that is still being heard from', async () => {
        away(5_000)
        doc.wake()
        await vi.advanceTimersByTimeAsync(0)

        expect(streams).toHaveLength(1)
    })

    const audio = mocks.audioSource.playingSource
    const phone = (playing: boolean) => ({
        now: Date.now() / 1000,
        devices: [],
        version: 0,
        volume: 1,
        queue: { items: [] },
        active_device_id: 'phone',
        active_host_id: 'phone',
        active_reachable: true,
        playhead: { uid: null, position_ms: 0, playing, at: 1 },
    })
    const message = (event: string, data?: object) => (streams[0] as any).onmessage({ data: JSON.stringify({ event, data }) })
    const open = async (state: object) => {
        mocks.get.mockResolvedValue({ data: state })
        ;(streams[0] as any).onopen()
        await vi.advanceTimersByTimeAsync(0)
    }

    it('silences audio that starts here while another device is playing', async () => {
        audio.paused = true
        await open(phone(true))

        audio.paused = false
        audio.pause.mockClear()
        message('playhead', { uid: null, position_ms: 0, playing: true, at: 2 })

        expect(audio.pause).toHaveBeenCalled()
    })

    it('goes quiet and reconnects when a timer runs late while playing', async () => {
        audio.paused = false
        mocks.queue.playing = true
        mocks.audioSource.pausePlayingSource.mockClear()

        away(60_000)
        await vi.advanceTimersByTimeAsync(5000)

        expect(mocks.audioSource.pausePlayingSource).toHaveBeenCalled()
        expect(mocks.queue.playing).toBe(false)
        expect(streams).toHaveLength(2)
    })

    it('does not start playing when released before its queue arrives', async () => {
        audio.paused = true
        await open(phone(false))
        mocks.audioSource.playPlayingSource.mockClear()

        let arrive = (_: object) => {}
        mocks.get.mockReturnValueOnce(new Promise(resolve => (arrive = resolve)))
        message('activate', { playhead: { uid: 'u1', position_ms: 0, playing: false, at: 2 }, play: true })
        message('release')
        arrive({ data: { version: 1, items: [{ uid: 'u1', track: track('x') }], order: null, repeat: 'none', source: 'al:1' } })
        await vi.advanceTimersByTimeAsync(0)

        expect(mocks.audioSource.playPlayingSource).not.toHaveBeenCalled()
    })

    it('keeps its own volume when a volume arrives while it plays', async () => {
        await open(phone(false))
        message('activate', { playhead: { uid: null, position_ms: 0, playing: false, at: 2 }, play: false })
        await vi.advanceTimersByTimeAsync(0)
        expect(useRemote().isActive).toBe(true)

        message('volume', { value: 0.1 })

        expect(mocks.settings.volume).toBe(0.6)
        expect(useRemote().volume).toBe(0.1)
    })

    it('waits while the page is still hidden', async () => {
        away(60_000)
        doc.hidden = true
        doc.wake()
        await vi.advanceTimersByTimeAsync(0)

        expect(streams).toHaveLength(1)
    })
})

describe('busyElsewhere', () => {
    const state = (active: string | null, reachable: boolean, playing: boolean, loading = false) => ({
        active_device_id: active,
        active_reachable: reachable,
        playhead: { playing, loading },
    })

    it('is true while another reachable device plays or loads', () => {
        expect(busyElsewhere(state('phone', true, true), 'web')).toBe(true)
        expect(busyElsewhere(state('phone', true, false, true), 'web')).toBe(true)
    })

    it('is false when this device is the active one, or the other is paused or gone', () => {
        expect(busyElsewhere(state('web', true, true), 'web')).toBe(false)
        expect(busyElsewhere(state('phone', true, false), 'web')).toBe(false)
        expect(busyElsewhere(state('phone', false, true), 'web')).toBe(false)
        expect(busyElsewhere(state(null, false, false), 'web')).toBe(false)
    })
})

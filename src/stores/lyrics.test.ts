import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    queue: { currenttrack: {} as any, currenttrackhash: 'a', playing: false },
    settings: { prefer_wbw_lyrics: true, lyrics_plugin_settings: { auto_download: false, overide_unsynced: false } },
    route: { name: 'nowPlaying', params: { tab: 'lyrics' } },
    getLyrics: vi.fn(),
    findLyrics: vi.fn(),
}))

vi.mock('@/stores/queue', () => ({ default: () => mocks.queue }))
vi.mock('@/stores/settings', () => ({ default: () => mocks.settings }))
vi.mock('@/stores/player', () => ({ currentAudioTimeMs: { value: 0 }, usePlayer: () => ({}) }))
vi.mock('@/router', () => ({ Routes: { nowPlaying: 'nowPlaying' }, router: { currentRoute: { value: mocks.route } } }))
vi.mock('@/utils/lyrics/flipScroll', () => ({ animateLineChange: () => true }))
vi.mock('@/requests/lyrics', () => ({ getLyrics: mocks.getLyrics, checkExists: vi.fn() }))
vi.mock('@/requests/plugins/lyrics', () => ({ findLyrics: mocks.findLyrics }))

import useLyrics from './lyrics'
import useLyricsPlugin from './plugins/lyrics'

const lineSynced = { synced: true, lyrics: [{ time: 1000, text: 'la la' }] }
const unsynced = { synced: false, lyrics: ['la la'] }
const missing = { error: 'No lyrics found' }
const wordSynced = [{ time: 1000, text: 'la la', words: [{ time: 1000, text: 'la ' }, { time: 1500, text: 'la' }] }]

const scroller = { scrollTop: 0 }

const settle = async () => {
    for (let i = 0; i < 5; i++) await new Promise(resolve => setTimeout(resolve))
}
// the wbw flag of each lyrics search sent to the server
const searches = () => mocks.findLyrics.mock.calls.map(call => call[5])

describe('prefer word-by-word lyrics', () => {
    let store: ReturnType<typeof useLyrics>

    beforeEach(() => {
        setActivePinia(createPinia())
        vi.clearAllMocks()
        scroller.scrollTop = 0
        vi.stubGlobal('document', { getElementById: (id: string) => (id === 'scrollbale' ? scroller : null) })
        vi.stubGlobal('window', { innerHeight: 900 })

        mocks.queue.currenttrack = { trackhash: 'a', title: 't', album: 'al', filepath: '/a.mp3', artists: [{ name: 'x' }] }
        mocks.queue.currenttrackhash = 'a'
        mocks.settings.prefer_wbw_lyrics = true
        mocks.settings.lyrics_plugin_settings = { auto_download: false, overide_unsynced: false }
        mocks.route.params.tab = 'lyrics'
        mocks.findLyrics.mockResolvedValue({ trackhash: 'a', lyrics: wordSynced, synced: true })
        store = useLyrics()
    })

    it.each([
        ['line-synced', lineSynced],
        ['unsynced', unsynced],
        ['no', missing],
    ])('searches for word-by-word lyrics when the track has %s lyrics', async (_, existing) => {
        mocks.getLyrics.mockResolvedValue(existing)

        store.getLyrics()
        await settle()

        expect(searches()).toEqual([true])
        expect(store.lyrics).toEqual(wordSynced)
        expect(store.synced).toBe(true)
    })

    it('searches again when coming back to a track that still has no word timings', async () => {
        mocks.getLyrics.mockResolvedValue(lineSynced)
        mocks.findLyrics.mockResolvedValue({ trackhash: 'a', lyrics: null })

        store.getLyrics()
        await settle()
        store.getLyrics()
        await settle()

        expect(searches()).toEqual([true, true])
        expect(store.lyrics).toEqual(lineSynced.lyrics)
    })

    it('does not search when the lyrics already have word timings', async () => {
        mocks.getLyrics.mockResolvedValue({ synced: true, lyrics: wordSynced })

        store.getLyrics()
        await settle()

        expect(searches()).toEqual([])
    })

    it('does not search when the setting is off', async () => {
        mocks.settings.prefer_wbw_lyrics = false
        mocks.getLyrics.mockResolvedValue(lineSynced)

        store.getLyrics()
        await settle()

        expect(searches()).toEqual([])
    })

    it('does not search away from the lyrics tab', async () => {
        mocks.route.params.tab = 'queue'
        mocks.getLyrics.mockResolvedValue(lineSynced)

        store.getLyrics()
        await settle()

        expect(searches()).toEqual([])
    })

    it('falls back to the normal search when there are no word-by-word lyrics', async () => {
        mocks.settings.lyrics_plugin_settings.auto_download = true
        mocks.getLyrics.mockResolvedValue(missing)
        mocks.findLyrics
            .mockResolvedValueOnce({ trackhash: 'a', lyrics: null })
            .mockResolvedValueOnce({ trackhash: 'a', lyrics: lineSynced.lyrics, synced: true })

        store.getLyrics()
        await settle()

        expect(searches()).toEqual([true, false])
        expect(store.lyrics).toEqual(lineSynced.lyrics)
        expect(useLyricsPlugin().error).toBe('')
    })

    it.each([
        ['line-synced', lineSynced],
        ['unsynced', unsynced],
    ])('starts a new track with %s lyrics at the top, even after the user scrolled the last one', async (_, next) => {
        mocks.settings.prefer_wbw_lyrics = false
        mocks.getLyrics.mockResolvedValue(next)
        scroller.scrollTop = 4200
        store.setUserScrolled(true)

        store.getLyrics()
        await settle()

        expect(scroller.scrollTop).toBe(0)
        expect(store.user_scrolled).toBe(false)
    })

    it('does not jump to the top when word-by-word lyrics replace the current ones mid-song', async () => {
        mocks.getLyrics.mockResolvedValue(lineSynced)
        let found = (_: unknown) => {}
        mocks.findLyrics.mockReturnValue(new Promise(resolve => (found = resolve)))

        store.getLyrics()
        await settle()
        scroller.scrollTop = 4200
        found({ trackhash: 'a', lyrics: wordSynced, synced: true })
        await settle()

        expect(store.lyrics).toEqual(wordSynced)
        expect(scroller.scrollTop).toBe(4200)
    })

    it('drops the pending line change when the user seeks', async () => {
        mocks.queue.playing = true
        store.lyrics = [...lineSynced.lyrics, { time: 5000, text: 'next' }]
        store.currentLine = 0

        store.setNextLineTimer(310)
        store.setCurrentLine(0, false)
        await new Promise(resolve => setTimeout(resolve, 40))

        expect(store.currentLine).toBe(0)
        mocks.queue.playing = false
    })

    it('keeps searching after the track changes during a search', async () => {
        mocks.getLyrics.mockResolvedValue(lineSynced)
        mocks.findLyrics.mockResolvedValueOnce({ trackhash: 'stale', lyrics: wordSynced })

        store.getLyrics()
        await settle()
        expect(useLyricsPlugin().loading).toBe(false)

        store.getLyrics(true)
        await settle()

        expect(searches()).toEqual([true, true])
        expect(store.lyrics).toEqual(wordSynced)
    })
})

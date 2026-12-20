import { createPinia, setActivePinia } from 'pinia'
import { beforeEach, describe, expect, it, vi } from 'vitest'

const mocks = vi.hoisted(() => ({
    audio: { src: '', paused: true, currentTime: 0 },
    playCurrent: vi.fn(),
    playPlayingSource: vi.fn(),
    pausePlayingSource: vi.fn(),
}))

vi.mock('@/helpers/mediaNotification', () => ({ default: () => {} }))
vi.mock('@/requests/favorite', () => ({ isFavorite: async () => false }))
vi.mock('@/i18n', () => ({ useT: () => ({ t: (key: string) => key }) }))
vi.mock('./interface', () => ({ default: () => ({ focusCurrentInSidebar() {} }) }))
vi.mock('./lyrics', () => ({ default: () => ({}) }))
vi.mock('./notification', () => ({ NotifType: {}, useToast: () => ({}) }))
vi.mock('./settings', () => ({ default: () => ({ use_legacy_streaming_endpoint: false }) }))
vi.mock('./remote', () => ({ default: () => ({ controls: () => false, routes: () => false }) }))
vi.mock('./queue/tracklist', () => ({
    default: () => ({ tracklist: [{ trackhash: 'old' }, { trackhash: 'new' }] }),
}))
vi.mock('@/stores/player', () => ({
    audioSource: {
        playingSource: mocks.audio,
        playPlayingSource: mocks.playPlayingSource,
        pausePlayingSource: mocks.pausePlayingSource,
    },
    getUrl: (_: string, hash: string) => `/file/${hash}`,
    isLoaded: (audio: { src: string }, url: string) => audio.src === new URL(url, 'http://host').href,
    usePlayer: () => ({ playCurrent: mocks.playCurrent }),
}))

import useQueue from './queue'

describe('pressing play with another track still loaded', () => {
    beforeEach(() => {
        setActivePinia(createPinia())
        mocks.playCurrent.mockClear()
        mocks.playPlayingSource.mockClear()
        mocks.pausePlayingSource.mockClear()
        Object.assign(mocks.audio, { src: 'http://host/file/old', paused: true, currentTime: 30 })
    })

    it('loads the current track at the position shown', () => {
        const queue = useQueue()
        queue.currentindex = 1
        queue.duration.current = 75

        queue.playPause()

        expect(mocks.playCurrent).toHaveBeenCalled()
        expect(mocks.playPlayingSource).not.toHaveBeenCalled()
        expect(mocks.audio.currentTime).toBe(75)
        expect(queue.playing).toBe(true)
    })

    it('resumes the loaded audio when it is the current track', () => {
        const queue = useQueue()

        queue.playPause()

        expect(mocks.playCurrent).not.toHaveBeenCalled()
        expect(mocks.playPlayingSource).toHaveBeenCalled()
    })

    it('pauses playing audio even when the loaded url does not match', () => {
        const queue = useQueue()
        queue.playing = true
        Object.assign(mocks.audio, { src: 'http://host/file/other', paused: false })

        queue.playPause()

        expect(mocks.pausePlayingSource).toHaveBeenCalled()
        expect(mocks.playCurrent).not.toHaveBeenCalled()
        expect(queue.playing).toBe(false)
    })
})

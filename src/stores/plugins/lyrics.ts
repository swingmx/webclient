import { defineStore } from 'pinia'

import useLyrics from '@/stores/lyrics'
import useQueue from '@/stores/queue'

import { findLyrics } from '@/requests/plugins/lyrics'
import { nextTick } from 'vue'

class TrackChangedError extends Error {
    constructor() {
        super('Track changed!')
        this.name = 'TrackChanged'
    }
}

export default defineStore('lyricsplugin', {
    state: () => ({
        loading: false,
        error: '',
    }),
    actions: {
        // wbw: quietly swap in word-by-word lyrics if any exist, keep the current ones otherwise
        searchLyrics(wbw = false) {
            if (this.loading) return
            this.loading = true

            const queue = useQueue()
            const lyrics = useLyrics()

            const track = queue.currenttrack
            const track_title = track.artists.map(artist => artist.name).join(', ')

            findLyrics(track.title, track_title, track.filepath, track.album, track.trackhash, wbw)
                .then(data => {
                    if (data && data.trackhash !== queue.currenttrackhash) {
                        throw new TrackChangedError()
                    }
                    if (data && data.lyrics) {
                        return lyrics.setLyrics(data.lyrics, data.source === 'cloud')
                    }
                    if (data && data.unsynced) {
                        return lyrics.setLyrics(data.unsynced, false, false)
                    }

                    throw new Error('No lyrics found!')
                })
                .then(async () => {
                    this.loading = false
                    await nextTick()
                    lyrics.scrollToContainerTop()
                    lyrics.scrollToCurrentLine()
                })
                .catch(error => {
                    if (error instanceof TrackChangedError) {
                        return
                    }

                    this.loading = false
                    if (wbw) return
                    this.error = error.message

                    setTimeout(() => {
                        this.error = ''
                    }, 5000)
                })
        },
    },
})

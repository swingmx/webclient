import { defineStore } from 'pinia'
import { currentAudioTimeMs, usePlayer } from './player'

import useLyricsPlugin from './plugins/lyrics'
import useQueue from './queue'
import useSettings from './settings'

import { LyricsLine } from '@/interfaces'
import { checkExists, getLyrics } from '@/requests/lyrics'
import { Routes, router } from '@/router'
import { animateLineChange } from '@/utils/lyrics/flipScroll'
import { nextTick } from 'vue'

// a custom error class called HasNoSyncedLyricsError
class HasUnSyncedLyricsError extends Error {
    constructor() {
        super('Lyrics are not synced')
        this.name = 'HasNoSyncedLyricsError'
    }
}

let nextLineTimer: ReturnType<typeof setTimeout>

export default defineStore('lyrics', {
    state: () => ({
        lyrics: <LyricsLine[]>[],
        currentLine: -1,
        ticking: false,
        currentTrack: '',
        exists: false,
        synced: true,
        copyright: '',
        user_scrolled: false,
        verified: false,
    }),
    actions: {
        async getLyrics(force = false) {
            const queue = useQueue()
            const track = queue.currenttrack

            if (!force && this.currentTrack === track.trackhash) {
                this.sync()
                this.searchWithPluginIfNeeded()
                return
            }

            this.currentLine = -1
            this.copyright = ''
            this.synced = true
            this.verified = false

            getLyrics(track.filepath, track.trackhash)
                .then(data => {
                    this.currentTrack = track.trackhash

                    if (data.error) {
                        throw new Error(data.error)
                    }

                    this.synced = data.synced
                    this.lyrics = data.lyrics
                    this.copyright = data.copyright
                    this.exists = true
                    this.scrollToContainerTop()

                    if (this.lyrics.length && !this.synced) {
                        throw new HasUnSyncedLyricsError()
                    }
                })
                .then(async () => {
                    await nextTick()
                    this.scrollToCurrentLine()
                })
                .catch(e => {
                    if (!(e instanceof HasUnSyncedLyricsError)) {
                        this.exists = false
                        this.lyrics = <LyricsLine[]>[]
                        this.copyright = ''
                    }
                })
                .finally(() => this.searchWithPluginIfNeeded())
        },
        // Only search online while the user is actually looking at the lyrics tab.
        async searchWithPluginIfNeeded() {
            if (!this.onLyricsPage) return

            const { auto_download, overide_unsynced } = useSettings().lyrics_plugin_settings
            const missing = !this.exists || !this.lyrics.length
            const unsynced = !missing && !this.synced
            const hasWords = !missing && this.synced && this.lyrics.some(line => line.words)

            // word-by-word lyrics are wanted whatever lyrics the track already has
            if (useSettings().prefer_wbw_lyrics && !hasWords && (await useLyricsPlugin().searchLyrics(true))) return

            if ((missing && auto_download) || (unsynced && overide_unsynced)) {
                useLyricsPlugin().searchLyrics()
            }
        },
        scrollToContainerTop() {
            // a new track starts at the top, wherever the last one was left
            const container = document.getElementById('scrollbale')
            if (container) container.scrollTop = 0

            this.setUserScrolled(false)
        },
        checkExists(filepath: string, trackhash: string) {
            if (!this.onLyricsPage) {
                this.lyrics = <LyricsLine[]>[]
            }

            checkExists(filepath, trackhash).then(data => {
                this.exists = data.exists
            })
        },
        setNextLineTimer(duration: number) {
            this.ticking = true
            nextLineTimer = setTimeout(() => {
                if (useQueue().playing) {
                    this.currentLine++
                    this.ticking = false
                    this.scrollToCurrentLine()
                }
            }, duration - 300)
        },
        setCurrentLine(line: number, scroll = true, delay: number = 400) {
            // a seek must not be followed by the line change that was due before it
            clearTimeout(nextLineTimer)
            this.currentLine = line
            this.ticking = false

            if (!scroll) return
            setTimeout(() => {
                this.scrollToCurrentLine(this.currentLine, scroll)
            }, delay)
        },
        scrollToCurrentLine(line: number = -1, forceScroll: boolean = false) {
            let lineToScroll = this.currentLine

            if (line >= 0) {
                lineToScroll = line
            }

            const third = window.innerHeight / 3
            const two_thirds = third * 2

            const elem = document.getElementById(`lyricsline-${lineToScroll}`)
            if (!elem) return

            const { y } = elem.getBoundingClientRect()

            if (!forceScroll && this.user_scrolled && (y < third || y > two_thirds)) {
                return
            }

            this.setUserScrolled(false)

            const container = document.getElementById('scrollbale')
            if (container && animateLineChange(container, elem, lineToScroll)) {
                return
            }

            // big jumps (seek, track change) fall back to plain scrolling
            elem.scrollIntoView({
                behavior: 'smooth',
                block: 'center',
                inline: 'start',
            })
        },
        calculateCurrentLine() {
            if (!this.lyrics.length) return -1

            const duration = currentAudioTimeMs.value

            if (!this.synced || !this.lyrics) return -1

            const closest = this.lyrics.reduce((prev, curr) => {
                return Math.abs(curr.time - duration) < Math.abs(prev.time - duration) ? curr : prev
            })

            const res = this.lyrics.indexOf(closest) - 1
            return res
        },

        sync() {
            const line = this.calculateCurrentLine()
            this.setCurrentLine(line)
        },
        setLyrics(lyrics: LyricsLine[], verified: boolean, synced = true) {
            this.lyrics = lyrics
            this.verified = verified
            this.synced = synced
            this.exists = true
            this.currentTrack = useQueue().currenttrackhash

            this.setCurrentLine(this.currentLine)
        },
        setUserScrolled(value: boolean) {
            this.user_scrolled = value
        },
    },
    getters: {
        nextLineTime(): number {
            if (!this.lyrics) return 0
            if (this.lyrics.length > this.currentLine + 1) {
                return this.lyrics[this.currentLine + 1].time
            }

            return 0
        },
        onLyricsPage(): boolean {
            return (
                router.currentRoute.value.name === Routes.nowPlaying &&
                router.currentRoute.value.params.tab === 'lyrics'
            )
        },
    },
})

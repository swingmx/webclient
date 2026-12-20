import { defineStore } from 'pinia'

import { favType } from '@/enums'
import updateMediaNotif from '@/helpers/mediaNotification'
import { ClassicalWork, QueueItem, Track } from '@/interfaces'
import { isFavorite } from '@/requests/favorite'
import useInterface from './interface'

import { audioSource, getUrl, isLoaded, usePlayer } from '@/stores/player'
import useLyrics from './lyrics'
import { NotifType, useToast } from './notification'
import useTracklist from './queue/tracklist'
import useSettings from './settings'
import useRemote from './remote'
import { useT } from '@/i18n'

const { t } = useT();

export default defineStore('Queue', {
    state: () => ({
        duration: {
            current: 0,
            full: 0,
        },
        currentindex: 0,
        playing: false,
        /** Whether track has been triggered manually */
        manual: true,
        direction: <'up' | 'down'>('up'),
    }),
    actions: {
        setPlaying(val: boolean) {
            this.playing = val
        },
        setDurationFromFile(duration: number) {
            this.duration.full = duration
        },
        setManual(val: boolean) {
            this.manual = val
        },
        setCurrentDuration(duration: number) {
            this.duration.current = duration
        },
        setCurrentIndex(val: number) {
            this.currentindex = val
        },
        play(index: number = 0, manual = true) {
            const remote = useRemote()
            if (remote.controls()) {
                if (remote.hasNewList()) this.currentindex = index
                return remote.play(index)
            }

            const { tracklist } = useTracklist()
            if (tracklist.length === 0) return

            this.direction = index > this.currentindex ? 'up' : 'down'

            this.playing = true
            this.currentindex = index
            this.manual = manual

            const { playCurrent } = usePlayer()
            const { focusCurrentInSidebar } = useInterface()

            playCurrent()
            focusCurrentInSidebar()
        },
        playPause() {
            const remote = useRemote()
            if (remote.controls()) return remote.player(this.playing ? 'pause' : 'play')
            if (remote.routes() && !remote.isActive && !this.playing && remote.resume()) return

            if (this.playing && !audioSource.playingSource.paused) {
                audioSource.pausePlayingSource()
                this.playing = false
                return
            }

            const track = this.currenttrack
            const url = track && getUrl(track.filepath, track.trackhash, useSettings().use_legacy_streaming_endpoint)
            if (!url || !isLoaded(audioSource.playingSource, url)) {
                const position = this.duration.current
                this.play(this.currentindex)
                if (position > 0) audioSource.playingSource.currentTime = position
                return
            }

            if (audioSource.playingSource.paused && !this.playing) {
                audioSource.playingSource.currentTime === 0 ? this.play(this.currentindex) : null
                audioSource.playPlayingSource()
                this.playing = true
                return
            }

            audioSource.pausePlayingSource()
            this.playing = false
        },
        autoPlayNext() {
            const settings = useSettings()
            const { focusCurrentInSidebar } = useInterface()
            const { tracklist } = useTracklist()
            const is_last = this.currentindex === tracklist.length - 1

            if (settings.repeat == 'one') {
                this.play(this.currentindex, false)
                return
            }

            if (settings.repeat == 'all') {
                this.play(is_last ? 0 : this.currentindex + 1, false)
                return
            }

            const resetQueue = () => {
                this.currentindex = 0
                audioSource.playingSource.src = getUrl(
                    this.next.filepath,
                    this.next.trackhash,
                    settings.use_legacy_streaming_endpoint
                )
                audioSource.pausePlayingSource()
                this.playing = false

                updateMediaNotif()
                focusCurrentInSidebar()
            }

            !is_last ? this.play(this.currentindex + 1, false) : resetQueue()
        },
        playNext() {
            const remote = useRemote()
            if (remote.controls()) return remote.player('next')

            this.play(this.nextindex)
        },
        playPrev() {
            const remote = useRemote()
            if (remote.controls()) return remote.player('prev')

            const lyrics = useLyrics()

            if (audioSource.playingSource.currentTime > 3) {
                this.seek(0)
                lyrics.setCurrentLine(-1)
                return
            }

            this.play(this.previndex)
            usePlayer().clearNextAudio()
        },
        moveForward() {
            this.currentindex = this.nextindex
        },
        seek(pos: number) {
            const remote = useRemote()
            if (remote.controls()) return remote.player('seek', { position_ms: Math.round(pos * 1000) })

            const lyrics = useLyrics()

            try {
                audioSource.playingSource.currentTime = pos
                this.duration.current = pos
            } catch (error) {
                if (error instanceof TypeError) {
                    console.error('Seek error: no audio')
                }
            }

            if (lyrics.onLyricsPage) {
                // the line being sung at pos; a seek inside the current line must not move the list
                const line = lyrics.synced ? lyrics.lyrics.filter(l => l.time <= pos * 1000).length - 1 : -1
                lyrics.setCurrentLine(line, line !== lyrics.currentLine, 0)
            }

            const player = usePlayer()
            player.clearMovingNextTimeout()
        },

        playTrackNext(track: Track, works?: ClassicalWork[]) {
            const Toast = useToast()
            const tracklist = useTracklist()

            const nextindex = this.currentindex + 1
            tracklist.insertAt([track], nextindex)

            if (works?.length) {
                tracklist.indexWorks(works, [track])
            }

            Toast.showNotification(t("Stores.Queue.AddedTrack"), NotifType.Success)
        },
        clearQueue() {
            const store = useTracklist()
            store.clearList()
            this.currentindex = 0
        },
        shuffleQueue() {
            useTracklist().toggleShuffle(this.currentindex)
        },
    },
    getters: {
        next(): Track {
            const { tracklist } = useTracklist()
            return tracklist[this.nextindex]
        },
        prev(): Track {
            const { tracklist } = useTracklist()
            return tracklist[this.previndex]
        },
        currenttrack(): QueueItem {
            const { tracklist } = useTracklist()
            const current = tracklist[this.currentindex]
            if (!current) {
                return {} as Track
            }

            isFavorite(current?.trackhash || 'mehmehmeh', favType.track).then(is_fav => {
                if (current) {
                    current.is_favorite = is_fav
                }
            })

            return current
        },
        currenttrackhash(): string {
            return this.currenttrack?.trackhash || ''
        },
        previndex(): number {
            const { tracklist } = useTracklist()
            const { repeat } = useSettings()

            if (repeat == 'one') {
                return this.currentindex
            }

            return this.currentindex === 0 ? tracklist.length - 1 : this.currentindex - 1
        },
        nextindex(): number {
            const { tracklist } = useTracklist()
            const { repeat } = useSettings()

            if (repeat == 'one') {
                return this.currentindex
            }

            return this.currentindex === tracklist.length - 1 ? 0 : this.currentindex + 1
        },
    },
    persist: {
        afterRestore: context => {
            let store = context.store
            store.duration.current = 0
            store.playing = false
        },
    },
})

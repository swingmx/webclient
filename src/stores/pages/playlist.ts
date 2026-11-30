import { defineStore } from 'pinia'
import { ComputedRef } from 'vue'

import { useFuse } from '@/utils'

import { paths } from '@/config'
import { FuseTrackOptions } from '@/enums'
import { Artist, FuseResult, Playlist, Track } from '@/interfaces'
import { getPlaylist, movePlaylistTrack, removeBannerImage } from '@/requests/playlists'
import setColorsToStore from '@/utils/colortools/setColorsToStore'
import { track_limit } from '../content-width'

export default defineStore('playlist-tracks', {
    state: () => ({
        info: <Playlist>{},
        query: '',
        initialBannerPos: 0,
        allTracks: <Track[]>[],
        colors: {
            bg: '',
            btn: '',
        },
        uploadImgUrl: '',
    }),
    actions: {
        /**
         * Loads a playlist from its first page, dropping any tracks from the last one opened.
         * Returns false if the playlist does not exist.
         */
        async open(id: number) {
            this.allTracks = []
            return this.fetchAll(id)
        },
        /**
         * Fetches a single playlist information, and its tracks from the server
         * @param id The id of the playlist to fetch
         */
        async fetchAll(id: number, no_tracks = false, fetchAll = false) {
            this.resetBannerPos()
            // if fetchAll, use -1 to fetch all tracks
            const playlist = await getPlaylist(id, no_tracks, this.allTracks.length, fetchAll ? -1 : track_limit.value)
            if (!playlist) return false

            if (this.allTracks.length !== 0) {
                this.allTracks.push(...playlist.tracks)
                return true
            }

            this.info = playlist.info
            this.initialBannerPos = this.info.settings.banner_pos
            this.createImageLink()

            this.resetColors()
            this.extractColors()

            if (no_tracks) return true

            this.allTracks = playlist.tracks
            return true
        },
        createImageLink() {
            this.info.image = paths.images.playlist + this.info.image
        },
        async removeBanner() {
            const { duration } = this.info
            const res = await removeBannerImage(this.info.id)

            if (!res) return

            this.info = { ...res, duration }
            this.extractColors()

            this.createImageLink()
        },

        /**
         * Updates the playlist header info. This is used when the playlist is
         * updated.
         * @param info Playlist info
         */
        updatePInfo(info: Playlist) {
            const { duration, count, images, image } = this.info

            this.info = info
            this.info = { ...this.info, duration, count, images }
            this.createImageLink()

            // the server saves a new image after it answers
            const local = info.has_image && image?.startsWith('blob:') ? image : undefined
            if (local) this.info.image = local
            this.extractColors(local)
        },

        extractColors(img_url?: string) {
            if (this.info.has_image) {
                const url = img_url || paths.images.playlist + (this.info.thumb as string)

                setColorsToStore(this, url)
                return
            }

            if (!this.info.images.length) return

            const url = paths.images.thumb.small + this.info.images[1].image
            setColorsToStore(this, url)
        },
        setInitialBannerPos() {
            this.info.settings.banner_pos = 50
        },
        resetColors() {
            this.colors = {
                bg: '',
                btn: '',
            }
        },
        plusBannerPos() {
            this.info.settings.banner_pos !== 100 ? (this.info.settings.banner_pos += 5) : null
        },
        minusBannerPos() {
            this.info.settings.banner_pos !== 0 ? (this.info.settings.banner_pos -= 5) : null
        },
        toggleSquareImage() {
            this.info.settings.square_img = !this.info.settings.square_img
        },
        setImage(image: string) {
            this.info.image = image

            this.extractColors(this.info.image)
            this.info.has_image = true
        },
        async moveTrack(trackhash: string, before: string | null) {
            const from = this.allTracks.findIndex(t => t.trackhash === trackhash)
            if (from < 0) return

            const previous = this.allTracks.slice()
            const [track] = this.allTracks.splice(from, 1)
            const to = before === null ? this.allTracks.length : this.allTracks.findIndex(t => t.trackhash === before)
            this.allTracks.splice(to < 0 ? this.allTracks.length : to, 0, track)

            if (!(await movePlaylistTrack(this.info.id, trackhash, before))) this.allTracks = previous
        },
        removeTrackByIndex(index: number) {
            this.allTracks.splice(index, 1)
        },
        addTrack(track: Track) {
            this.allTracks.push(track)
        },
        resetBannerPos() {
            try {
                this.info.settings.banner_pos = 50
            } catch (e) {
                /* empty */
            }
        },
    },
    getters: {
        filteredTracks(): ComputedRef<FuseResult[]> {
            return useFuse(this.query, this.allTracks, FuseTrackOptions)
        },

        tracks(): Track[] {
            const tracks = this.filteredTracks.value.map((result: FuseResult) => {
                const t = {
                    ...result.item,
                    index: result.refIndex,
                }

                return t
            })

            return tracks
        },
        bannerPosUpdated(): boolean {
            return this.info.settings.banner_pos - this.initialBannerPos !== 0
        },
    },
})

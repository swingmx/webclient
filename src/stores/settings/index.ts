import { defineStore } from 'pinia'

import { xxl } from '@/composables/useBreakpoints'
import { DBSettings, contextChildrenShowMode } from '@/enums'
import { pluginSetActive, updatePluginSettings } from '@/requests/plugins'

import { updateConfig } from '@/requests/settings'
import { usePlayer } from '@/stores/player'
import { content_width } from '../content-width'
import { getLastFmApiSig } from '@/context_menus/hashing'
import useAxios from '@/requests/useAxios'
import { paths } from '@/config'
import useClassicalHome from '@/stores/classicalHome'
import { router } from '@/router'
import { LicenseInfo } from '@/interfaces'
import { clamp, volumeToGain } from '@/utils/audio/volume'
import useRemote from '@/stores/remote'

export default defineStore('settings', {
    state: () => ({
        version: '',
        public_key: '',
        extend_width: false,
        locale: '',
        contextChildrenShowMode: contextChildrenShowMode.hover,
        artist_top_tracks_count: 5,
        // repeat_all: true,
        // repeat_one: false,
        repeat: <'all' | 'one' | 'none'>'all',
        root_dir_set: false,
        root_dirs: <string[]>[],

        enablePeriodicScans: false,
        periodicInterval: 0,
        enableWatchDog: false,

        folder_list_mode: false,
        collections_sort: 'recent',
        collections_view: <'grid' | 'list'>'grid',
        // slider position, NOT an amplitude. see the `volume_gain` getter.
        volume: 1.0,
        mute: false,

        feat: true,
        prodby: true,
        clean_titles: true,
        hide_remaster: true,
        merge_albums: false,
        show_albums_as_singles: false,
        separators: <string[]>[],
        show_playlists_in_folders: false,
        article_aware_sorting: false,

        // client
        use_remote_control: true,
        remote_control_enabled: true,
        useCircularArtistImg: true,
        nowPlayingTrackOnTabTitle: true,
        streaming_quality: 'original',
        streaming_container: 'mp3',

        // plugins
        use_lyrics_plugin: <boolean | undefined>false,
        lyrics_plugin_settings: {
            auto_download: false,
            overide_unsynced: false,
        },
        trust_cloud_lyrics: false,
        prefer_wbw_lyrics: false,
        lasftfm_token: '',
        lastfm_api_key: '',
        lastfm_api_secret: '',
        lastfm_session_key: '',
        lastfm_integration_started: false,

        // audio
        use_silence_skip: true,
        use_crossfade: false,
        crossfade_duration: 1000, // milliseconds
        use_legacy_streaming_endpoint: false,

        // layout
        // INFO: Default to alternate layout from v2.0.0
        layout: 'alternate',
        use_np_img: false,
        use_sidebar: false,

        // stats
        statsgroup: 'artists',
        statsperiod: 'week',
        showInlineFavIcon: false,
        _highlightFavoriteTracks: false,
        // an exact artist name typed outside the search page opens the artist
        jump_to_artist: true,

        device_name: '',
        device_id: '',
        licenseInfo: <LicenseInfo | null>null,

        // classical support
        classical_enabled: false,
        // last known classical_on, kept across reloads
        classical_available: false,
        home_tab: 'home',
        in_docker: false,
        exposed_url: '',
    }),
    actions: {
        mapDbSettings(settings: DBSettings) {
            this.version = settings.version
            this.in_docker = !!settings.inDocker
            this.exposed_url = settings.exposedUrl || ''
            this.public_key = settings.serverId
            this.root_dirs = settings.rootDirs
            this.feat = settings.extractFeaturedArtists
            this.prodby = settings.removeProdBy
            this.clean_titles = settings.cleanAlbumTitle
            this.hide_remaster = settings.removeRemasterInfo
            this.merge_albums = settings.mergeAlbums
            this.separators = settings.artistSeparators
            this.show_albums_as_singles = settings.showAlbumsAsSingles
            this.show_playlists_in_folders = settings.showPlaylistsInFolderView
            this.article_aware_sorting = settings.artistArticleAwareSorting

            this.enablePeriodicScans = settings.enablePeriodicScans
            this.periodicInterval = settings.scanInterval
            this.enableWatchDog = settings.enableWatchDog

            this.lastfm_api_key = settings.lastfmApiKey
            this.lastfm_api_secret = settings.lastfmApiSecret
            this.lastfm_session_key = settings.lastfmSessionKey
            this.use_lyrics_plugin = settings.plugins.find(p => p.name === 'lyrics_finder')?.active

            if (this.use_lyrics_plugin) {
                this.lyrics_plugin_settings = settings.plugins.find(p => p.name === 'lyrics_finder')?.settings
            }

            this.trust_cloud_lyrics = settings.trustCloudLyrics
            this.device_name = settings.deviceName
            this.device_id = settings.deviceId
            this.licenseInfo = settings.licenseInfo
            this.classical_enabled = settings.classicalEnabled
            this.remote_control_enabled = settings.remoteControlEnabled ?? true
            this.syncClassicalAvailable()
        },
        setArtistSeparators(separators: string[]) {
            this.separators = separators
        },
        // now playing 👇
        toggleUseNPImg() {
            this.use_np_img = !this.use_np_img
        },
        toggleJumpToArtist() {
            this.jump_to_artist = !this.jump_to_artist
        },
        toggleShowInlineFavIcon() {
            this.showInlineFavIcon = !this.showInlineFavIcon
        },
        toggleHighlightFavoriteTracks() {
            this._highlightFavoriteTracks = !this._highlightFavoriteTracks
        },
        // sidebar 👇
        toggleDisableSidebar() {
            if (this.is_alt_layout) {
                this.use_sidebar = false
                return
            }

            this.use_sidebar = !this.use_sidebar
        },
        toggleExtendWidth() {
            this.extend_width = !this.extend_width
        },
        setLocale(locale: string) {
            this.locale = locale
        },
        // context menu 👇
        setContextChildrenShowMode(mode: contextChildrenShowMode) {
            this.contextChildrenShowMode = mode
        },
        toggleContextChildrenShowMode() {
            this.contextChildrenShowMode =
                this.contextChildrenShowMode === contextChildrenShowMode.click
                    ? contextChildrenShowMode.hover
                    : contextChildrenShowMode.click
        },
        // repeat 👇
        toggleRepeatMode() {
            this.repeat = ({ all: 'one', one: 'none', none: 'all' } as const)[this.repeat]
            const remote = useRemote()
            if (remote.routes()) remote.repeatChanged()
        },
        setRootDirs(dirs: string[]) {
            this.root_dirs = dirs
        },
        // folders 👇
        toggleFolderListMode() {
            this.folder_list_mode = !this.folder_list_mode
        },
        toggleCleanTrackTitles() {
            this.clean_titles = !this.clean_titles
        },
        toggleShowAlbumAsSingle() {
            this.show_albums_as_singles = !this.show_albums_as_singles
        },
        // volume 👇
        // takes a slider position, 0 to 1
        setVolume(new_value: number) {
            const remote = useRemote()
            // controlling another device moves its volume, not this tab's
            if (remote.controls()) return remote.setVolume(clamp(new_value))

            this.volume = clamp(new_value)
            usePlayer().setVolume(this.volume_gain)
            if (remote.isActive) remote.setVolume(this.volume, true)
        },
        toggleMute() {
            this.mute = !this.mute
            const { setMute } = usePlayer()
            setMute(this.mute)
        },
        initializeVolume() {
            const { setVolume, setMute } = usePlayer()
            setVolume(this.volume_gain)
            setMute(this.mute)
        },
        toggleRemoteControl() {
            this.use_remote_control = !this.use_remote_control
            useRemote().setEnabled(this.use_remote_control)
        },
        // Set only once saved: turning it on reconnects, which the server must already allow.
        async toggleRemoteControlEnabled() {
            const on = !this.remote_control_enabled
            const res = await updateConfig('remoteControlEnabled', on)
            if (res.status === 200) this.remote_control_enabled = on
        },
        toggleUseCircularArtistImg() {
            this.useCircularArtistImg = !this.useCircularArtistImg
        },
        toggleLyricsPlugin() {
            pluginSetActive('lyrics_finder', !this.use_lyrics_plugin).then(() => {
                this.use_lyrics_plugin = !this.use_lyrics_plugin
            })
        },
        toggleLyricsAutoDownload() {
            const state = this.lyrics_plugin_settings.auto_download ? false : true

            updatePluginSettings('lyrics_finder', {
                ...this.lyrics_plugin_settings,
                auto_download: state,
            }).then(() => {
                this.lyrics_plugin_settings.auto_download = state
            })
        },
        toggleLyricsOverideUnsynced() {
            const state = this.lyrics_plugin_settings.overide_unsynced ? false : true

            updatePluginSettings('lyrics_finder', {
                ...this.lyrics_plugin_settings,
                overide_unsynced: state,
            }).then(() => {
                this.lyrics_plugin_settings.overide_unsynced = state
            })
        },
        // audio 👇
        toggleUseSilenceSkip() {
            this.use_silence_skip = !this.use_silence_skip
        },
        toggleCrossfade() {
            this.use_crossfade = !this.use_crossfade
        },
        setCrossfadeDuration(duration: number) {
            this.crossfade_duration = duration * 1000
        },

        toggleUseLegacyStreamingEndpoint() {
            this.use_legacy_streaming_endpoint = !this.use_legacy_streaming_endpoint
        },

        // layout 👇
        toggleLayout() {
            if (this.layout == '') {
                this.layout = 'alternate'
                this.use_sidebar = false
                this.use_np_img = false
                return
            }

            this.layout = ''
            this.use_np_img = true
        },

        toggleNowPlayingTrackOnTabTitle() {
            this.nowPlayingTrackOnTabTitle = !this.nowPlayingTrackOnTabTitle
        },

        async genericToggleSetting(key: string, value: any, prop: string) {
            // @ts-expect-error
            const oldValue = this[prop]
            // @ts-expect-error
            this[prop] = value

            const res = await updateConfig(key, value)

            if (res.status !== 200) {
                // @ts-expect-error
                this[prop] = oldValue
                return false
            }

            return true
        },

        async updatePeriodicInterval(interval: number) {
            return await this.genericToggleSetting('scanInterval', interval, 'periodicInterval')
        },

        async toggleWatchdog() {
            return await this.genericToggleSetting('enableWatchDog', !this.enableWatchDog, 'enableWatchDog')
        },

        async togglePeriodicScans() {
            return await this.genericToggleSetting(
                'enablePeriodicScans',
                !this.enablePeriodicScans,
                'enablePeriodicScans'
            )
        },

        async toggleExtractFeaturedArtists() {
            return await this.genericToggleSetting('extractFeaturedArtists', !this.feat, 'feat')
        },

        async toggleRemoveProdBy() {
            return await this.genericToggleSetting('removeProdBy', !this.prodby, 'prodby')
        },

        async toggleRemoveRemasterInfo() {
            return await this.genericToggleSetting('removeRemasterInfo', !this.hide_remaster, 'hide_remaster')
        },

        async toggleCleanAlbumTitle() {
            return await this.genericToggleSetting('cleanAlbumTitle', !this.clean_titles, 'clean_titles')
        },

        async toggleMergeAlbums() {
            return await this.genericToggleSetting('mergeAlbums', !this.merge_albums, 'merge_albums')
        },
        async toggleArticleAwareSorting() {
            return await this.genericToggleSetting(
                'artistArticleAwareSorting',
                !this.article_aware_sorting,
                'article_aware_sorting'
            )
        },

        async toggleShowAlbumsAsSingles() {
            return await this.genericToggleSetting(
                'showAlbumsAsSingles',
                !this.show_albums_as_singles,
                'show_albums_as_singles'
            )
        },
        togglePreferWbwLyrics() {
            this.prefer_wbw_lyrics = !this.prefer_wbw_lyrics
        },
        async toggleTrustCloudLyrics() {
            return await this.genericToggleSetting('trustCloudLyrics', !this.trust_cloud_lyrics, 'trust_cloud_lyrics')
        },
        async toggleShowPlaylistsInFolders() {
            return await this.genericToggleSetting(
                'showPlaylistsInFolderView',
                !this.show_playlists_in_folders,
                'show_playlists_in_folders'
            )
        },
        async setLastfmApiKey(key: string) {
            return await this.genericToggleSetting('lastfmApiKey', key, 'lastfm_api_key')
        },
        async setLastfmApiSecret(key: string) {
            return await this.genericToggleSetting('lastfmApiSecret', key, 'lastfm_api_secret')
        },
        async authorizeLastfmApiKey() {
            const getTokenUrl =
                'http://ws.audioscrobbler.com/2.0/?format=json&method=auth.getToken&api_key=' +
                this.lastfm_api_key +
                '&api_sig=' +
                getLastFmApiSig({ api_key: this.lastfm_api_key }, this.lastfm_api_secret)

            const data = await useAxios(
                {
                    url: getTokenUrl,
                    method: 'POST',
                },
                false
            )

            if (data.status !== 200) {
                return
            }

            this.lasftfm_token = data.data.token
            const url = 'https://www.last.fm/api/auth/?api_key=' + this.lastfm_api_key + '&token=' + this.lasftfm_token
            window.open(url, '_blank')
            this.lastfm_integration_started = true
        },
        async finishLastfmAuth() {
            const res = await useAxios({
                url: paths.api.plugins + '/lastfm/session/create',
                method: 'POST',
                props: {
                    token: this.lasftfm_token,
                },
            })

            if (res.status !== 200) {
                return
            }

            this.lastfm_session_key = res.data.session_key
            this.lastfm_integration_started = false
        },
        async disconnectLastfm() {
            const res = await useAxios({
                url: paths.api.plugins + '/lastfm/session/delete',
                method: 'POST',
            })

            if (res.status !== 200) {
                return
            }

            this.lastfm_session_key = ''
        },
        setStreamingQuality(quality: string) {
            this.streaming_quality = quality
        },
        setStatsGroup(group: string) {
            this.statsgroup = group
        },
        setStatsPeriod(period: string) {
            this.statsperiod = period
        },
        updateLicenseInfo(info: LicenseInfo | null) {
            this.licenseInfo = info
            this.syncClassicalAvailable()
        },
        async toggleClassicalEnabled() {
            const ok = await this.genericToggleSetting('classicalEnabled', !this.classical_enabled, 'classical_enabled')
            this.syncClassicalAvailable()
            return ok
        },
        // updates classical_available when classical support is turned on and the license is active
        syncClassicalAvailable() {
            const available = this.classical_enabled && this.has_premium
            if (this.classical_available !== available) {
                this.classical_available = available
            }
            if (!available) useClassicalHome().clear()
        },
    },
    getters: {
        has_premium(): boolean {
            return this.licenseInfo?.license.status === 'active'
        },
        classical_on(): boolean {
            return this.classical_available
        },
        can_extend_width(): boolean {
            return this.is_default_layout && xxl.value
        },
        crossfade_duration_seconds(): number {
            return this.crossfade_duration / 1000
        },
        crossfade_on(): boolean {
            return this.use_crossfade && this.crossfade_duration > 0
        },
        // the amplitude to feed the audio elements. never assign `volume` directly
        volume_gain(): number {
            return volumeToGain(this.volume)
        },
        is_default_layout: state => state.layout === '',
        is_alt_layout: state => state.layout === 'alternate' && content_width.value > 900,
        highlightFavoriteTracks(): boolean {
            return (
                !router.currentRoute.value.name?.toString().toLowerCase().startsWith('favorite') &&
                this._highlightFavoriteTracks
            )
        },
    },
    persist: {
        afterRestore: context => {
            let store = context.store
            store.root_dirs = []
            store.root_dir_set = false

            // reset plugin settings
            store.use_lyrics_plugin = false
            store.lyrics_plugin_settings = {}
            store.licenseInfo = null
        },
    },
})

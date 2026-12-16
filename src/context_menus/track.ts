import { router } from '@/router'
import { Artist, ClassicalMovement, ClassicalWork, Playlist, Track } from '@/interfaces'
import { router as Router, Routes } from '@/router'

import { Option } from '@/interfaces'
import { openInFiles } from '@/requests/folders'
import { getQueueWorks } from '@/requests/classical'
import { addTracksToPlaylist, removeTracks } from '@/requests/playlists'

import { AddToQueueIcon, AlbumIcon, ArtistIcon, DeleteIcon, FolderIcon, PlayNextIcon, PlusIcon } from '@/icons'
import useAlbumStore from '@/stores/pages/album'
import usePlaylistStore from '@/stores/pages/playlist'
import useWorkStore from '@/stores/pages/work'
import useQueueStore from '@/stores/queue'
import useSettingsStore from '@/stores/settings'
import useTracklist from '@/stores/queue/tracklist'
import { getAddToPlaylistOptions, get_find_on_social, grouped } from './utils'
import { useT } from '@/i18n'

const { t } = useT();

/**
 * Returns a list of context menu items for a track.
 * @param  {any} track a track object.
 * @return {Array<Option>()} a list of context menu items.
 */

export default async (track: Track): Promise<Option[]> => {
    const route = router.currentRoute.value
    const on_playlist = route.name === Routes.playlist && !Number.isNaN(parseInt(route.params.pid as string))

    const track_artists = Object.values(
        [...track.artists, ...track.albumartists].reduce((acc, artist) => {
            acc[artist.artisthash] = artist
            return acc
        }, {} as Record<string, Artist>)
    )

    const goToArtist = async (artists: Artist[]) => {
        if (artists.length === 1) {
            return false
        }

        return artists.map(artist => {
            return <Option>{
                label: artist.name,
                action: () =>
                    Router.push({
                        name: Routes.artist,
                        params: {
                            hash: artist.artisthash,
                        },
                    }),
            }
        })
    }

    const AddToPlaylistAction = (playlist: Playlist) => {
        addTracksToPlaylist(playlist, [track]).then(success => {
            if (!(route.name == Routes.playlist && parseInt(route.params.pid as string) == playlist.id)) return

            if (!success) return
            const store = usePlaylistStore()
            store.addTrack(track)
            store.fetchAll(parseInt(route.params.pid as string), true)
        })
    }

    const add_to_playlist: Option = {
        label: t('Menus.Common.AddToPlaylist'),
        children: () =>
            getAddToPlaylistOptions(AddToPlaylistAction, {
                trackhash: track.trackhash,
                playlist_name: t('Mixes.RadioName', { title: track.title }),
            }),
        icon: PlusIcon,
    }

    /**
     * The work a classical track belongs to: from the open album page, the
     * open work page, or the queue when the track is queued under a work.
     */
    const findWork = (): ClassicalWork[] | undefined => {
        if (!track.is_classical) return undefined

        const has = (work: ClassicalWork) => work.movements.some(m => m.trackhash === track.trackhash)
        const work = useAlbumStore().works.find(has) ?? [useWorkStore().asWork].find(w => w && has(w))
        if (work) return [work]

        const workhash = (track as ClassicalMovement).workhash
        const queued = workhash ? useTracklist().worklist[workhash] : undefined
        return queued ? [{ ...queued, movements: [track as ClassicalMovement] }] : undefined
    }

    const add_to_q: Option = {
        label: t('Menus.Common.AddToQueue'),
        action: () => {
            useTracklist().addTracks([track], findWork())
        },
        icon: AddToQueueIcon,
    }

    const play_next: Option = {
        label: t('Menus.Common.PlayNext'),
        action: () => {
            useQueueStore().playTrackNext(track, findWork())
        },
        icon: PlayNextIcon,
    }

    const go_to_folder: Option = {
        label: t('Menus.Track.GoToFolder'),
        action: () => {
            Router.push({
                name: Routes.folder,
                params: { path: track.folder },
            })
        },
        icon: FolderIcon,
    }

    const go_to_artist: Option = {
        label: t('Menus.Track.GoToArtist'),
        icon: ArtistIcon,
        action: () => {
            track_artists.length == 1
                ? Router.push({
                      name: Routes.artist,
                      params: {
                          hash: track.artists[0].artisthash,
                      },
                  })
                : null
        },
        singleChild: track_artists.length === 1,
        children: () => goToArtist(track_artists),
    }

    const open_in_explorer: Option = {
        label: t('Menus.Track.OpenInFiles'),
        action: () => {
            openInFiles(track.filepath || track.folder || '')
        },
        icon: FolderIcon,
    }

    const go_to_album: Option = {
        label: t('Menus.Track.GoToAlbum'),
        action: () => {
            Router.push({
                name: Routes.album,
                params: { albumhash: track.albumhash },
            })
        },
        icon: AlbumIcon,
    }

    // a classical track's work: asked of the server when no open page or queue knows it
    const workhash =
        track.is_classical && useSettingsStore().classical_on && route.name !== Routes.work
            ? findWork()?.[0].workhash || (await getQueueWorks([track.trackhash]))[0]?.workhash
            : undefined

    const go_to_work: Option = {
        label: t('Menus.Track.GoToWork'),
        action: () => {
            Router.push({
                name: Routes.work,
                params: { token: workhash },
                query: track.albumhash ? { albumhash: track.albumhash } : {},
            })
        },
        icon: AlbumIcon,
    }

    // const del_track: Option = {
    //   label: t('Menus.Track.DeleteTrack'),
    //   action: () => console.log("Delete Track"),
    //   icon: DeleteIcon,
    //   critical: true,
    // };

    const getRemoveFromPlaylistOption = () =>
        <Option>{
            label: t('Menus.Common.RemoveFromPlaylist'),
            action: () => {
                removeTracks(parseInt(route.params.pid as string), [
                    { trackhash: track.trackhash, index: track.index },
                ]).then(() => {
                    const store = usePlaylistStore()
                    store.removeTrackByIndex(track.index)
                    store.fetchAll(parseInt(route.params.pid as string), true)
                })
            },
            icon: DeleteIcon,
            critical: true,
        }

    // no link to the page the track is listed on
    const trim = (path?: string) => (path ?? '').replace(/\/+$/, '')
    const onAlbum = route.name === Routes.album && route.params.albumhash === track.albumhash
    const onFolder = route.name === Routes.folder && trim(route.params.path as string) === trim(track.folder)
    const onArtist =
        (route.name === Routes.artist || route.name === Routes.artistTracks) &&
        track_artists.length === 1 &&
        route.params.hash === track_artists[0].artisthash

    const options: Option[] = grouped(
        [play_next, add_to_q],
        [add_to_playlist],
        [
            ...(workhash ? [go_to_work] : []),
            ...(onAlbum ? [] : [go_to_album]),
            ...(onFolder ? [] : [go_to_folder]),
            ...(onArtist ? [] : [go_to_artist]),
        ],
        [
            ...(useSettingsStore().in_docker ? [] : [open_in_explorer]),
            get_find_on_social('track', `${track.title} ${track.artists[0].name}`),
            // del_track,
        ]
    )

    if (route.name === Routes.playlist && on_playlist) {
        options.splice(0, 0, getRemoveFromPlaylistOption())
    }

    if (route.name === Routes.nowPlaying) {
        options.splice(0, 0, <Option>{
            label: t('Menus.Common.RemoveFromQueue'),
            action: () => {
                useTracklist().removeByIndex(track.index)
            },
            icon: DeleteIcon,
            critical: true,
        })
    }

    return options
}

// TODO: Find a way to fetch playlists lazily. ie. When the "Add to playlist" option is triggered.

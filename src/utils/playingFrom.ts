import { Routes } from '@/router'
import { RouteLocationRaw } from 'vue-router'

import useQueue from '@/stores/queue'
import { FromOptions } from '@/enums'
import { paths } from '@/config'
import useTracklist, { From } from '@/stores/queue/tracklist'

import AlbumSvg from '@/assets/icons/album.svg'
import ArtistSvg from '@/assets/icons/artist.svg'
import FolderSvg from '@/assets/icons/folder.svg'
import HeartSvg from '@/assets/icons/heart.fill.svg'
import PlaylistSvg from '@/assets/icons/playlist.svg'
import QueueSvg from '@/assets/icons/queue.svg'
import SearchSvg from '@/assets/icons/search.svg'
import RadioSvg from '@/assets/icons/radio.svg'
import { useT } from '@/i18n'

const { t } = useT()

interface PlayingFrom {
    name: string
    icon: string
    location: RouteLocationRaw
    image?: string
}

// the image name a queued track of the album carries: it finds art kept in the album's folder
function albumImage(albumhash: string) {
    return useTracklist().tracklist.find(track => track.albumhash === albumhash)?.image || albumhash + '.webp'
}

export default (source: From): PlayingFrom => {
    switch (source.type) {
        case FromOptions.album:
            return {
                name: source.name,
                icon: AlbumSvg,
                location: {
                    name: Routes.album,
                    params: {
                        albumhash: source.albumhash,
                    },
                },
                image: paths.images.thumb.small + albumImage(source.albumhash),
            }

        case FromOptions.folder:
            return {
                name: source.name,
                icon: FolderSvg,
                location: {
                    name: Routes.folder,
                    params: {
                        path: useQueue().currenttrack.folder,
                    },
                },
                image: '',
            }

        case FromOptions.playlist:
            return {
                name: source.name,
                icon: PlaylistSvg,
                location: {
                    name: Routes.playlist,
                    params: {
                        pid: source.id,
                    },
                },
                image: paths.images.playlist + source.id,
            }

        case FromOptions.search:
            return {
                name: t('Utils.PlayingFrom.SearchFrom', {source: source.query}),
                icon: SearchSvg,
                location: {
                    name: Routes.search,
                    params: {
                        page: 'top',
                    },
                    query: {
                        q: source.query,
                    },
                },
                image: '',
            }

        case FromOptions.artist:
            return {
                name: source.artistname,
                icon: ArtistSvg,
                location: {
                    name: Routes.artist,
                    params: {
                        hash: source.artisthash,
                    },
                },
                image: paths.images.artist.small + source.artisthash + '.webp',
            }

        case FromOptions.favorite:
            return {
                name: t('Utils.PlayingFrom.FavoriteTracks'),
                icon: HeartSvg,
                location: {
                    name: Routes.favoriteTracks,
                },
                image: '',
            }

        case FromOptions.library:
            return {
                name: t('Utils.PlayingFrom.YourLibrary'),
                icon: QueueSvg,
                location: { name: Routes.Home },
                image: '',
            }

        case FromOptions.mix:
            return {
                name: source.name,
                icon: RadioSvg,
                location: {
                    name: Routes.Mix,
                    params: {
                        mixid: source.mixid,
                    },
                    query: {
                        src: source.sourcehash,
                    },
                },
                image:
                    source.image.type === 'mix'
                        ? paths.images.mix.small + source.image.image
                        : paths.images.thumb.small + source.image.image,
            }

        case FromOptions.collection:
            return {
                name: source.name,
                icon: PlaylistSvg,
                location: {
                    name: Routes.collection,
                    params: {
                        collection: source.id,
                    },
                },
                image: source.image ? paths.images.collection + source.image : '',
            }

        case FromOptions.work:
            return {
                name: source.name,
                icon: AlbumSvg,
                location: {
                    name: Routes.work,
                    params: {
                        token: source.workhash,
                    },
                    query: {
                        albumhash: source.albumhash,
                    },
                },
                image: paths.images.thumb.small + albumImage(source.albumhash),
            }

        default:
            return { name: t('Utils.PlayingFrom.NoSource'), location: {}, icon: '' }
    }
}

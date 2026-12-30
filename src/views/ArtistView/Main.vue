<template>
    <ClassicalPerson v-if="store.type !== 'artist' && store.person" :page="store.person" />
    <div v-else class="artist-page v-scroll-page" style="height: 100%">
        <DynamicScroller
            id="artist-scroller"
            :items="scrollerItems"
            :min-item-size="64"
            class="scroller"
            style="height: 100%;overflow-x: hidden;"
        >
            <template #before>
                <Header />
            </template>
            <template #default="{ item, index, active }">
                <DynamicScrollerItem
                    :item="item"
                    :active="active"
                    :size-dependencies="[item.props]"
                    :data-index="index"
                >
                    <component :is="item.component" :key="index" v-bind="item.props"></component>
                </DynamicScrollerItem>
            </template>
        </DynamicScroller>
    </div>
</template>

<script setup lang="ts">
import { computed, nextTick } from 'vue'
import { onBeforeRouteUpdate, useRoute } from 'vue-router'

import { pageRestoring } from '@/composables/pageCache'
import useArtist from '@/stores/pages/artist'
import useQueue from '@/stores/queue'
import useTracklist from '@/stores/queue/tracklist'

import { discographyAlbumTypes, dropSources } from '@/enums'
import { Album, ScrollerItem } from '@/interfaces'
import { getArtistTracks } from '@/requests/artists'

import GenreBanner from '@/components/AlbumView/GenreBanner.vue'
import ArtistAlbumsFetcher from '@/components/ArtistView/AlbumsFetcher.vue'
import Header from '@/components/ArtistView/Header.vue'
import Members from '@/components/ArtistView/Members.vue'
import ClassicalPerson from './ClassicalPerson.vue'
import TopTracks from '@/components/ArtistView/TopTracks.vue'
import CardScroller from '@/components/shared/CardScroller.vue'
import ListeningStats from '@/components/shared/ListeningStats.vue'
import { useT } from '@/i18n'

const { t } = useT()

const route = useRoute()

const queue = useQueue()
const store = useArtist()
const tracklist = useTracklist()

// function fetchArtistAlbums() {
//   return store.getArtistAlbums();
// }

// function reFetchArtistAlbums() {
//   store.resetAlbums();
//   return store.getArtistAlbums();
// }

function fetchSimilarArtists() {
    return store.fetchSimilarArtists()
}

function reFetchSimilarArtists() {
    store.resetSimilarArtists()
    return store.fetchSimilarArtists()
}

// const artist_albums_fetcher: ScrollerItem = {
//   id: "artist-albums-fetcher",
//   component: ArtistAlbumsFetcher,
//   props: {
//     fetch_callback: fetchArtistAlbums,
//     reset_callback: reFetchArtistAlbums,
//   },
// };

const similar_artists_fetcher: ScrollerItem = {
    id: 'similar-artist-fetcher',
    component: ArtistAlbumsFetcher,
    props: {
        fetch_callback: fetchSimilarArtists,
        reset_callback: reFetchSimilarArtists,
    },
}

enum AlbumType {
    ALBUMS = 'Albums',
    SINGLES = 'EP & Singles',
    APPEARANCES = 'Appearances',
    COMPILATIONS = 'Compilations',
}

function resolveTitleFromEnum(type: AlbumType): string {
    switch (type) {
        case AlbumType.ALBUMS:
            return t('Common.Album', 2);
        case AlbumType.APPEARANCES:
            return t('Common.Appearances');
        case AlbumType.COMPILATIONS:
            return t('Common.Compilations', 2);
        case AlbumType.SINGLES:
            return t('Common.Singles');
        default:
            return '';
    }
}

function createAbumComponent(title: AlbumType, albums: Album[], show_date = true) {
    let albumType = null

    switch (title) {
        case AlbumType.ALBUMS:
            albumType = discographyAlbumTypes.albums
            break
        case AlbumType.SINGLES:
            albumType = discographyAlbumTypes.EPs_and_singles
            break
        case AlbumType.COMPILATIONS:
            albumType = discographyAlbumTypes.compilations
            break
        case AlbumType.APPEARANCES:
            albumType = discographyAlbumTypes.appearances
            break

        default:
            break
    }
    return {
        id: title,
        component: CardScroller,
        props: {
            title: resolveTitleFromEnum(title),
            items: albums.map(album => ({
                type: 'album',
                item: album,
            })),
            child_props: {
                show_date,
                artist_page: true,
                hide_artists: !(AlbumType.APPEARANCES === title || store.info.members),
            },
            route: `/artists/${store.info.artisthash}/discography/${albumType}?artist=${store.info.name}`,
        },
    }
}

function getTopTracksComponent(): ScrollerItem {
    return {
        id: 'artist-top-tracks',
        component: TopTracks,
        props: {
            tracks: store.tracks,
            title: t('Common.Track', 2),
            route: `/artists/${store.info.artisthash}/tracks?artist=${store.info.name}`,
            playHandler: handlePlay,
            source: dropSources.artist,
        },
    }
}

const scrollerItems = computed(() => {
    const genreBanner = <ScrollerItem>{
        id: 'artist-genres',
        component: GenreBanner,
        props: {
            source: 'artist',
        },
    }
    let components: ScrollerItem[] = []

    if (store.tracks.length > 0) {
        components.push(getTopTracksComponent())
    }

    components = [...components]

    if (store.albums.length > 0) {
        const albums = createAbumComponent(AlbumType.ALBUMS, store.albums)
        components.push(albums)
    }
    if (store.singles.length > 0) {
        const singles = createAbumComponent(AlbumType.SINGLES, store.singles)
        components.push(singles)
    }

    if (store.compilations.length > 0) {
        const compilations = createAbumComponent(AlbumType.COMPILATIONS, store.compilations)
        components.push(compilations)
    }

    if (store.appearances.length > 0) {
        const appearances = createAbumComponent(AlbumType.APPEARANCES, store.appearances, false)
        components.push(appearances)
    }

    if (store.info.members) {
        components.push({ id: 'collective-members', component: Members, props: { members: store.info.members } })
    }

    components = [...components, genreBanner]

    if (store.tracks.length) {
        components.push(similar_artists_fetcher)
    }

    if (store.listening) {
        components.push({
            id: 'listening',
            component: ListeningStats,
            props: { listening: store.listening, variant: 'hero' },
        })
    }

    if (store.fetched_similar_hash === route.params.hash && store.similar_artists.length > 0) {
        const SimilarArtistsComponent = {
            id: 'similar-artists',
            component: CardScroller,
            props: {
                items: store.similar_artists.map(artist => ({
                    type: 'artist',
                    item: artist,
                })),
                title: t('Common.SimilarArtists'),
                route: `/artists/${store.info.artisthash}/similar?artist=${encodeURIComponent(store.info.name)}`,
            },
        }
        components.push(SimilarArtistsComponent)
    }

    return components
})

async function handlePlay(index: number) {
    const { tracks, works } = await getArtistTracks(store.info.artisthash)
    tracklist.setFromArtist(store.info.artisthash, store.info.name, tracks, works)

    // the fresh list may be ordered differently from the page, so find the clicked track in it
    const clicked = store.tracks[index]?.trackhash
    const at = tracks.findIndex(track => track.trackhash === clicked)
    queue.play(at === -1 ? index : at)
}

onBeforeRouteUpdate(async (to, from) => {
    if (pageRestoring()) return
    // fetch data, and scroll to top when the person changes (not on filter changes)
    await store.getData(to.params.hash as string, to.query as Record<string, string>).then(async () => {
        if (to.params.hash === from.params.hash) return
        await nextTick()

        for (const id of ['artist-scroller', 'classical-person-scroller']) {
            document.getElementById(id)?.scrollTo({ top: 0 })
        }
    })
})

</script>

<style lang="scss">
.artist-page {
    .card-list-scroll-x {
        padding-top: 1rem;
    }

    .section-title {
        padding-left: 1rem;
    }

    .statshead {
        padding: $medium;
        padding-top: 2rem;
    }

    .vue-recycle-scroller__item-view {
        overflow: auto;
    }
}
</style>

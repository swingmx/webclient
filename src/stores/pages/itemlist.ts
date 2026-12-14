import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

import { paths } from '@/config'
import { Album } from '@/interfaces'
import useAxios from '@/requests/useAxios'
import { router } from '@/router'

/**
 * A paged library list loaded from `endpoint`, narrowed by the `filter` query.
 */
const listState = (endpoint: () => string, filter = '') => () => {
    const total = ref(0)

    const items = ref(<Album[]>[])

    const sortby = ref('created_date')

    const reverse = ref(true)

    const reverse_string = computed(() => {
        return reverse.value ? '1' : ''
    })

    let latestIndex = 0
    const canFetch = ref(true)
    const pageSize = 50

    function restart() {
        items.value = []
        latestIndex = 0
        return getAlbums(latestIndex)
    }

    function setSort(newval: string) {
        if (newval === sortby.value) {
            reverse.value = !reverse.value
            return
        }

        sortby.value = newval
        reverse.value = true
    }

    function setReverse(reverse_new: boolean) {
        reverse.value = reverse_new
    }

    async function getAlbums(start: number) {
        // stop once the whole list is in
        if (!canFetch.value || (total.value && items.value.length >= total.value)) return

        canFetch.value = false

        const res = await useAxios({
            url:
                endpoint() +
                `?start=${start}&limit=${pageSize}&sortby=${sortby.value}&reverse=${reverse_string.value}${filter}`,
            method: 'GET',
        })

        const { data } = res
        if (!total.value) {
            total.value = data.total
        }

        items.value.push(...data.items)
        latestIndex += pageSize
        canFetch.value = true
    }

    function getMoreAlbums() {
        return getAlbums(latestIndex)
    }

    function clearStore(routeName: string) {
        setTimeout(() => {
            if (router.currentRoute.value.name == routeName) {
                return
            }

            items.value = []
            total.value = 0
            latestIndex = 0
            canFetch.value = true
        }, 5000)
    }

    return {
        total,
        items,
        sortby,
        reverse,
        canFetch,
        restart,
        setSort,
        setReverse,
        getAlbums,
        getMoreAlbums,
        clearStore,
    }
}

const afterRestore = (context: any) => {
    context.store.$state.items = []
    context.store.$state.total = 0
    context.store.$state.latestIndex = 0
    context.store.$state.canFetch = true
}

export const useAlbumList = defineStore('albumlistpage', listState(() => paths.api.getall.albums), {
    persist: {
        afterRestore: afterRestore,
    },
})

export const useArtistList = defineStore('artistlistpage', listState(() => paths.api.getall.artists), {
    persist: {
        afterRestore: afterRestore,
    },
})

export const useClassicalAlbumList = defineStore(
    'classicalalbumlistpage',
    listState(() => paths.api.getall.albums, '&classical=1'),
    { persist: { afterRestore: afterRestore } }
)

// composers, in place of artists
export const useComposerList = defineStore(
    'composerlistpage',
    listState(() => paths.api.getall.artists, '&classical=1'),
    { persist: { afterRestore: afterRestore } }
)

/**
 * The list a card list route shows: its store, its cards, and the name its header counts.
 */
export function listFor(routeName: unknown) {
    switch (routeName) {
        case 'AlbumListView':
            return { store: useAlbumList(), type: 'album', name: 'Common.Album' }
        case 'ClassicalAlbums':
            return { store: useClassicalAlbumList(), type: 'album', name: 'Views.ClassicalHome.ClassicalAlbum' }
        case 'ClassicalComposers':
            return { store: useComposerList(), type: 'artist', name: 'Views.ClassicalHome.ClassicalComposer' }
        default:
            return { store: useArtistList(), type: 'artist', name: 'Common.Artist' }
    }
}

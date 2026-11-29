import { paths } from '@/config'
import { Album, Artist, Collection, Mix, Playlist, Track } from '@/interfaces'
import { Notification, NotifType } from '@/stores/notification'
import useAxios from './useAxios'
import { useT } from '@/i18n'
import { router, Routes } from '@/router'
import useCollection from '@/stores/pages/collections'

const { t } = useT();

const { base: baseCollectionUrl } = paths.api.collections

export async function getAllCollections() {
    const { data, status } = await useAxios({
        url: baseCollectionUrl,
        method: 'GET',
    })

    if (status == 200) {
        return data as Collection[]
    }

    return []
}

export async function getCollection(collection_id: string) {
    const { data, status } = await useAxios({
        url: baseCollectionUrl + `/${collection_id}`,
        method: 'GET',
    })

    return data as Collection
}

export async function createNewCollection(
    name: string,
    description: string,
    items?: { hash: string; type: string; extra: any }[]
) {
    const { data, status } = await useAxios({
        url: baseCollectionUrl,
        props: {
            name,
            description,
            items,
        },
        method: 'POST',
    })

    if (status == 201) {
        return true
    }

    return false
}

export async function updateCollection(collection: Collection, name: string, description: string) {
    const { data, status } = await useAxios({
        url: baseCollectionUrl + `/${collection.id}`,
        props: {
            name,
            description,
        },
        method: 'PUT',
    })

    if (status == 200) {
        return data as Collection
    }

    return null
}

export async function addOrRemoveItemFromCollection(
    collection_id: number,
    item: Album | Artist | Mix | Playlist,
    type: string,
    command: 'add' | 'remove'
) {
    const payload = {
        type: type,
        hash: '',
        extra: {},
    }

    switch (type) {
        case 'album':
            payload.hash = (item as Album).albumhash
            break
        case 'artist':
            payload.hash = (item as Artist).artisthash
            break
        case 'mix':
            payload.hash = (item as Mix).sourcehash
            break
        case 'playlist':
            payload.hash = (item as Playlist).id.toString()
            break
    }

    if (payload.hash === '') {
        throw new Error('Invalid item type. Item not added to collection.')
    }

    // on the collection's own page, the server redraws its image now and returns it
    const route = router.currentRoute.value
    const onPage = route.name === Routes.collection && Number(route.params.collection) === collection_id

    const { data, status } = await useAxios({
        url: baseCollectionUrl + `/${collection_id}/items` + (onPage ? '?image=true' : ''),
        props: {
            item: payload,
        },
        method: command == 'add' ? 'POST' : 'DELETE',
    })

    if (status == 200) {
        const shown = useCollection().collection
        if (data.extra && shown?.id === collection_id) shown.extra = data.extra

        new Notification(
            t('Requests.Collections.AddOrRemCollSuccess', 
                {   
                    payload: payload.type[0].toUpperCase() + payload.type.slice(1), 
                    command: command == 'add' ? t('Common.added') : t('Common.removed')
                }
            ),
            NotifType.Success
        )
        return true
    }

    if (status == 400) {
        new Notification(t('Requests.Collections.CollectionAlreadyPresent', {payload: payload.type[0].toUpperCase() + payload.type.slice(1)}), NotifType.Error)
        return false
    }

    new Notification(t('Common.NotificationErrorWithArg', {error: data.error}), NotifType.Error)
    return false
}

export async function deleteCollection(collection_id: number) {
    const { data, status } = await useAxios({
        url: baseCollectionUrl + `/${collection_id}`,
        method: 'DELETE',
    })

    if (status == 200) {
        return true
    }

    return false
}

export async function getCollectionTracks(collection_id: number, start: number, limit: number, shuffle: boolean, seed?: number | null) {
    const { data, status } = await useAxios({
        url:
            baseCollectionUrl +
            `/${collection_id}/tracks?start=${start}&limit=${limit}&shuffle=${shuffle}` +
            (seed == null ? '' : `&seed=${seed}`),
        method: 'GET',
    })

    if (status == 200) {
        return data as { tracks: Track[]; total: number; seed: number | null }
    }

    return { tracks: [], total: 0, seed: null }
}

export async function setCollectionImage(collection_id: number, image?: Blob) {
    const form = new FormData()
    if (image) form.append('image', image, 'image')
    else form.append('use_grid', 'true')

    const { data, status } = await useAxios({
        url: baseCollectionUrl + `/${collection_id}/image`,
        method: 'POST',
        props: form,
        headers: {
            'Content-Type': 'multipart/form-data',
        },
    })

    if (status == 200) {
        return data.extra as Collection['extra']
    }

    new Notification(t('Common.NotificationErrorWithArg', { error: data?.error }), NotifType.Error)
    return null
}

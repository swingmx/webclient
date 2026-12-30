import { paths } from '@/config'
import useAxios from './useAxios'
import { Track } from '@/interfaces'

export async function getRecents(kind: 'added' | 'played', start: number, limit: number) {
    const path = kind === 'added' ? paths.api.home.recentlyAdded : paths.api.home.recentlyPlayed
    const { data } = await useAxios({
        url: `${path}?start=${start}&limit=${limit}`,
        method: 'GET',
    })

    return data as { items: { type: string; item: any }[]; total: number }
}

export async function getHomePageData(limit: number) {
    const { data } = await useAxios({
        url: paths.api.home.base + '?limit=' + limit,
        method: 'GET',
    })

    return data
}

export async function getRandomTracks(limit = 1000): Promise<Track[]> {
    const { data } = await useAxios({
        url: `/track/random?limit=${limit}`,
        method: 'GET',
    })

    return data?.tracks ?? []
}

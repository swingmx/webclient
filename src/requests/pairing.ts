import { FetchProps } from '@/interfaces'
import useAxios from './useAxios'

const call = (url: string, method: FetchProps['method'] = 'GET', props?: object) => useAxios({ url, method, props, quiet: true })

export const getPeers = () => call('/pairing/peers')
export const linkPeer = (url: string, code: string) => call('/pairing/peers', 'POST', { url, code })
export const renamePeer = (id: number, name: string) => call(`/pairing/peers/${id}`, 'PUT', { name })
export const unlinkPeer = (id: number) => call(`/pairing/peers/${id}`, 'DELETE')
export const syncPeer = (id: number) => call(`/pairing/peers/${id}/sync`, 'POST')
export const createPairCode = () => call('/pairing/source/code', 'POST')
export const getConsumers = () => call('/pairing/source/consumers')
export const renameConsumer = (id: number, name: string) => call(`/pairing/source/consumers/${id}`, 'PUT', { name })
export const revokeConsumer = (id: number) => call(`/pairing/source/consumers/${id}`, 'DELETE')

// One string for the other server to paste: this server's address and a pairing code, like the QR code data
export const encodeLink = (url: string, code: string) => btoa(`${url} ${code}`).replace(/=+$/, '')

export function decodeLink(link: string) {
    try {
        const [url, code] = atob(link.trim()).split(' ')
        return { url: url || '', code: code || '' }
    } catch {
        return { url: '', code: '' }
    }
}

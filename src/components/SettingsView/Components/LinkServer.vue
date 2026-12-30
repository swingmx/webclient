<template>
    <div class="link-server">
        <h4>{{ $t('Settings.LinkServer.Title') }}</h4>
        <div class="helptext">{{ $t('Settings.LinkServer.Desc') }}</div>
        <div v-if="unlicensed" class="helptext">{{ $t('Settings.LinkServer.NeedsPremium') }}</div>
        <template v-else>
            <form class="linkform" @submit.prevent="link">
                <Input :placeholder="$t('Settings.LinkServer.Code')" :text="code" :disabled="linking" @input="pasted" />
                <div v-if="linking" class="spinner"></div>
            </form>
            <div v-if="peers.length" class="itemlist">
                <LinkRow
                    v-for="peer in peers"
                    :key="peer.id"
                    :name="peer.name"
                    :edit="peer.id === linked"
                    @rename="name => rename(peer, name)"
                >
                    {{ peer.url.replace(/^https?:\/\//, '') }} • {{ $t('Settings.LinkServer.TrackCount', { count: peer.trackcount }, peer.trackcount) }} •
                    <span :class="{ bad: peer.state !== 'online' }">{{ stateText(peer) }}</span>
                    <template #actions>
                        <ReloadSvg :title="$t('Settings.LinkServer.SyncNow')" @click="sync(peer)" />
                        <DeleteSvg class="danger" :title="$t('Settings.LinkServer.Unlink')" @click="unlink(peer)" />
                    </template>
                </LinkRow>
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useT } from '@/i18n'
import { decodeLink, getPeers, linkPeer, renamePeer, syncPeer, unlinkPeer } from '@/requests/pairing'
import { useToast } from '@/stores/notification'
import usePeers from '@/stores/peers'
import { timeAgo } from '@/utils/timeago'

import DeleteSvg from '@/assets/icons/delete.svg'
import ReloadSvg from '@/assets/icons/reload.svg'
import Input from '@/components/shared/Input.vue'
import LinkRow from './LinkRow.vue'

interface Peer {
    id: number
    name: string
    url: string
    state: 'online' | 'offline' | 'unlicensed' | 'revoked'
    last_sync: number
    trackcount: number
}

const { t } = useT()
const toast = useToast()
const status = usePeers()

const peers = ref<Peer[]>([])
const unlicensed = ref(false)
const linking = ref(false)
const code = ref('')
// the server just linked: its row opens with the name editable
const linked = ref(0)

function stateText(peer: Peer) {
    if (peer.state === 'offline') return t('Settings.LinkServer.Unavailable')
    if (peer.state === 'unlicensed') return t('Settings.LinkServer.NoLicense')
    if (peer.state === 'revoked') return t('Settings.LinkServer.AccessRevoked')

    return t('Settings.LinkServer.LastSync', { date: peer.last_sync ? timeAgo(peer.last_sync) : t('Settings.LinkServer.Never') })
}

async function load() {
    const res = await getPeers()

    // INFO: a server without premium answers 403 unlicensed, a free build has no such route
    unlicensed.value = res.status === 404 || res.data?.error === 'unlicensed'
    peers.value = res.status === 200 ? res.data : []
    status.load()
}

// links as soon as the field holds a whole code; Enter still submits anything else
function pasted(value: string) {
    code.value = value

    // INFO: pairing codes are 8 characters; a half-typed one must not be sent, wrong claims void the other server's codes
    const { url, code: paircode } = decodeLink(value)
    if (/^https?:\/\//.test(url) && paircode.length === 8) link()
}

async function link() {
    const { url, code: paircode } = decodeLink(code.value)
    if (linking.value || !code.value.trim()) return
    if (!paircode) return toast.showError(t('Settings.LinkServer.Errors.invalid_code'))

    linking.value = true
    const res = await linkPeer(url, paircode)
    linking.value = false

    if (res.status !== 200) {
        const key = `Settings.LinkServer.Errors.${res.data?.error}`
        return toast.showError(res.data?.error ? t(key) : t('Common.NotificationError'))
    }

    code.value = ''
    linked.value = res.data.id
    reloadSoon()
}

async function rename(peer: Peer, name: string) {
    await renamePeer(peer.id, name)
    load()
}

async function sync(peer: Peer) {
    await syncPeer(peer.id)
    toast.showSuccess(t('Settings.LinkServer.SyncStarted'))
    reloadSoon()
}

async function unlink(peer: Peer) {
    if (!confirm(t('Settings.LinkServer.UnlinkConfirm', { name: peer.name }))) return

    await unlinkPeer(peer.id)
    load()
}

// the sync runs in the background on the server
function reloadSoon() {
    load()
    setTimeout(load, 5000)
}

onMounted(load)
</script>

<style lang="scss">
.link-server {
    text-align: left;

    h3,
    h4 {
        margin: 0 0 $small;
    }

    .helptext {
        font-size: small;
        color: $gray1;
        font-weight: 400;
        margin-bottom: 1rem;
    }

    .itemlist {
        display: grid;
        gap: $small;
        margin-bottom: 1rem;

        .item {
            display: grid;
            grid-template-columns: 1fr max-content;
            gap: 1rem;
            padding: 1rem;
            border: solid 1px $gray3;
            align-items: center;
        }

        .texts {
            display: flex;
            flex-direction: column;
            gap: $small;
            min-width: 0;
        }

        .stats {
            font-size: 12px;
            color: $gray1;
            overflow-wrap: anywhere;

            .bad {
                color: $red;
            }
        }
    }

    .rename {
        width: 100%;
        padding: 0;
        font: inherit;
        color: inherit;
        background: transparent;
        border: none;
        border-bottom: solid 1px $gray2;
        outline: none;
    }

    .buttons {
        display: flex;
        gap: 1rem;
        align-items: center;

        svg {
            height: 1.2rem;
            width: 1.2rem;
            color: $gray1;
            cursor: pointer;
        }

        svg:hover {
            color: $white;
        }

        // INFO: this icon fills its box, the others are drawn with padding
        svg.pencil {
            height: 0.85rem;
            width: 0.85rem;
        }

        svg.danger:hover {
            color: $red;
        }
    }

    .linkform {
        display: grid;
        grid-template-columns: 1fr max-content;
        gap: $small;
        align-items: center;
        margin-bottom: 1rem;

        .spinner {
            border-color: $gray5;
            border-top-color: #fff;
        }
    }

    .linkcode {
        display: flex;
        gap: $small;
        align-items: center;
        margin-bottom: 1rem;
        padding: $small;
        border: solid 1px $gray3;

        .value {
            flex: 1;
            font-family: 'SF Mono', monospace;
            font-size: 12px;
            color: rgba($white, 0.7);
            overflow-wrap: anywhere;
            user-select: all;
        }

        svg {
            flex-shrink: 0;
            height: 1.2rem;
            cursor: pointer;
        }
    }
}
</style>

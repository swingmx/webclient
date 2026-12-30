<template>
    <div v-if="link || consumers.length" class="link-server shared">
        <template v-if="link">
            <div class="helptext">{{ $t('Settings.LinkServer.CopyHelp') }}</div>
            <div class="linkcode rounded-sm">
                <div class="value">{{ link }}</div>
                <CopySvg v-if="canCopy" :title="$t('Settings.LinkServer.Copy')" @click="copy" />
            </div>
        </template>
        <div class="itemlist">
            <div v-for="consumer in consumers" :key="consumer.id" class="item rounded-sm">
                <div class="texts">
                    <div class="name">{{ consumer.name }}</div>
                    <div class="stats">{{ consumer.username }} • {{ date(consumer.last_seen) }}</div>
                </div>
                <div class="buttons">
                    <button @click="revoke(consumer)">{{ $t('Settings.LinkServer.Revoke') }}</button>
                </div>
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useT } from '@/i18n'
import { createPairCode, encodeLink, getConsumers, revokeConsumer } from '@/requests/pairing'
import { useToast } from '@/stores/notification'

import CopySvg from '@/assets/icons/copy.svg'

interface Consumer {
    id: number
    name: string
    username: string
    last_seen: number
}

const props = defineProps<{ url: string }>()

const { t } = useT()
const toast = useToast()

const link = ref('')
// INFO: browsers only offer the clipboard over https or on localhost; the code can still be selected by hand
const canCopy = !!navigator.clipboard
const consumers = ref<Consumer[]>([])

const date = (seconds: number) => (seconds ? new Date(seconds * 1000).toLocaleString() : t('Settings.LinkServer.Never'))

async function load() {
    const res = await getConsumers()
    consumers.value = res.status === 200 ? res.data : []
}

function copy() {
    navigator.clipboard.writeText(link.value)
    toast.showSuccess(t('Settings.LinkServer.Copied'))
}

async function revoke(consumer: Consumer) {
    if (!confirm(t('Settings.LinkServer.RevokeConfirm', { name: consumer.name }))) return

    await revokeConsumer(consumer.id)
    load()
}

onMounted(async () => {
    load()

    // INFO: refused for guests, without a license and on a free build: nothing to show then
    const res = await createPairCode()
    if (res.status === 200) link.value = encodeLink(props.url, res.data.code)
})
</script>

<style lang="scss">
.link-server.shared {
    margin-top: 1.5rem;
    text-align: center;

    .itemlist {
        text-align: left;
    }
}
</style>

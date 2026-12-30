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
            <LinkRow v-for="consumer in consumers" :key="consumer.id" :name="consumer.name" @rename="name => rename(consumer, name)">
                {{ consumer.username }} • {{ consumer.last_seen ? timeAgo(consumer.last_seen) : $t('Settings.LinkServer.Never') }}
                <template #actions>
                    <DeleteSvg class="danger" :title="$t('Settings.LinkServer.Revoke')" @click="revoke(consumer)" />
                </template>
            </LinkRow>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'

import { useT } from '@/i18n'
import { createPairCode, encodeLink, getConsumers, renameConsumer, revokeConsumer } from '@/requests/pairing'
import { useToast } from '@/stores/notification'

import CopySvg from '@/assets/icons/copy.svg'
import DeleteSvg from '@/assets/icons/delete.svg'
import { timeAgo } from '@/utils/timeago'
import LinkRow from './LinkRow.vue'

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

async function load() {
    const res = await getConsumers()
    consumers.value = res.status === 200 ? res.data : []
}

function copy() {
    navigator.clipboard.writeText(link.value)
    toast.showSuccess(t('Settings.LinkServer.Copied'))
}

async function rename(consumer: Consumer, name: string) {
    await renameConsumer(consumer.id, name)
    load()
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

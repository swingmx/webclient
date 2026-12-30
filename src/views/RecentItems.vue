<template>
    <div ref="page" class="content-page recentitemsview" @scroll="onScroll">
        <GenericHeader>
            <template #name>{{ kind === 'added' ? $t('HomeView.RecentsAddedTitle') : $t('HomeView.RecentsPlayedTitle') }}</template>
            <template #description>
                {{ kind === 'added' ? $t('HomeView.RecentsAddedDesc') : $t('HomeView.RecentsPlayedDesc') }}
            </template>
        </GenericHeader>
        <CardScroller v-if="items.length" title="" :items="items" :grid="true" />
    </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'
import { useRoute } from 'vue-router'

import { getRecents } from '@/requests/home'

import CardScroller from '@/components/shared/CardScroller.vue'
import GenericHeader from '@/components/shared/GenericHeader.vue'

const route = useRoute()
const kind = route.params.kind as 'added' | 'played'

const LIMIT = 50
const page = ref<HTMLElement>()
const items = ref<{ type: string; item: any }[]>([])

let next = 0
let total = 1
let fetching = false

async function loadMore() {
    if (fetching || next >= total) return
    fetching = true

    try {
        const data = await getRecents(kind, next, LIMIT)
        total = data.total
        // counted by request, not by items shown: the server leaves out items that are gone
        next += LIMIT
        items.value.push(...data.items)
    } finally {
        fetching = false
    }

    // a tall window may not scroll yet
    await nextTick()
    if (page.value && page.value.scrollHeight <= page.value.clientHeight) loadMore()
}

function onScroll(event: Event) {
    const el = event.target as HTMLElement
    if (el.scrollHeight - el.scrollTop - el.clientHeight < 400) loadMore()
}

onMounted(loadMore)
</script>

<style lang="scss">
.recentitemsview {
    height: 100%;
    overflow: auto;
    padding-bottom: 4rem;

    .cardscroller {
        padding-top: 0;
    }
}
</style>

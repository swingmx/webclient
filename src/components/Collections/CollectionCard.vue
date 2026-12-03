<template>
    <router-link :to="{ name: Routes.collection, params: { collection: collection.id } }" class="p-card rounded no-scroll">
        <div class="image">
            <img :src="paths.images.collection + (collection.image || '')" class="rounded-sm" />
            <button class="play-btn circular" @click.prevent.stop="play"><PlaySvg /></button>
        </div>
        <div class="overlay rounded">
            <div v-if="collection.help_text" class="rhelp">
                <span class="help">{{ collection.help_text }}</span>
                <span class="time">{{ collection.time }}</span>
            </div>
            <div class="p-name ellip">{{ collection.name }}</div>
            <div class="p-count">
                <b>{{ counts }}</b>
            </div>
        </div>
    </router-link>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { paths } from '@/config'
import { playFromCollection } from '@/helpers/usePlayFrom'
import { useT } from '@/i18n'
import { CollectionCard } from '@/interfaces'
import { Routes } from '@/router'

import PlaySvg from '@/assets/icons/play.svg'

const props = defineProps<{
    collection: CollectionCard
}>()

const { t } = useT()

const counts = computed(() =>
    [
        [props.collection.album_count, 'Common.Album'],
        [props.collection.artist_count, 'Common.Artist'],
    ]
        .filter(([count]) => count)
        .map(([count, key]) => `${count.toLocaleString()} ${t(key as string, count as number)}`)
        .join(' · ')
)

function play() {
    const { id, name, image } = props.collection
    playFromCollection({ id, name, items: [], extra: { description: '', image } })
}
</script>

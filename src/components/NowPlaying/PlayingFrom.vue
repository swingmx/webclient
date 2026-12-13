<template>
    <div class="now-playing-top">
        <router-link class="now-playling-from-link" :to="(data.location as RouteLocationRaw)" :title="$t('NowPlaying.GoToPlaySource')">
            <div class="from">
                <img
                    v-if="
                        tracklist.from.type === FromOptions.album ||
                        tracklist.from.type === FromOptions.artist ||
                        tracklist.from.type === FromOptions.mix ||
                        tracklist.from.type === FromOptions.work ||
                        (tracklist.from.type === FromOptions.collection && data.image)
                    "
                    :src="data.image"
                    :class="`${tracklist.from.type === FromOptions.artist ? 'circular' : 'rounded-xsm'}`"
                />
                <div v-else class="from-icon border rounded-sm">
                    <component :is="data.icon"></component>
                </div>
                <div class="pad-sm">
                    <div class="type">{{ tracklist.from.type }}</div>
                    <div class="ellip2">{{ data.name }}</div>
                </div>
            </div>
        </router-link>
        <button class="options" :class="{ active: context_showing }" @click="showContextMenu">
            <MoreSvg />
        </button>
    </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { RouteLocationRaw } from 'vue-router'

import useTracklist from '@/stores/queue/tracklist'

import { FromOptions } from '@/enums'
import playingFrom from '@/utils/playingFrom'

import MoreSvg from '@/assets/icons/more.svg'
import { showQueueContextMenu } from '@/helpers/contextMenuHandler'

const tracklist = useTracklist()
const context_showing = ref(false)

const data = computed(() => {
    const { name, location, icon, image } = playingFrom(tracklist.from)
    return { name, location, icon, image }
})

function showContextMenu(e: MouseEvent) {
    if (!tracklist.tracklist.length) return

    showQueueContextMenu(e, context_showing)
}
</script>

<style lang="scss">
.now-playing-top {
    display: flex;
    overflow: hidden;
    scrollbar-gutter: stable;
    justify-content: space-between;
    align-items: center;
    margin: 0 0.5rem 0 $small;

    @include largePhones {
        margin: 0 1.5rem;
    }

    .options {
        width: 2rem;
        height: 2.5rem;
        padding: 0;
        background: transparent;
        opacity: 0.7;
        transition: opacity 0.2s ease-out, background-color 0.2s ease-out;

        &:hover,
        &:focus-visible,
        &.active {
            opacity: 1;
            background-color: rgba(255, 255, 255, 0.08);
        }

        &:focus-visible {
            outline: solid 2px rgba(255, 255, 255, 0.5);
            outline-offset: 2px;
        }

        svg {
            transform: scale(1.25);
        }
    }
}

.now-playling-from-link {
    display: block;
    width: fit-content;
}

.now-playling-from-link > .from {
    display: flex;
    align-items: center;

    img {
        width: 3rem;
        aspect-ratio: 1;
        object-fit: cover;
        object-position: top left;
    }

    .from-icon {
        padding: $smaller;
        aspect-ratio: 1;
        width: 2.5rem;
        margin-right: 2px;
        display: flex;
        align-items: center;
        justify-content: center;
        background-color: $gray;
        border: solid 1px $gray4;

        svg {
            width: 1.5rem;
            color: rgb(202, 197, 197);
        }
    }

    .type {
        text-transform: capitalize;
        font-size: 0.8rem;
        color: $gray1;
        font-weight: 500;
    }

    .type + div {
        font-weight: 500;
    }
}
</style>

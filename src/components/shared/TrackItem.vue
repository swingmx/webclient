<template>
    <div
        class="track-item noSelect"
        :class="[
            {
                currentInQueue: isCurrent,
            },
            { contexton: context_on, unavailable: peers.unavailable(track) },
        ]"
        @click.prevent.stop="playThis"
        @dblclick.prevent.stop="() => emit('playThis')"
        @contextmenu.prevent="showMenu"
    >
        <div class="album-art">
            <img :src="paths.images.thumb.small + track.image" :style="blurhashStyle(track.blurhash)" />
            <div
                v-if="isCurrent"
                class="now-playing-track-indicator image"
                :class="{ last_played: !isCurrentPlaying }"
            ></div>
            <HeartSvg :state="is_fav" :no_emit="true" @click.stop="() => addToFav(track.trackhash)" />
        </div>
        <div class="tags">
            <div v-tooltip class="title" @click.prevent.stop="() => emit('playThis')">
                <span class="ellip">
                    {{ track.title }}
                </span>
            </div>
            <hr />
            <div class="artist">
                <ArtistName :artists="track.artists" :albumartists="track.albumartists" :smaller="true" />
            </div>
        </div>
        <div v-if="isQueueTrack" class="queue-end">
            <span class="duration">{{ formatSeconds(track.duration ?? 0) }}</span>
            <div class="remove-track" :title="$t('TrackItem.RemoveFromQueue')" @click.stop="player.removeByIndex(index)">
                <DelSvg />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { onBeforeUnmount, ref, watch } from 'vue'

import usePeers from '@/stores/peers'
import useTracklist from '@/stores/queue/tracklist'

import { paths } from '@/config'
import blurhashStyle from '@/utils/blurhashStyle'
import formatSeconds from '@/utils/useFormatSeconds'
import { favType } from '@/enums'
import { showTrackContextMenu as showContext } from '@/helpers/contextMenuHandler'
import favoriteHandler from '@/helpers/favoriteHandler'
import { ClassicalMovement, Track } from '@/interfaces'

import DelSvg from '@/assets/icons/plus.svg'
import ArtistName from './ArtistName.vue'
import HeartSvg from './HeartSvg.vue'

const props = defineProps<{
    track: Track | ClassicalMovement
    isCurrent: boolean
    isCurrentPlaying: boolean
    isQueueTrack?: boolean
    index?: number
}>()

const player = useTracklist()
const peers = usePeers()
const context_on = ref(false)
const is_fav = ref(props.track.is_favorite)

function showMenu(e: MouseEvent) {
    showContext(e, props.track, context_on)
}

const emit = defineEmits<{
    (e: 'playThis'): void
}>()

const playThis = () => {
    if (!props.isQueueTrack) {
        return
    }

    emit('playThis')
}

function addToFav(trackhash: string) {
    favoriteHandler(
        is_fav.value,
        favType.track,
        trackhash,
        () => (is_fav.value = true),
        () => (is_fav.value = false)
    )
}

const stop = watch(
    () => props.track.is_favorite,
    newValue => {
        is_fav.value = newValue
    }
)

onBeforeUnmount(() => {
    stop()
})
</script>

<style lang="scss">
.track-item.currentInQueue {
    background-color: $gray;
    color: rgb(229, 229, 229);
}

.contexton {
    background-color: $gray4;
    color: $white !important;
}

.track-item.unavailable {
    .tags,
    .queue-end .duration {
        opacity: 0.4;
    }
}

.track-item {
    display: grid;
    grid-template-columns: min-content 1fr max-content max-content;
    align-items: center;
    padding: $small;
    transition: background-color 0.2s ease-out;
    border-radius: 8px;

    &.is-queue-track {
        grid-template-columns: min-content 1fr max-content;
    }

    .tags {
        .title {
            width: fit-content;
            font-weight: 600;
            cursor: pointer;
        }
    }

    .queue-end {
        display: grid;
        place-items: center end;

        & > * {
            grid-area: 1 / 1;
            transition: opacity 0.2s ease-out;
        }

        .duration {
            font-size: 12px;
            font-variant-numeric: tabular-nums;
            color: $gray1;
        }

        .remove-track {
            opacity: 0;
            transform: rotate(45deg);
            height: 1.75rem;
            width: 1.75rem;
            display: grid;
            place-items: center;
            cursor: pointer;
        }
    }

    &:hover {
        background-color: $gray5;
        color: $white !important;

        .queue-end .duration {
            opacity: 0;
        }

        .queue-end .remove-track {
            opacity: 1;
        }

        .heart-button {
            opacity: 1;
        }
    }

    hr {
        border: none;
        margin: 0.1rem;
    }

    .album-art {
        display: flex;
        align-items: center;
        justify-content: center;

        margin-right: $medium;
        position: relative;

        img {
            border-radius: 4px;
        }

        .now-playing-track-indicator {
            position: absolute;
        }
    }

    img {
        width: 3rem;
        height: 3rem;
        object-fit: cover;
        object-position: top left;
    }

    .artist {
        opacity: 0.67;
        width: fit-content;
        font-weight: 700;
    }

    .heart-button {
        position: absolute;
        right: 0;
        top: 0;
        height: 3rem;
        width: 3rem;
        padding: 0;
        border-radius: 4px;
        background-color: rgba(0, 0, 0, 0.5);
        opacity: 0;
    }
}
</style>

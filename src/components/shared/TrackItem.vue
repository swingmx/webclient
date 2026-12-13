<template>
    <div
        class="track-item noSelect"
        :class="[
            {
                currentInQueue: isCurrent,
            },
            { contexton: context_on },
            { 'is-classical-track': isClassicalTrack },
            { numbered },
        ]"
        @click.prevent.stop="playThis"
        @dblclick.prevent.stop="() => emit('playThis')"
        @contextmenu.prevent="showMenu"
    >
        <TrackIndex
            v-if="numbered"
            class="movement-number"
            :class="{ current: isCurrent }"
            :style="workTint(tileSeed ?? '')"
            :index="movementNumber"
            :current="isCurrent"
            :playing="isCurrentPlaying"
            :is_fav="is_fav"
            :show-inline-fav-icon="false"
            @click.stop
            @add-to-fav="addToFav(track.trackhash)"
        />
        <div v-else class="album-art">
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
                    {{ track.title }}<span v-if="note" class="note"> {{ note }}</span>
                </span>
            </div>
            <hr v-if="!numbered" />
            <div v-if="!numbered" class="artist">
                <ArtistName :artists="track.artists" :albumartists="track.albumartists" :smaller="true" />
            </div>
        </div>
        <TrackDuration
            v-if="!isQueueTrack && isClassicalTrack"
            :duration="track.duration ?? 0"
            :is_fav="is_fav"
            :show-inline-fav-icon="false"
            :highlight-favorite-tracks="false"
            @showMenu="showMenu"
            @toggleFav="() => addToFav(track.trackhash)"
        />
        <div v-if="isQueueTrack" class="queue-end">
            <span class="duration">{{ formatSeconds(track.duration ?? 0) }}</span>
            <div class="remove-track" :title="$t('TrackItem.RemoveFromQueue')" @click.stop="player.removeByIndex(index)">
                <DelSvg />
            </div>
        </div>
    </div>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref, watch } from 'vue'

import useTracklist from '@/stores/queue/tracklist'

import { paths } from '@/config'
import blurhashStyle from '@/utils/blurhashStyle'
import { workTint } from '@/utils/composerTint'
import formatSeconds from '@/utils/useFormatSeconds'
import { favType } from '@/enums'
import { showTrackContextMenu as showContext } from '@/helpers/contextMenuHandler'
import favoriteHandler from '@/helpers/favoriteHandler'
import { ClassicalMovement, Track } from '@/interfaces'

import DelSvg from '@/assets/icons/plus.svg'
import ArtistName from './ArtistName.vue'
import HeartSvg from './HeartSvg.vue'
import TrackDuration from './SongItem/TrackDuration.vue'
import TrackIndex from './SongItem/TrackIndex.vue'

const props = defineProps<{
    track: Track | ClassicalMovement
    isCurrent: boolean
    isCurrentPlaying: boolean
    isQueueTrack?: boolean
    index?: number
    isClassicalTrack?: boolean
    numbered?: boolean
    // picks the colour of a numbered row's tile: the work's hash
    tileSeed?: string
    // gray text after the title, such as a movement's arrangement
    note?: string | null
}>()

const movementNumber = computed(() => ('movement_number' in props.track ? props.track.movement_number : null) ?? '')

const player = useTracklist()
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

.track-item.numbered {
    padding: $small;
    // the tile's number gives way to a heart on hover, as a song row's index does
    @include fav-index;

    // the movement's position on a tile like its work's
    > .movement-number {
        width: 3rem;
        height: 3rem;
        margin-right: $medium;
        align-items: center;
        cursor: pointer;
        border-radius: 0.4rem;
        // the heart slides in from inside the tile, cut off at its edge
        overflow: hidden !important;
        background: var(--tile-bg);
        box-shadow: inset 0 0 0 0.5px color-mix(in srgb, var(--tile-label) 16%, transparent);
        font-family: Georgia, 'Times New Roman', serif;
        font-size: 1.1rem;
        color: var(--tile-label);

        &.current {
            color: $white;
        }

        // both centred on the tile, not offset as in a song row's narrow column
        .text {
            opacity: 1;
            transform: none;
        }

        .heart-icon {
            left: 0;
            transform: translateX(-1rem);

            // not the corner heart drawn over a track's album art
            .heart-button {
                position: static;
                width: 2rem;
                height: 2rem;
                background-color: transparent;
                opacity: 1;
            }
        }
    }

    .tags .title {
        font-size: 1.1rem;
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

            .note {
                font-family: Georgia, "Times New Roman", serif;
                font-style: italic;
                font-size: 0.9em;
                font-weight: 400;
                color: $gray1;
                margin-left: 0.5rem;
            }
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

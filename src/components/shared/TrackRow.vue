<template>
    <div
        class="songlist-item rounded-sm"
        :class="{
            current,
            contexton: menuOn,
            'no-index': hide_index,
            single: !$slots.columns,
            compact: !image,
            unavailable: peers.unavailable(track),
        }"
        @dblclick="$emit('playThis')"
        @contextmenu.prevent="showMenu"
    >
        <TrackIndex
            v-if="!isSmall && !hide_index"
            :index="index ?? ''"
            :is_fav="is_fav"
            :show-inline-fav-icon="work ? false : !track || settings.showInlineFavIcon"
            :current="!image && current"
            :playing="queue.playing"
            @click.stop
            @add-to-fav="toggleFav"
        />
        <div class="tracktitle flex">
            <div v-if="image" class="thumbnail" @click.prevent="$emit('playThis')">
                <img
                    :src="paths.images.thumb.small + image"
                    :style="blurhashStyle(track?.blurhash)"
                    class="album-art image rounded-sm"
                />
                <PlayingIndicator :active="current" :playing="current && queue.playing" />
            </div>
            <slot />
        </div>
        <slot name="columns" />
        <TrackDuration
            :duration="duration ?? track?.duration ?? 0"
            :help_text="track?.help_text"
            :is_fav="is_fav"
            :show-fav-icon="!isFavoritesPage"
            :show-inline-fav-icon="!!track && (settings.showInlineFavIcon || !!hide_index)"
            :highlight-favorite-tracks="settings.highlightFavoriteTracks"
            :no-menu="!track"
            @showMenu="showMenu"
            @toggleFav="toggleFav"
        />
    </div>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'

import { paths } from '@/config'
import { favType } from '@/enums'
import { showTrackContextMenu } from '@/helpers/contextMenuHandler'
import favoriteHandler from '@/helpers/favoriteHandler'
import { Track } from '@/interfaces'
import { isSmall } from '@/stores/content-width'
import usePeers from '@/stores/peers'
import useQueueStore from '@/stores/queue'
import useSettings from '@/stores/settings'
import blurhashStyle from '@/utils/blurhashStyle'

import PlayingIndicator from './SongItem/PlayingIndicator.vue'
import TrackDuration from './SongItem/TrackDuration.vue'
import TrackIndex from './SongItem/TrackIndex.vue'

// The shell of every track row: the number that gives way to a heart, the artwork, the row's text
// in the default slot (and further columns in `columns`), then the duration and the menu.
const props = defineProps<{
    // a row without one, such as a work's header, has no menu
    track?: Track
    // a work's header: the heart favorites the work on this album
    work?: { workhash: string; albumhash: string; is_favorite?: boolean }
    index?: number | string
    // the artwork; a row without one is shorter and shows the playing wave in place of its number
    image?: string | null
    // shown in place of the track's own
    duration?: number
    // drops the number column and shows the heart next to the duration
    hide_index?: boolean
    is_queue_track?: boolean
}>()

defineEmits<{
    (e: 'playThis'): void
}>()

const settings = useSettings()
const queue = useQueueStore()
const peers = usePeers()
const menuOn = ref(false)
const isFavoritesPage = useRoute().path.startsWith('/favorites')

const is_fav = ref(false)
watch(
    () => [props.track?.trackhash, props.work?.workhash, (props.work ?? props.track)?.is_favorite],
    () => (is_fav.value = (props.work ?? props.track)?.is_favorite ?? false),
    { immediate: true }
)

const current = computed(() => {
    if (!props.track) return false
    if (props.is_queue_track) return queue.currentindex == parseInt(props.index as string) - 1
    return queue.currenttrackhash == props.track.trackhash
})

function showMenu(e: MouseEvent) {
    if (props.track) showTrackContextMenu(e, props.track, menuOn)
}

function toggleFav() {
    const hash = props.work?.workhash ?? props.track?.trackhash
    if (!hash) return
    favoriteHandler(
        is_fav.value,
        props.work ? favType.work : favType.track,
        hash,
        () => (is_fav.value = true),
        () => (is_fav.value = false),
        props.work?.albumhash
    )
}
</script>

<style lang="scss">
// NOTE: CSS for responsiveness is at app-grid.scss
.songlist-item {
    display: grid;
    grid-template-columns: 1.75rem 1.25fr 1fr 1fr 7.5rem;
    align-items: center;
    justify-content: flex-start;
    gap: 1rem;
    font-weight: 500;
    line-height: 1.2;
    height: $song-item-height;
    user-select: none;
    padding-left: $small;
    position: relative;
    transition: background-color 0.2s ease-out;

    @include fav-index;

    &:hover {
        background-color: $gray;

        .song-duration.has_help_text {
            opacity: 0;
        }

        // INFO: Show help text on hover
        .song-duration.help-text {
            opacity: 1;
        }

        .options-and-duration .heart-icon.showInlineFavIcon {
            @include fav-revealed;
        }
    }

    .song-artists {
        width: fit-content;
        max-width: calc(100% - 10px);
    }

    > .tracktitle {
        position: relative;
        align-items: center;

        .thumbnail {
            margin-right: $medium;
            display: flex;
            flex-shrink: 0;

            .album-art {
                width: 3rem;
                height: 3rem;
                object-fit: cover;
                object-position: top left;
                cursor: pointer;
                z-index: 20;
                border-radius: 4px;
            }

            .now-playing-track-indicator {
                position: absolute;
                left: $small;
                top: $small;
                z-index: 20;
            }

            @include smallerPhones {
                margin-right: $small;
            }
        }
    }
}

.songlist-item.no-index {
    grid-template-columns: 1.25fr 1fr 1fr 7.5rem;
}

// the text is one column. Doubled class: page rules that lay out the columns of normal rows don't apply
.songlist-item.songlist-item.single {
    grid-template-columns: 1.75rem 1fr 7.5rem;

    &.no-index {
        grid-template-columns: 1fr 7.5rem;
    }

    // long text is cut short, not pushed past the duration
    > .tracktitle {
        min-width: 0;
    }
}

.songlist-item.compact {
    height: 3rem;
}

.songlist-item.current {
    background-color: $gray;
}

// on a linked server that can't be reached: greyer text, artwork untouched
.songlist-item.unavailable {
    > :not(.tracktitle),
    > .tracktitle > :not(.thumbnail) {
        opacity: 0.4;
    }
}

.songlist-item.contexton {
    background-color: $gray4 !important;
}
</style>

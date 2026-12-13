<template>
    <div class="album-work" :class="{ ruled }">
        <!-- a single-track work is one row, named as the work -->
        <TrackRow
            v-if="single"
            class="work-head"
            :track="movements[0]"
            :index="movements[0].track"
            :image="movements[0].image"
            @click="$emit('playThis', movements[0].trackhash)"
        >
            <RowText :title="work.name" :nickname="nickname" :sub="notes" :to="workLink" />
        </TrackRow>
        <template v-else>
            <TrackRow
                class="work-head"
                :work="{ workhash: work.workhash, albumhash, is_favorite: work.is_favorite }"
                :index="movements[0].track"
                :image="movements[0]?.image"
                :duration="work.duration ?? 0"
            >
                <RowText :title="work.name" :nickname="nickname" :sub="notes" :to="workLink">
                    <span class="play" @click.stop="$emit('playWork', work.workhash)">
                        <PlaySvg /> {{ $t('Common.Play') }}
                    </span>
                </RowText>
            </TrackRow>
            <TrackRow
                v-for="movement in movements"
                :key="movement.trackhash"
                class="movement"
                :track="movement"
                :index="movement.track"
                @click="$emit('playThis', movement.trackhash)"
            >
                <RowText :title="movement.movement_title" :note="movement.arrangement" />
            </TrackRow>
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

import { ClassicalWork } from '@/interfaces'
import { Routes } from '@/router'

import PlaySvg from '@/assets/icons/play.svg'
import RowText from '@/components/shared/SongItem/RowText.vue'
import TrackRow from '@/components/shared/TrackRow.vue'

const props = defineProps<{
    work: ClassicalWork
    albumhash: string
    // a line above: this work or the one before has movements
    ruled?: boolean
}>()

defineEmits<{
    // eslint-disable-next-line no-unused-vars
    (event: 'playThis', trackhash: string): void
    // eslint-disable-next-line no-unused-vars
    (event: 'playWork', workhash: string): void
}>()

const movements = computed(() => props.work.movements)
const single = computed(() => movements.value.length === 1)
const nickname = computed(() => props.work.nickname || props.work.subtitle)
const workLink = computed(() =>
    props.work.workhash
        ? { name: Routes.work, params: { token: props.work.workhash }, query: { albumhash: props.albumhash } }
        : undefined
)

// as the queue's work head: the movement a single track holds, the composer, the catalogue ids
const notes = computed(() =>
    [
        single.value ? props.work.excerpt : '',
        props.work.composer,
        ...props.work.catalogue_ids.map(id => id.name),
        props.work.arrangement,
    ]
        .filter(Boolean)
        .join(' · ')
)
</script>

<style lang="scss">
.album-work {
    &.ruled {
        border-top: solid 1px $gray5;
        margin-top: 0.5rem;
        padding-top: 0.5rem;
    }

    .songlist-item {
        cursor: pointer;
    }

    .work-head {
        .main {
            font-size: 1rem;
            font-weight: 600;
        }

        .sub {
            font-size: 0.9rem;
        }

        .play {
            display: inline-flex;
            align-items: center;
            gap: $smaller;
            margin-left: $small;
            font-size: 0.8rem;
            font-weight: 500;
            color: $gray1;
            opacity: 0;
            transition: opacity 0.2s ease-out;

            svg {
                height: 12px;
            }
        }

        &:hover .play {
            opacity: 1;
        }

        // a work's own row plays nothing: only its Play does
        &:not(:has(.options-icon)) {
            cursor: default;

            .song-duration {
                color: $gray1;
            }
        }
    }

    // the number sits under the work's artwork, centered on it, and the text lines up with the work's
    .movement.movement {
        grid-template-columns: 3rem 1fr 7.5rem;
        padding-left: calc(#{$small} + 2.75rem - #{$smaller});

        // no number on small screens: the text still starts where the work's does
        .isSmall & {
            padding-left: calc(#{$small} + 3rem + #{$medium});
        }

        .main {
            font-weight: 400;
        }
    }
}
</style>

<template>
    <div class="album-work" :class="{ ruled, 'ruled-below': ruledBelow }">
        <!-- a single-track work is one row, named as the work -->
        <TrackRow
            v-if="single"
            class="work-head"
            :track="movements[0]"
            :index="movements[0].track"
            :image="movements[0].image"
            @click="$emit('playThis', movements[0].trackhash)"
        >
            <RowText :title="work.name" :nickname="nickname">
                <template v-if="under.length" #sub>
                    <template v-for="(part, i) in under" :key="i">
                        <template v-if="i"> · </template>
                        <RouterLink v-if="part.to" :to="part.to" @click.stop>{{ part.text }}</RouterLink>
                        <template v-else>{{ part.text }}</template>
                    </template>
                </template>
            </RowText>
            <!-- a second column, as a normal track's artists: hidden with them on small screens -->
            <template v-if="catalogue" #columns>
                <div class="song-artists work-links ellip" @click.stop>
                    <RouterLink v-if="workLink" :to="workLink">{{ catalogue }}</RouterLink>
                    <template v-else>{{ catalogue }}</template>
                </div>
            </template>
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
import { isSmall } from '@/stores/content-width'

import PlaySvg from '@/assets/icons/play.svg'
import RowText from '@/components/shared/SongItem/RowText.vue'
import TrackRow from '@/components/shared/TrackRow.vue'

const props = defineProps<{
    work: ClassicalWork
    albumhash: string
    // a line above: this work or the one before has movements
    ruled?: boolean
    // a line below: the next row is a disc's bar
    ruledBelow?: boolean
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

const catalogue = computed(() => props.work.catalogue_ids.map(id => id.name).join(' · '))

// under a single-track work's title: the movement it holds, the arrangement, the composer,
// and the catalogue ids where they have no column of their own
const under = computed(() => {
    const { excerpt, composer, composer_hash, arrangement } = props.work
    return [
        { text: excerpt },
        { text: arrangement },
        { text: composer, to: composer_hash ? { name: Routes.artist, params: { hash: composer_hash } } : undefined },
        { text: isSmall.value ? catalogue.value : '' },
    ].filter(part => part.text)
})

// a work header's line
const notes = computed(() =>
    [single.value ? props.work.excerpt : '', props.work.composer, catalogue.value, props.work.arrangement]
        .filter(Boolean)
        .join(' · ')
)
</script>

<style lang="scss">
.album-work {
    // padding, not margin, above the line: the virtual list measures this box,
    // and a margin falls outside it, so the next row would sit that much too high
    &.ruled {
        padding-top: 0.5rem;

        &::before {
            content: '';
            display: block;
            border-top: solid 1px $gray5;
            margin-bottom: 0.5rem;
        }
    }

    &.ruled-below {
        padding-bottom: 0.5rem;

        &::after {
            content: '';
            display: block;
            border-top: solid 1px $gray5;
            margin-top: 0.5rem;
        }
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

    .work-links {
        font-size: 0.9rem;
        font-weight: 400;
        color: $gray1;
        cursor: default;
        // against the duration
        justify-self: end;

        a {
            color: inherit;

            &:hover {
                text-decoration: underline;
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

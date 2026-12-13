<template>
    <TrackRow
        :track="track"
        :index="index"
        :image="track.image"
        :hide_index="hide_index"
        :is_queue_track="is_queue_track"
        @playThis="$emit('playThis')"
    >
        <TrackTitle :track="track" @play="$emit('playThis')" />
        <template #columns>
            <div class="song-artists">
                <ArtistName :artists="track.artists" :albumartists="track.albumartists" />
            </div>
            <TrackAlbum
                :album="track.album || $t('Common.Unknown')"
                :albumhash="track.albumhash || ''"
                :hide_album="hide_album || false"
            />
        </template>
    </TrackRow>
</template>

<script setup lang="ts">
import { dropSources } from '@/enums'
import { Track } from '@/interfaces'

import ArtistName from './ArtistName.vue'
import TrackAlbum from './SongItem/TrackAlbum.vue'
import TrackTitle from './SongItem/TrackTitle.vue'
import TrackRow from './TrackRow.vue'

defineProps<{
    track: Track
    index: number | string
    hide_album?: boolean
    // drops the number column and shows the heart next to the duration
    hide_index?: boolean
    is_queue_track?: boolean
    droppable?: boolean
    is_last?: boolean
    source: dropSources
}>()

defineEmits<{
    (e: 'playThis'): void
    (e: 'trackDropped', source: dropSources, track: Track, newIndex: number, oldIndex: number): void
}>()
</script>

<template>
    <div class="workmovements">
        <TrackRow
            v-for="(movement, i) in work.movements"
            :key="movement.trackhash"
            :track="movement"
            :index="i + 1"
            :image="movement.image"
            @playThis="$emit('playThis', movement.trackhash)"
        >
            <RowText
                :title="movement.movement_title"
                :note="movement.arrangement"
                @click="$emit('playThis', movement.trackhash)"
            />
        </TrackRow>
    </div>
</template>

<script setup lang="ts">
import { ClassicalWork } from '@/interfaces'

import RowText from '@/components/shared/SongItem/RowText.vue'
import TrackRow from '@/components/shared/TrackRow.vue'

defineProps<{
    work: ClassicalWork
}>()

defineEmits<{
    // eslint-disable-next-line no-unused-vars
    (event: 'playThis', trackhash: string): void
}>()
</script>

<style lang="scss">
.workmovements {
    padding: 0.25rem 1rem 0 0.5rem;

    .row-text {
        cursor: pointer;
    }
}
</style>

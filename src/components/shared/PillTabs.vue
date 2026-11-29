<template>
    <div class="pilltabs">
        <button
            v-for="item in items"
            :key="item.key"
            :class="{ active: item.key === model }"
            :aria-pressed="item.key === model"
            @click="model = item.key"
        >
            {{ item.title }} <span v-if="item.count !== undefined" class="count">{{ item.count }}</span>
        </button>
    </div>
</template>

<script setup lang="ts">
defineProps<{ items: { key: string; title: string; count?: number }[] }>()
const model = defineModel<string>({ required: true })
</script>

<style lang="scss">
.pilltabs {
    display: flex;
    gap: $smaller;
    padding: $smaller;
    border-radius: 2rem;
    background-color: $gray5;

    button {
        border-radius: 2rem;
        padding: $small 1rem;
        background: transparent;
        color: $white;
        font-weight: 600;

        .count {
            margin-left: $smaller;
            font-weight: 500;
            opacity: 0.6;
        }

        &:hover {
            background-color: $gray4;
        }

        &.active {
            background-color: $white;
            color: $black;
        }
    }
}
</style>

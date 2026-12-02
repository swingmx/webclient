<template>
    <div
        class="editable-image"
        :class="{ editable, droptarget: dropping }"
        @click="onClick"
        @dragover="onDragOver"
        @dragleave="dropping = false"
        @drop="onDrop"
    >
        <slot />
        <template v-if="editable">
            <PasteTarget
                ref="target"
                :label="$t('EditableImage.PasteTarget')"
                @image="file => emit('image', file)"
                @enter="emit('enter')"
            />
            <div v-if="$slots.actions" class="image-actions">
                <slot name="actions" />
            </div>
        </template>
    </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { firstImage } from '@/utils/imageFiles'

import PasteTarget from './PasteTarget.vue'

const props = defineProps<{
    editable?: boolean
}>()

const emit = defineEmits<{
    (e: 'image', file: File): void
    (e: 'enter'): void
}>()

const target = ref<InstanceType<typeof PasteTarget>>()
const dropping = ref(false)

// a click on a button, or one a button sends to a file input, is not a click on the image
function onClick(e: MouseEvent) {
    if (!(e.target as Element).closest('button, input')) target.value?.focus()
}

function onDragOver(e: DragEvent) {
    if (!props.editable || !e.dataTransfer?.types.includes('Files')) return
    e.preventDefault()
    dropping.value = true
}

function onDrop(e: DragEvent) {
    dropping.value = false
    const file = firstImage(e.dataTransfer?.files)
    if (!props.editable || !file) return
    e.preventDefault()
    emit('image', file)
}
</script>

<style lang="scss">
// The picture is the first child; the host sizes and shapes it.
.editable-image {
    position: relative;
    outline: none;

    // transparent at rest, so focusing doesn't animate the ring in from another colour
    > :first-child {
        outline: 2px solid transparent;
        outline-offset: 4px;
    }

    // focused, the image takes a pasted one; a focused button on it does not count
    &.editable:has(.paste-target:focus) > :first-child {
        outline-color: var(--image-ring, #{$gray5});
    }

    // also while focused, where the focus colour would otherwise win
    &.droptarget > :first-child,
    &.editable.droptarget:has(.paste-target:focus) > :first-child {
        outline: 2px dashed var(--image-ring-drop, #{$gray1});
    }

    .image-actions {
        position: absolute;
        top: 0.5rem;
        right: 0.5rem;
        z-index: 2;
        display: flex;
        gap: 0.25rem;
        opacity: 0;
        transition: opacity 0.2s ease;

        button {
            display: grid;
            place-items: center;
            width: 2.25rem;
            height: 2.25rem;
            padding: 0;
            border-radius: 50%;
            background-color: rgba(0, 0, 0, 0.55);

            svg {
                width: 1.1rem;
                height: 1.1rem;
            }
        }
    }

    &:hover .image-actions,
    &:focus-within .image-actions {
        opacity: 1;
    }
}
</style>

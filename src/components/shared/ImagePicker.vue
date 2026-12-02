<template>
    <ImageCrop v-if="cropFile" :file="cropFile" :start="cropStart" @done="onCropped" @cancel="cropFile = null" />
    <div v-else class="image-picker" v-bind="$attrs">
        <button type="button" class="ip-thumb" :title="$t('ImagePicker.Change')" @click="input?.click()">
            <img v-if="shown" :src="shown" @error="failed = true" />
            <slot v-else name="placeholder"><div class="ip-placeholder"></div></slot>
            <div class="ip-hover">
                <svg class="ip-icon" viewBox="0 0 24 24">
                    <path d="M4 8h3l2-2.5h6L17 8h3v11H4z" />
                    <circle cx="12" cy="13" r="3.5" />
                </svg>
                <span>{{ $t('ImagePicker.Change') }}</span>
            </div>
        </button>
        <div class="ip-info">
            <div class="ip-title">
                {{ $t(model ? 'ImagePicker.NewImage' : 'ImagePicker.CurrentImage') }}
                <span v-if="model" class="ip-unsaved">{{ $t('ImagePicker.Unsaved') }}</span>
            </div>
            <div class="ip-help">{{ $t('ImagePicker.Help') }}</div>
            <div class="ip-actions">
                <button type="button" class="m-btn secondary" @click="input?.click()">
                    <svg class="ip-icon" viewBox="0 0 16 16"><path d="M8 11V3M4.5 6.5 8 3l3.5 3.5M3 13h10" /></svg>
                    {{ $t('ImagePicker.Upload') }}
                </button>
                <button v-if="model" type="button" class="m-btn secondary" @click="cropFile = original">
                    <svg class="ip-icon" viewBox="0 0 16 16"><path d="M4 1.5V12h10.5M1.5 4H12v10.5" /></svg>
                    {{ $t('ImagePicker.Crop') }}
                </button>
                <slot name="actions" />
            </div>
        </div>
        <input ref="input" type="file" accept="image/*" hidden @change="onPick" />
    </div>
    <Teleport v-if="dragging && frame" :to="frame">
        <div class="ip-drop">
            <svg class="ip-icon" viewBox="0 0 24 24"><path d="M12 4v13M6.5 11.5 12 17l5.5-5.5M5 20h14" /></svg>
            <div class="ip-drop-title">{{ $t('ImagePicker.DropTitle') }}</div>
            <div class="ip-drop-sub">{{ $t('ImagePicker.DropSubtitle') }}</div>
        </div>
    </Teleport>
</template>

<script setup lang="ts">
import { computed, getCurrentInstance, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { Crop } from '@/utils/crop'
import { firstImage } from '@/utils/imageFiles'

import ImageCrop from './ImageCrop.vue'

defineOptions({ inheritAttrs: false })

const props = defineProps<{
    // the saved image's url
    src?: string
    // an image to open in the crop step straight away
    file?: File | null
    // the cropped image waiting to be saved
    modelValue?: File | null
    // whether the crop step is showing, for the host to hide the rest of its dialog
    cropping?: boolean
}>()

const emit = defineEmits<{
    (e: 'update:modelValue', file: File | null): void
    (e: 'update:cropping', cropping: boolean): void
}>()

const model = computed({
    get: () => props.modelValue ?? null,
    set: file => emit('update:modelValue', file),
})

const input = ref<HTMLInputElement>()
const failed = ref(false)
const dragging = ref(false)
const frame = ref<HTMLElement | null>(null)
let dragDepth = 0

// the file being cropped, and the uncropped file and position behind the model, to adjust its crop
const cropFile = ref<File | null>(null)
const original = ref<File | null>(null)
const position = ref<Pick<Crop, 'zoom' | 'x' | 'y'>>()
const cropStart = computed(() => (cropFile.value === original.value ? position.value : undefined))

const preview = ref('')
const shown = computed(() => preview.value || (failed.value ? '' : props.src))

watch(cropFile, file => emit('update:cropping', !!file))
watch(() => props.src, () => (failed.value = false))
watch(
    model,
    file => {
        if (preview.value) URL.revokeObjectURL(preview.value)
        preview.value = file ? URL.createObjectURL(file) : ''
    },
    { immediate: true }
)

function onCropped(file: File, crop: Pick<Crop, 'zoom' | 'x' | 'y'>) {
    original.value = cropFile.value
    position.value = crop
    cropFile.value = null
    model.value = file
}

function onPick() {
    cropFile.value = firstImage(input.value?.files) || cropFile.value
    if (input.value) input.value.value = ''
}

function onPaste(e: ClipboardEvent) {
    const file = firstImage(e.clipboardData?.files)
    if (!file) return
    e.preventDefault()
    cropFile.value = file
}

function onDragEnter(e: Event) {
    e.preventDefault()
    if (!(e as DragEvent).dataTransfer?.types.includes('Files')) return
    dragDepth++
    dragging.value = true
}

function onDragLeave() {
    dragDepth = Math.max(0, dragDepth - 1)
    if (dragDepth === 0) dragging.value = false
}

function onDrop(e: Event) {
    e.preventDefault()
    dragDepth = 0
    dragging.value = false
    cropFile.value = firstImage((e as DragEvent).dataTransfer?.files) || cropFile.value
}

// the whole frame takes drops, the shell's header included
const dragEvents = {
    dragenter: onDragEnter,
    dragover: (e: Event) => e.preventDefault(),
    dragleave: onDragLeave,
    drop: onDrop,
}
const dragNames = ['dragenter', 'dragover', 'dragleave', 'drop'] as const

onMounted(() => {
    window.addEventListener('paste', onPaste)
    frame.value = (getCurrentInstance()?.proxy?.$el as Node | undefined)?.parentElement?.closest('.m-content') ?? null
    dragNames.forEach(name => frame.value?.addEventListener(name, dragEvents[name]))
    cropFile.value = props.file ?? null
})

onBeforeUnmount(() => {
    window.removeEventListener('paste', onPaste)
    dragNames.forEach(name => frame.value?.removeEventListener(name, dragEvents[name]))
    if (preview.value) URL.revokeObjectURL(preview.value)
})
</script>

<style lang="scss">
.ip-icon {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.5;
    stroke-linecap: round;
    stroke-linejoin: round;
}

.image-picker {
    display: flex;
    gap: 18px;
    align-items: flex-end;

    .ip-thumb {
        position: relative;
        display: block;
        width: 112px;
        height: 112px;
        flex-shrink: 0;
        padding: 0;
        border-radius: 12px;
        overflow: hidden;
        background: transparent;
        cursor: pointer;

        > img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        &:hover .ip-hover,
        &:focus-visible .ip-hover {
            opacity: 1;
        }
    }

    &.round .ip-thumb {
        border-radius: 50%;
    }

    .ip-placeholder {
        width: 100%;
        height: 100%;
        background: linear-gradient(135deg, $gray4, $gray);
    }

    .ip-hover {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 4px;
        background-color: rgba(0, 0, 0, 0.55);
        color: $white;
        font-size: 12px;
        font-weight: 600;
        opacity: 0;
        transition: opacity 0.15s ease;

        svg {
            width: 22px;
            height: 22px;
        }
    }

    .ip-info {
        display: flex;
        flex-direction: column;
        gap: 10px;
        min-width: 0;
    }

    .ip-title {
        display: flex;
        align-items: center;
        gap: 8px;
        font-size: 14px;
        font-weight: 600;
    }

    .ip-unsaved {
        padding: 1px 6px;
        font-size: 10px;
        font-weight: 700;
        letter-spacing: 0.06em;
        text-transform: uppercase;
        color: $orange;
        border: 1px solid rgba($orange, 0.3);
        border-radius: 5px;
    }

    .ip-help {
        font-size: 12px;
        line-height: 1.45;
        color: $gray1;
    }

    .ip-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
    }
}

.ip-drop {
    position: absolute;
    inset: 6px;
    z-index: 5;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 6px;
    border: 2px dashed $gray1;
    border-radius: 12px;
    background-color: rgba($black, 0.94);
    pointer-events: none;

    svg {
        width: 28px;
        height: 28px;
        margin-bottom: 4px;
    }

    .ip-drop-title {
        font-size: 15px;
        font-weight: 600;
    }

    .ip-drop-sub {
        font-size: 12px;
        color: $gray1;
    }
}
</style>

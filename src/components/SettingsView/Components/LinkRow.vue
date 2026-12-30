<template>
    <div class="item rounded-sm">
        <div class="texts">
            <input
                v-if="editing"
                ref="input"
                v-model="draft"
                class="rename"
                maxlength="100"
                @keydown.enter="save"
                @keydown.esc="editing = false"
                @blur="save"
            />
            <div v-else class="name">{{ name }}</div>
            <div class="stats"><slot /></div>
        </div>
        <div class="buttons">
            <PencilSvg class="pencil" :title="$t('Settings.LinkServer.Rename')" @click="edit" />
            <slot name="actions" />
        </div>
    </div>
</template>

<script setup lang="ts">
import { nextTick, onMounted, ref } from 'vue'

import PencilSvg from '@/assets/icons/pencil.svg'

const props = defineProps<{ name: string; edit?: boolean }>()
const emit = defineEmits<{ (e: 'rename', name: string): void }>()

const editing = ref(false)
const draft = ref('')
const input = ref<HTMLInputElement>()

async function edit() {
    draft.value = props.name
    editing.value = true
    await nextTick()
    input.value?.select()
}

// Enter is followed by a blur: only the first one saves
function save() {
    if (!editing.value) return

    editing.value = false
    const name = draft.value.trim()
    if (name && name !== props.name) emit('rename', name)
}

onMounted(() => props.edit && edit())
</script>

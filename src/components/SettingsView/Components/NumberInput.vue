<template>
    <div class="freenuminput rounded-sm">
        <div v-if="loading" class="spinner"></div>
        <input type="number" :value="props.value" @change="handleInput" />
    </div>
</template>

<script setup lang="ts">
import { useT } from '@/i18n';
import { useToast } from '@/stores/notification'
import { ref } from 'vue'

const { t } = useT();

const toast = useToast()

const props = defineProps<{
    value: number
    callback: (newValue: number) => Promise<boolean>
}>()

const loading = ref(false)

function handleInput(e: Event) {
    const newValue = (e.target as HTMLInputElement).valueAsNumber

    if (Number.isNaN(newValue)) {
        return toast.showError(t('Settings.NumberInput.InvalidNumber'))
    }

    if (newValue) {
        submit(newValue)
    }
}

async function submit(newValue: number) {
    const success = await props.callback(newValue)

    if (success) {
        toast.showSuccess(t('Settings.NumberInput.Updated'))
    } else {
        toast.showError(t('Settings.NumberInput.UpdateFailed'))
    }
}
</script>

<style lang="scss">
.freenuminput {
    height: 2rem;
    border: solid 1px $gray4;
    position: relative;

    input {
        font-size: 0.875rem;
        font-variant-numeric: tabular-nums;
        width: 4rem !important;
        border: none;
        outline: none;
        background-color: transparent;
        text-align: center;
        height: 100%;
    }

    .spinner {
        position: absolute;
        left: -2rem;
        top: 6px;

        border-color: $gray5;
        border-top-color: #fff;
    }

    input::-webkit-outer-spin-button,
    input::-webkit-inner-spin-button {
        -webkit-appearance: none;
        margin: 0;
    }

    /* Firefox */
    input[type='number'] {
        -moz-appearance: textfield;
    }
}
</style>

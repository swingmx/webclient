<template>
    <form
        id="playlist-update-modal"
        class="m-dialog playlist-modal"
        enctype="multipart/form-data"
        autocomplete="off"
        @submit.prevent="update_playlist"
    >
        <div class="m-body">
            <ImagePicker
                v-model="image"
                v-model:cropping="cropping"
                :src="playlist.has_image ? (playlist.image as string) : ''"
                :file="props.image"
            >
                <template #actions>
                    <button
                        v-if="!image && playlist.has_image"
                        type="button"
                        class="m-btn secondary"
                        @click="pStore.removeBanner()"
                    >
                        {{ $t('Profile.RemoveImage') }}
                    </button>
                </template>
            </ImagePicker>
            <template v-if="!cropping">
                <section>
                    <label class="m-label" for="modal-playlist-name-input">{{ $t('UpdatePlaylist.Name') }}</label>
                    <input
                        id="modal-playlist-name-input"
                        v-model="pname"
                        class="m-input"
                        type="text"
                        name="name"
                        spellcheck="false"
                        @keypress.enter.prevent="update_playlist"
                    />
                </section>

                <section v-if="image || playlist.has_image">
                    <label v-if="playlist.has_image && !playlist.settings.square_img" class="m-label">
                        {{ $t('Common.Settings') }}
                    </label>
                    <div class="boxed banner-settings">
                        <div>{{ $t('UpdatePlaylist.SquareCover') }}</div>
                        <Switch :state="playlist.settings.square_img || false" @click="pStore.toggleSquareImage" />
                    </div>
                    <div v-if="playlist.has_image && !playlist.settings.square_img" class="boxed banner-position-adjust">
                        <div class="t-center">{{ $t('UpdatePlaylist.ImagePosition', {pos: pStore.info.settings.banner_pos }) }}</div>
                        <div class="buttons">
                            <button @click.stop.prevent="pStore.minusBannerPos">
                                <ExpandSvg />
                            </button>
                            <button @click.stop.prevent="pStore.plusBannerPos">
                                <ExpandSvg />
                            </button>
                        </div>
                    </div>
                </section>
            </template>
        </div>
        <footer v-if="!cropping" class="m-footer">
            <button type="button" class="m-btn ghost" @click="emit('hideModal')">{{ $t('ConfirmModal.Cancel') }}</button>
            <button type="submit" class="m-btn primary">
                {{ clicked ? $t('Common.Saving') : $t('Common.Update') }}
            </button>
        </footer>
    </form>
</template>

<script setup lang="ts">
import { storeToRefs } from 'pinia'
import { onMounted, ref, watch } from 'vue'

import { updatePlaylist } from '@/requests/playlists'
import usePStore from '@/stores/pages/playlist'

import ExpandSvg from '@/assets/icons/expand.svg'

import ImagePicker from '../shared/ImagePicker.vue'
import Switch from '../SettingsView/Components/Switch.vue'
import { useT } from '@/i18n.js'

const props = defineProps<{
    image?: File | null
}>()

const { t } = useT()
const pStore = usePStore()
const { info: playlist } = storeToRefs(pStore)

const pname = ref(playlist.value.name)
// the cropped cover waiting to be saved
const image = ref<File | null>(null)
const cropping = ref(false)

onMounted(() => {
    ;(document.getElementById('modal-playlist-name-input') as HTMLElement | null)?.focus()
})

const emit = defineEmits<{
    (e: 'setTitle', title: string): void
    (e: 'hideModal'): void
}>()

emit('setTitle', t('Modal.UpdatePlaylist'))

// A cropped cover is square, so the playlist switches to a square cover.
watch(image, file => {
    if (!file) return
    pStore.setImage(URL.createObjectURL(file))
    pStore.setInitialBannerPos()
    if (!playlist.value.settings.square_img) pStore.toggleSquareImage()
})

let clicked = ref(false)

function update_playlist(e: Event) {
    const form = document.getElementById('playlist-update-modal') as HTMLFormElement
    const formData = new FormData(form)

    const name = formData.get('name') as string

    const nameChanged = name !== playlist.value.name
    const imgChanged = image.value !== undefined

    if (!nameChanged && !imgChanged) {
        emit('hideModal')
        return
    }

    clicked.value = true

    if (image.value) formData.set('image', image.value)
    formData.append('settings', JSON.stringify(pStore.info.settings))

    if (name && name.toString().trim() !== '') {
        updatePlaylist(playlist.value.id, formData, pStore).then(() => {
            emit('hideModal')
        })
    }
}

</script>

<style lang="scss">
.playlist-modal {
    .boxed {
        border: solid 1px $gray5;
        border-radius: 9px;
        color: $gray1;
        place-items: center;
        display: grid;
        grid-template-columns: 1fr max-content;
    }

    .banner-settings {
        font-weight: 500;
        padding: 12px;
        gap: $small;
        justify-items: start;
    }

    .banner-position-adjust {
        gap: 1rem;
        padding: $small 12px;

        .t-center {
            position: relative;
            font-weight: 500;
            font-variant-numeric: tabular-nums;
        }

        .buttons {
            display: grid;
            gap: $small;

            button {
                aspect-ratio: 1;
                height: 2rem;
                width: 2rem;
                border: none;
                background-color: $gray4;
                padding: 0;

                &:first-child {
                    transform: rotate(-90deg);
                }

                &:last-child {
                    transform: rotate(90deg);
                }

                &:hover {
                    background-color: $blue;
                }
            }
        }
    }
}
</style>

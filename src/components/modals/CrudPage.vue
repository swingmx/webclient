<template>
    <form v-if="delete" class="m-dialog" @submit.prevent="submit">
        <div class="m-body">{{ $t('CrudPage.DeleteDescription') }}</div>
        <footer class="m-footer">
            <button type="button" class="m-btn ghost" @click="emit('hideModal')">{{ $t('ConfirmModal.Cancel') }}</button>
            <button type="submit" class="m-btn destructive">{{ $t('CrudPage.DeleteButton') }}</button>
        </footer>
    </form>
    <form v-else class="m-dialog" @submit.prevent="submit" @paste="onPaste">
        <div v-if="cropFile" class="m-body">
            <ImageCrop :file="cropFile" @done="onCropped" @cancel="cropFile = null" />
        </div>
        <div v-show="!cropFile" class="m-body">
            <section v-if="collection">
                <div class="m-label">{{ $t('CrudPage.Image') }}</div>
                <div class="crud-image">
                    <img class="rounded-sm" v-if="preview" :src="preview" />
                    <div v-else class="empty"></div>
                    <div>
                        <div class="help">{{ $t('CrudPage.ImageHelp') }}</div>
                        <div class="actions">
                            <button type="button" class="m-btn secondary" @click="fileInput?.click()">
                                {{ $t('CrudPage.Upload') }}
                            </button>
                            <button
                                v-if="collection.extra.custom_image || image"
                                type="button"
                                class="m-btn secondary"
                                :disabled="image === 'grid'"
                                @click="image = 'grid'"
                            >
                                {{ $t('CrudPage.UseGrid') }}
                            </button>
                        </div>
                        <input ref="fileInput" type="file" accept="image/*" hidden @change="onPick" />
                    </div>
                </div>
            </section>
            <section>
                <label class="m-label" for="name">{{ $t('CrudPage.CollectionName') }}</label>
                <input id="name" class="m-input" type="text" autocomplete="off" :value="collection?.name" />
            </section>
            <section>
                <label class="m-label" for="description">{{ $t('CrudPage.Description') }}</label>
                <input
                    id="description"
                    class="m-input"
                    type="text"
                    autocomplete="off"
                    :value="collection?.extra.description"
                />
            </section>
        </div>
        <footer v-show="!cropFile" class="m-footer">
            <button type="button" class="m-btn ghost" @click="emit('hideModal')">{{ $t('ConfirmModal.Cancel') }}</button>
            <button type="submit" class="m-btn primary">
                {{ collection ? $t('CrudPage.Update') : $t('CrudPage.Create') }}
            </button>
        </footer>
    </form>
</template>

<script setup lang="ts">
import { computed, onBeforeUnmount, ref } from 'vue'

import { paths } from '@/config'
import { Collection } from '@/interfaces'
import { createNewCollection, deleteCollection, setCollectionImage, updateCollection } from '@/requests/collections'
import { firstImage } from '@/utils/imageFiles'
import useCollection from '@/stores/pages/collections'
import ImageCrop from '../shared/ImageCrop.vue'
import { router } from '@/router'
import { NotifType, Notification } from '@/stores/notification'
import { useT } from '@/i18n'

const { t } = useT();

const props = defineProps<{
    collection?: Collection
    hash?: string
    type?: string
    extra?: any
    delete?: boolean
    image?: File | null
}>()

const emit = defineEmits<{
    (e: 'hideModal'): void
    (e: 'setTitle', title: string): void
}>()

emit('setTitle', (props.collection ? (props.delete ? t('CrudPage.DeleteTitle') : t('CrudPage.UpdateTitle')) : t('CrudPage.NewTitle')) + t('CrudPage.CollectionTitle'))

// a picked or pasted file, or 'grid' to go back to the item grid
const image = ref<File | 'grid' | null>(null)
const fileInput = ref<HTMLInputElement>()
// an image waiting to be cropped; one pasted on the header opens straight in the crop
const cropFile = ref<File | null>(props.image ?? null)
const store = useCollection()

const picked = computed(() => (image.value instanceof File ? URL.createObjectURL(image.value) : ''))
const preview = computed(() => {
    if (picked.value) return picked.value
    if (image.value === 'grid') return ''
    if (store.localImage) return store.localImage
    return props.collection?.extra.image ? paths.images.collection + props.collection.extra.image : ''
})

onBeforeUnmount(() => picked.value && URL.revokeObjectURL(picked.value))

function onPick(e: Event) {
    const input = e.target as HTMLInputElement
    cropFile.value = firstImage(input.files)
    input.value = ''
}

function onCropped(file: File) {
    cropFile.value = null
    image.value = file
}

function onPaste(e: ClipboardEvent) {
    const file = props.collection && firstImage(e.clipboardData?.files)
    if (!file) return
    e.preventDefault()
    cropFile.value = file
}

async function submit(e: Event) {
    if (props.delete && props.collection) {
        const deleted = await deleteCollection(props.collection.id)
        if (deleted) {
            new Notification(t('CrudPage.DeleteNotification'), NotifType.Success)
            emit('hideModal')
            router.push('/')
        }
        return
    }

    e.preventDefault()
    const name = (e.target as any).elements['name'].value
    const description = (e.target as any).elements['description'].value

    // If the page is null, we are creating a new page
    if (props.collection == null) {
        const created = await createNewCollection(name, description, [
            {
                hash: props.hash as string,
                type: props.type as string,
                extra: props.extra,
            },
        ])

        if (created) {
            new Notification(t('CrudPage.CreateNotification'), NotifType.Success)
            emit('hideModal')
        }
    } else {
        const updatedPage = await updateCollection(props.collection, name, description)

        if (updatedPage) {
            props.collection.name = updatedPage.name
            props.collection.extra.description = updatedPage.extra.description

            if (image.value) {
                const extra = await setCollectionImage(props.collection.id, image.value === 'grid' ? undefined : image.value)
                if (extra) {
                    props.collection.extra = extra
                    // the server saves an uploaded file after it answers
                    if (store.localImage) URL.revokeObjectURL(store.localImage)
                    store.localImage = image.value === 'grid' ? null : URL.createObjectURL(image.value)
                }
            }
            new Notification(t('CrudPage.UpdateNotification'), NotifType.Success)
            emit('hideModal')
        }
    }
}
</script>

<style lang="scss">
.crud-image {
    display: flex;
    align-items: center;
    gap: 1rem;

    img,
    .empty {
        flex-shrink: 0;
        width: 5.5rem;
        height: 5.5rem;
        object-fit: cover;
    }

    .empty {
        background: repeating-linear-gradient(135deg, $gray4 0 6px, $gray5 6px 12px);
    }

    .help {
        font-size: 0.85rem;
        color: $gray1;
    }

    .actions {
        display: flex;
        gap: 0.5rem;
        margin-top: 0.75rem;
    }
}
</style>

<template>
    <form v-if="delete" class="m-dialog" @submit.prevent="submit">
        <div class="m-body">{{ $t('CrudPage.DeleteDescription') }}</div>
        <footer class="m-footer">
            <button type="button" class="m-btn ghost" @click="emit('hideModal')">{{ $t('ConfirmModal.Cancel') }}</button>
            <button type="submit" class="m-btn destructive">{{ $t('CrudPage.DeleteButton') }}</button>
        </footer>
    </form>
    <form v-else class="m-dialog" @submit.prevent="submit">
        <div class="m-body">
            <ImagePicker
                v-if="collection"
                v-model="image"
                v-model:cropping="cropping"
                :src="(onPage && store.localImage) || (collection.extra.image ? paths.images.collection + collection.extra.image : '')"
                :file="props.image"
            >
                <template #actions>
                    <button
                        v-if="collection.extra.custom_image || image"
                        type="button"
                        class="m-btn secondary"
                        :disabled="useGrid && !image"
                        @click="resetToGrid"
                    >
                        {{ $t('CrudPage.UseGrid') }}
                    </button>
                </template>
            </ImagePicker>
            <section v-show="!cropping">
                <label class="m-label" for="name">{{ $t('CrudPage.CollectionName') }}</label>
                <input id="name" class="m-input" type="text" autocomplete="off" :value="collection?.name" />
            </section>
            <section v-show="!cropping">
                <label class="m-label" for="description">{{ $t('CrudPage.Description') }}</label>
                <input
                    id="description"
                    class="m-input"
                    type="text"
                    autocomplete="off"
                    :value="collection?.extra.description"
                />
            </section>
            <section v-if="collection" v-show="!cropping" class="crud-toggle">
                <div>
                    <div>{{ $t('CrudPage.ShowInHome') }}</div>
                    <div class="help">{{ $t('CrudPage.ShowInHomeDesc') }}</div>
                </div>
                <Switch :state="showInHome" @click="showInHome = !showInHome" />
            </section>
        </div>
        <footer v-show="!cropping" class="m-footer">
            <button type="button" class="m-btn ghost" @click="emit('hideModal')">{{ $t('ConfirmModal.Cancel') }}</button>
            <button type="submit" class="m-btn primary">
                {{ collection ? $t('CrudPage.Update') : $t('CrudPage.Create') }}
            </button>
        </footer>
    </form>
</template>

<script setup lang="ts">
import { ref } from 'vue'

import { paths } from '@/config'
import { Collection } from '@/interfaces'
import { createNewCollection, deleteCollection, setCollectionImage, updateCollection } from '@/requests/collections'
import useCollection from '@/stores/pages/collections'
import ImagePicker from '../shared/ImagePicker.vue'
import Switch from '../SettingsView/Components/Switch.vue'
import { router, Routes } from '@/router'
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

// the cropped image waiting to be saved, or going back to the item grid
const image = ref<File | null>(null)
const useGrid = ref(false)
const cropping = ref(false)
const showInHome = ref(props.collection?.extra.show_in_home ?? true)
const store = useCollection()
// the collection's own page is open, not the list of collections
const onPage = router.currentRoute.value.name === Routes.collection

function resetToGrid() {
    image.value = null
    useGrid.value = true
}

async function submit(e: Event) {
    if (props.delete && props.collection) {
        const deleted = await deleteCollection(props.collection.id)
        if (deleted) {
            new Notification(t('CrudPage.DeleteNotification'), NotifType.Success)
            emit('hideModal')
            if (onPage) router.push({ name: Routes.collections })
        }
        return
    }

    e.preventDefault()
    const name = (e.target as any).elements['name'].value
    const description = (e.target as any).elements['description'].value

    // If the page is null, we are creating a new page
    if (props.collection == null) {
        const created = await createNewCollection(
            name,
            description,
            props.hash ? [{ hash: props.hash, type: props.type as string, extra: props.extra }] : []
        )

        if (created) {
            new Notification(t('CrudPage.CreateNotification'), NotifType.Success)
            emit('hideModal')
        }
    } else {
        const updatedPage = await updateCollection(props.collection, name, description, showInHome.value)

        if (updatedPage) {
            props.collection.name = updatedPage.name
            props.collection.extra.description = updatedPage.extra.description
            props.collection.extra.show_in_home = updatedPage.extra.show_in_home

            if (image.value || useGrid.value) {
                const extra = await setCollectionImage(props.collection.id, image.value ?? undefined)
                if (extra) {
                    props.collection.extra = extra
                    if (onPage) {
                        // the server saves an uploaded file after it answers
                        if (store.localImage) URL.revokeObjectURL(store.localImage)
                        store.localImage = image.value ? URL.createObjectURL(image.value) : null
                    }
                }
            }
            new Notification(t('CrudPage.UpdateNotification'), NotifType.Success)
            emit('hideModal')
        }
    }
}
</script>

<style lang="scss">
// outranks the dialog's own section layout, which stacks its children
.m-dialog .m-body section.crud-toggle {
    display: grid;
    grid-template-columns: 1fr max-content;
    align-items: center;
    gap: 1rem;
    font-size: 15px;
    color: $white;

    .help {
        margin-top: 2px;
        font-size: 14px;
        color: $gray1;
    }
}
</style>

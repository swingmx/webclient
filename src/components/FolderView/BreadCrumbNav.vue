<template>
    <div class="breadcrumb-nav">
        <div
            v-for="path in props.subPaths ? props.subPaths : subPaths"
            :key="path.path"
            class="path"
            :class="{ inthisfolder: path.active }"
            @click.prevent="$emit('navigate', path.path)"
        >
            <a class="text">{{ path.name }}</a>
            <!-- 👆 the a tag was misused to avoid rewriting css after moving this code to a component -->
        </div>
    </div>
</template>

<script setup lang="ts">
import { Ref, onMounted, onUpdated, ref, watch } from 'vue'

import { subPath } from '@/interfaces'
import { createSubPaths, focusElemByClass } from '@/utils'

import useSettings from '@/stores/settings'
import useFolder from '@/stores/pages/folder'
import usePeers from '@/stores/peers'

const props = defineProps<{
    subPaths?: subPath[]
}>()

const folder = useFolder()
const settings = useSettings()
const peers = usePeers()

const subPaths: Ref<subPath[]> = ref([])

let oldpath = ''

const getSubPaths = (newPath: string) => {
    const [path, subs] = createSubPaths(newPath, oldpath, folder.home)
    oldpath = path

    // a linked server's folders start with $peer/<id>: one crumb, with the server's name
    if (subs.length > 1 && subs[0].name === '$peer') {
        subs.splice(0, 2, { ...subs[1], name: peers.status[subs[1].name]?.name ?? subs[1].name })
    }

    subPaths.value = subs
}

// INFO: if there are no subPaths, watch the folder path
if (!(props.subPaths && props.subPaths.length)) {
    watch(
        () => [folder.path, folder.home] as const,
        ([newPath]) => {
            newPath = newPath as string
            if (newPath == undefined) return

            getSubPaths(newPath)
        }
    )
}

defineEmits<{
    (e: 'navigate', path: string): void
}>()

onUpdated(() => {
    if (settings.is_default_layout) {
        focusElemByClass('inthisfolder')
    }
})

onMounted(() => {
    if (props.subPaths != undefined) {
        return
    }

    getSubPaths(folder.path)
})
</script>

<style lang="scss">
.breadcrumb-nav {
    @include hideScrollbars;
}

.breadcrumb-nav {
    display: flex;
    gap: $smaller;

    .path {
        white-space: nowrap;
        margin: auto 0;
        cursor: pointer;
        display: flex;
        align-items: center;

        .text {
            font-size: 1rem;
            font-weight: 500;
            padding: $smaller $small;
            border-radius: $smaller;
            transition: background-color 0.2s ease-out;
        }

        &::before {
            content: '∕';
            margin-right: $smaller;
            color: $gray2;
            font-size: 1rem;
        }

        // &:first-child {
        //   display: none;
        // }

        &:last-child {
            padding-right: $smaller;
        }

        &:hover {
            .text {
                background-color: $gray;
            }
        }
    }

    .inthisfolder > .text {
        background-color: $gray;
        transition: all 0.5s;
    }
}
</style>

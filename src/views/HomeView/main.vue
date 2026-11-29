<template>
    <div class="homepageview content-page">
        <GenericHeader>
            <template #name>{{ classical ? $t('Views.ClassicalHome.Title') : $t('HomeView.Title') }}</template>
            <template #description>
                {{ classical ? $t('Views.ClassicalHome.Description') : getGreetings(auth.user.username) }}
            </template>
            <template v-if="settings.classical_on" #right>
                <PillTabs
                    v-model="settings.home_tab"
                    :items="[
                        { key: 'home', title: $t('HomeView.Title') },
                        { key: 'classical', title: $t('LeftSidebar.NavItems.Classical') },
                    ]"
                />
            </template>
        </GenericHeader>
        <ClassicalHome v-if="classical" />
        <template v-else>
            <Browse />

            <PageItem
                v-for="item in home.homepageItems"
                :key="item.path"
                :title="item.title || ''"
                :description="item.description"
                :items="item.items"
                :play-source="playSources.mix"
                :route="item.path"
                :see-all-text="item.seeAllText"
            />
        </template>
    </div>
</template>

<script setup lang="ts">
import { computed, defineAsyncComponent, nextTick, watch } from 'vue'
import useAuth from '@/stores/auth'
import useSettings from '@/stores/settings'

import { playSources } from '@/enums'
import { updateCardWidth } from '@/stores/content-width'
import useHome from '@/stores/home'
import updatePageTitle from '@/utils/updatePageTitle'

import Browse from '@/components/HomeView/Browse.vue'
import PageItem from '@/components/shared/CardScroller.vue'
import PillTabs from '@/components/shared/PillTabs.vue'
import GenericHeader from '@/components/shared/GenericHeader.vue'
import { useT } from '@/i18n'

const { t } = useT()
const home = useHome()
const auth = useAuth()
const settings = useSettings()
const ClassicalHome = defineAsyncComponent(() => import('@/views/ClassicalHome.vue'))

const classical = computed(() => settings.classical_on && settings.home_tab === 'classical')

function getGreetings(username: string) {
    username = username ? username : ''

    const date = new Date()
    const hour = date.getHours()

    if (hour <= 3) {
        return t('HomeView.Greetings.midnight')
    } else if (hour <= 5) {
        return t('HomeView.Greetings.dawn')
    } else if (hour <= 12) {
        return t('HomeView.Greetings.morning', { name: username })
    } else if (hour <= 17) {
        return t('HomeView.Greetings.afternoon', { name: username })
    } else {
        return t('HomeView.Greetings.evening', { name: username })
    }
}

function setTitle() {
    updatePageTitle(classical.value ? t('Views.ClassicalHome.Title') : t('HomeView.title'))
}

watch(
    classical,
    async () => {
        setTitle()
        if (classical.value) return
        await home.fetchAll()
        await nextTick()
        updateCardWidth()
    },
    { immediate: true }
)
</script>

<style lang="scss">
.homepageview {
    height: 100%;
    overflow: auto;

    .generichead {
        margin-bottom: 0;
    }
}
</style>

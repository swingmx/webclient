import { createApp } from "vue";
import { createPinia } from "pinia";

import { MotionPlugin } from "@vueuse/motion";
import WrapBalancer from "vue-wrap-balancer";

import {
  RecycleScroller,
  DynamicScroller,
  DynamicScrollerItem,
  // @ts-ignore
} from "vue-virtual-scroller";
import VWave from "v-wave";
import { autoAnimatePlugin } from "@formkit/auto-animate/vue";
import piniaPluginPersistedstate from "pinia-plugin-persistedstate";

import App from "./App.vue";
import { router } from "./router";
import { setupPageCache } from "./composables/pageCache";
import vTooltip from "./directives/vTooltip";

import "./assets/scss/index.scss";
import "vue-virtual-scroller/dist/vue-virtual-scroller.css";

import i18n from "./i18n";

const pinia = createPinia();
pinia.use(piniaPluginPersistedstate);
const app = createApp(App);

app.use(pinia);
app.use(router);
setupPageCache(router);
app.use(autoAnimatePlugin);
app.use(VWave, {});
app.use(i18n);
app.use(MotionPlugin);

app.directive("tooltip", vTooltip);

app.component("WrapBalancer", WrapBalancer);
app.component("RecycleScroller", RecycleScroller);
app.component("DynamicScroller", DynamicScroller);
app.component("DynamicScrollerItem", DynamicScrollerItem);

// INFO: The server answers 404 for a cover that is still on its way. A transparent pixel replaces the
// browser's broken-image mark, so the blurhash behind the image stays visible. ImageLoader's images are
// left alone: they stay hidden until loaded and a pixel would count as loaded.
const BLANK = "data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==";
document.addEventListener(
    "error",
    e => {
        const img = e.target;
        if (img instanceof HTMLImageElement && !img.classList.contains("il-image")) img.src = BLANK;
    },
    true
);

app.mount("#app");
<template>
  <v-card>
    <template v-slot:prepend>
      <v-icon size="xx-small">{{ getFaPrefix('fa-database') }}</v-icon>
    </template>
    <template v-slot:append>
      <ToolbarTooltipButton  icon="fa-close" tooltip="Close" variant="text" @click="emits('close')" />
    </template>
    <template v-slot:title>
      <v-card-subtitle class="pt-1 pl-4" style="text-transform: uppercase;">
        Readme
      </v-card-subtitle>
    </template>
    <div class="ml-8 mr-8 mb-8" v-html="innerHtml"></div>
  </v-card>
</template>
<script setup lang="ts">
import markdownit from 'markdown-it';
import { Readme } from '@scrypted/types';
import { getDeviceFromId } from '@/util/id-device';
import { asyncComputed } from '@/common/async-computed';
import { getFaPrefix } from '@/common/device-icons';
import { getLineHintColor } from '@/common/colors';
import hljs from 'highlight.js/lib/core';
import typescript from 'highlight.js/lib/languages/typescript';

hljs.registerLanguage('typescript', typescript);

const props = defineProps<{
  id: string;
}>();

const emits = defineEmits<{
  (event: 'close'): void;
}>();

const device = getDeviceFromId<Readme>(() => props.id);

// Actual default values
// The 'commonmark' preset does not include the table rule (tables are a
// GFM extension), so README tables rendered as raw pipes. Enable just
// the table rule; other rendering (including html: true) is unchanged.
const mdit = markdownit('commonmark', {
  html: true,
  linkify: true,
  typographer: true,
  highlight(str: string, lang: string, attrs: string): string {
    if (lang && hljs.getLanguage(lang)) {
      try {
        return '<pre><code class="hljs">' +
          hljs.highlight(str, { language: lang, ignoreIllegals: true }).value +
          '</code></pre>';
      } catch (__) { }
    }

    return '<pre><code class="hljs">' + mdit.utils.escapeHtml(str) + '</code></pre>';
  }
}).enable('table');

const innerHtml = asyncComputed({
  async get() {
    const md = await device.value.getReadmeMarkdown();
    const ret = mdit.render(md);
    return ret;
  },
  default: '',
  watch: {
    device: () => device.value,
  },
});

const lineHintColor= getLineHintColor();
</script>
<style scoped>
:deep(ul),
:deep(ol) {
  margin-left: 24px;
  margin-bottom: 12px;
}

:deep(h1),
:deep(h2),
:deep(h3),
:deep(h4),
:deep(h5),
:deep(h6) {
  font-weight: 400;
  margin-bottom: 12px;
  margin-top: 12px;
}

:deep(code:not(.hljs)) {
  background-color: v-bind('lineHintColor');
  text-wrap: wrap;
}

:deep(img) {
  max-width: 100%;
}

:deep(table) {
  border-collapse: collapse;
  display: block;
  margin-bottom: 12px;
  max-width: 100%;
  overflow-x: auto;
}

:deep(th),
:deep(td) {
  border: 1px solid v-bind('lineHintColor');
  padding: 8px 12px;
  text-align: left;
}

:deep(th) {
  background-color: v-bind('lineHintColor');
}
</style>

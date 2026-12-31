<script setup lang="ts">
import { withBase } from 'vitepress'
import { data as groups } from '../protocols.data'

function href(link: string) {
  return withBase(link)
}
</script>

<template>
  <div v-if="groups.length" class="doc-index">
    <section v-for="group in groups" :key="group.link || group.title" class="doc-group">
      <h3 class="doc-group-title">
        <a v-if="group.link" :href="href(group.link)">{{ group.title }}</a>
        <span v-else>{{ group.title }}</span>
        <span class="doc-group-count">{{ group.docs.length }}</span>
      </h3>
      <div class="doc-grid">
        <a v-for="doc in group.docs" :key="doc.link" class="doc-card" :href="href(doc.link)">
          <strong>{{ doc.title }}</strong>
          <span v-if="doc.description">{{ doc.description }}</span>
          <em>查看文档 →</em>
        </a>
      </div>
    </section>
  </div>
  <div v-else class="doc-empty">
    还没有文档。在 <code>docs/protocols/</code> 下放入 Markdown 文件后会自动显示在这里。
  </div>
</template>

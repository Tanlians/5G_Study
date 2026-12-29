<script setup lang="ts">
import { withBase } from 'vitepress'
import content from '../../content.json'

const rows = content.lessons.flatMap((part) =>
  part.items.map((item) => ({
    ...item,
    stage: part.stage,
    link: withBase(`/lessons/${item.slug}.html`)
  }))
)
</script>

<template>
  <table class="curriculum-table">
    <thead>
      <tr>
        <th>课程</th>
        <th>主题</th>
        <th>阶段</th>
        <th>状态</th>
      </tr>
    </thead>
    <tbody>
      <tr v-for="row in rows" :key="row.slug">
        <td>
          <a :href="row.link">{{ row.num }} · {{ row.title }}</a>
        </td>
        <td>{{ row.summary }}</td>
        <td>{{ row.stage }}</td>
        <td>
          <span class="status-pill" :class="row.status">
            {{ row.status === 'complete' ? '完整' : '大纲' }}
          </span>
        </td>
      </tr>
    </tbody>
  </table>
</template>

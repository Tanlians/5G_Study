<script setup lang="ts">
import { withBase } from 'vitepress'
import content from '../../content.json'

const steps = content.lessons.map((part, index) => {
  const first = part.items[0]
  const last = part.items[part.items.length - 1]
  const range = first.num === last.num ? `Lesson ${first.num}` : `Lesson ${first.num}–${last.num}`

  return {
    num: String(index + 1).padStart(2, '0'),
    title: part.pathTitle,
    description: part.pathDescription,
    meta: range,
    link: withBase(`/lessons/${first.slug}.html`)
  }
})
</script>

<template>
  <div class="path-grid">
    <a v-for="step in steps" :key="step.num" class="path-card" :href="step.link">
      <span class="path-num">{{ step.num }}</span>
      <h3>{{ step.title }}</h3>
      <p>{{ step.description }}</p>
      <span class="path-meta">{{ step.meta }} →</span>
    </a>
  </div>
</template>

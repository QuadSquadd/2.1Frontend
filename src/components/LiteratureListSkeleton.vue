<script setup lang="ts">
import { BookOpen } from '@lucide/vue'

withDefaults(defineProps<{
  count?: number
  loadingLabel?: string
}>(), {
  count: 10,
  loadingLabel: 'Items laden...',
})
</script>

<template>
  <div class="literature-list skeleton-list" role="status" aria-busy="true">
    <span class="visually-hidden">{{ loadingLabel }}</span>
    <article v-for="skeleton in count" :key="skeleton" class="skeleton-item skeleton-item--icon" aria-hidden="true">
      <span class="skeleton-icon">
        <BookOpen :size="24" :stroke-width="1.7" />
      </span>
      <div class="skeleton-content">
        <div class="skeleton-meta">
          <span class="skeleton-shape skeleton-type"></span>
          <span class="skeleton-shape skeleton-level"></span>
        </div>
        <div class="skeleton-shape skeleton-title"></div>
        <div class="skeleton-shape skeleton-author"></div>
        <div class="skeleton-description">
          <span class="skeleton-shape"></span>
          <span class="skeleton-shape"></span>
          <span class="skeleton-shape"></span>
        </div>
        <div class="skeleton-genres">
          <span class="skeleton-shape"></span>
          <span class="skeleton-shape"></span>
          <span class="skeleton-shape"></span>
        </div>
        <div class="skeleton-shape skeleton-control"></div>
      </div>
    </article>
  </div>
</template>

<style scoped>
.literature-list {
  margin-top: 30px;
}

.visually-hidden {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip: rect(0, 0, 0, 0);
  white-space: nowrap;
  clip-path: inset(50%);
}

.skeleton-item {
  padding: 24px 2px 26px;
  border-bottom: 1px solid #d7dbd0;
}

.skeleton-item--icon {
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr);
  gap: 18px;
}

.skeleton-icon {
  display: grid;
  width: 44px;
  height: 44px;
  place-items: center;
  border-radius: 4px;
  background: #e4efdc;
  color: #174537;
}

.skeleton-content {
  min-width: 0;
}

.skeleton-meta {
  display: flex;
  gap: 18px;
  margin-bottom: 8px;
}

.skeleton-shape {
  display: block;
  border-radius: 2px;
  background: linear-gradient(100deg, #e2e4dc 20%, #f0f1eb 45%, #e2e4dc 70%);
  background-size: 200% 100%;
  animation: skeleton-shimmer 1.5s ease-in-out infinite;
}

.skeleton-type,
.skeleton-level {
  height: 11px;
}

.skeleton-type {
  width: 76px;
}

.skeleton-level {
  width: 68px;
}

.skeleton-title {
  width: min(60%, 420px);
  height: 31px;
}

.skeleton-author {
  width: 22%;
  height: 14px;
  margin-top: 5px;
}

.skeleton-description {
  display: grid;
  gap: 8px;
  max-width: 720px;
  margin-top: 12px;
}

.skeleton-description .skeleton-shape {
  height: 14px;
}

.skeleton-description .skeleton-shape:nth-child(2) {
  width: 92%;
}

.skeleton-description .skeleton-shape:nth-child(3) {
  width: 68%;
}

.skeleton-genres {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 12px;
}

.skeleton-genres .skeleton-shape {
  width: 58px;
  height: 22px;
  border-radius: 3px;
}

.skeleton-genres .skeleton-shape:nth-child(2) {
  width: 76px;
}

.skeleton-genres .skeleton-shape:nth-child(3) {
  width: 64px;
}

.skeleton-control {
  width: 150px;
  height: 40px;
  margin-top: 16px;
}

@media (max-width: 600px) {
  .skeleton-item--icon {
    grid-template-columns: 38px minmax(0, 1fr);
    gap: 12px;
  }

  .skeleton-icon {
    width: 38px;
    height: 38px;
  }

  .skeleton-author {
    width: 45%;
  }

  .skeleton-title {
    width: 88%;
  }
}

@keyframes skeleton-shimmer {
  from {
    background-position: 100% 0;
  }

  to {
    background-position: -100% 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .skeleton-shape {
    animation: none;
  }
}
</style>

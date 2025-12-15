<template>
  <picture v-if="useWebP && webpSrc">
    <!-- WebP 格式 (现代浏览器) -->
    <source :srcset="webpSrc" type="image/webp" />
    <!-- 原始格式 (回退) -->
    <img
      :src="src"
      :alt="alt"
      :class="imgClass"
      :style="imgStyle"
      :loading="lazy ? 'lazy' : 'eager'"
      @load="onLoad"
      @error="onError"
    />
  </picture>
  
  <img
    v-else
    :src="src"
    :alt="alt"
    :class="imgClass"
    :style="imgStyle"
    :loading="lazy ? 'lazy' : 'eager'"
    @load="onLoad"
    @error="onError"
  />
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import type { StyleValue } from 'vue'

interface Props {
  src: string
  alt?: string
  lazy?: boolean
  useWebP?: boolean
  imgClass?: string
  imgStyle?: StyleValue
}

const props = withDefaults(defineProps<Props>(), {
  alt: '',
  lazy: true,
  useWebP: true,
  imgClass: '',
  imgStyle: ''
})

const emit = defineEmits<{
  load: []
  error: [Error]
}>()

const isLoaded = ref(false)
const hasError = ref(false)

/**
 * 生成 WebP 路径
 * 例: /images/logo.png → /images/logo.webp
 */
const webpSrc = computed(() => {
  if (!props.src) return null
  
  const lastDot = props.src.lastIndexOf('.')
  if (lastDot === -1) return null
  
  return props.src.substring(0, lastDot) + '.webp'
})

/**
 * 图片加载成功
 */
function onLoad() {
  isLoaded.value = true
  emit('load')
}

/**
 * 图片加载失败
 */
function onError(event: Event) {
  hasError.value = true
  emit('error', new Error('图片加载失败'))
}
</script>

<style scoped>
/* 占位符样式 */
img {
  max-width: 100%;
  height: auto;
  display: block;
}

/* 懒加载淡入效果 */
img[loading="lazy"] {
  opacity: 0;
  transition: opacity 0.3s ease-in-out;
}

img[loading="lazy"].loaded {
  opacity: 1;
}
</style>

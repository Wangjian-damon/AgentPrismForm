<script setup lang="ts">
import { computed, inject, ref, unref, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'
import {
  FORM_UI_HOST_HANDLERS_KEY,
  type FormUiHostHandlers,
} from '@agentprismform/render-ui'

const props = defineProps<{ item: FormItem; field: any; formCore: any }>()
const emit = defineEmits(['change'])

const hostHandlersInjected = inject<
  FormUiHostHandlers | null | { value: FormUiHostHandlers | null }
>(FORM_UI_HOST_HANDLERS_KEY, null)

const urls = ref<string[]>(normalizeUrls(props.field?.value))
const busy = ref(false)
const hostError = ref('')

watch(
  () => props.field?.value,
  (v) => {
    urls.value = normalizeUrls(v)
  },
)

const maxCount = computed(() => Number(props.item.props?.maxCount) || 1)
const canAdd = computed(
  () => urls.value.length < maxCount.value && !props.field?.disabled && !busy.value,
)

function normalizeUrls(v: unknown): string[] {
  if (Array.isArray(v)) return v.map(String).filter(Boolean)
  if (typeof v === 'string' && v) return [v]
  return []
}

async function onPick(e: Event) {
  const input = e.target as HTMLInputElement
  const files = Array.from(input.files || [])
  input.value = ''
  if (!files.length || props.field?.disabled) return
  const room = maxCount.value - urls.value.length
  const slice = files.slice(0, Math.max(0, room))
  if (!slice.length) return

  hostError.value = ''
  busy.value = true
  try {
    const host = unref(hostHandlersInjected)
    let next: string[]
    if (host?.uploadFile) {
      const uploaded: string[] = []
      for (const file of slice) {
        const res = await host.uploadFile(
          { name: file.name, size: file.size, raw: file },
          { item: props.item },
        )
        if (!res?.url) throw new Error('上传未返回 url')
        uploaded.push(res.url)
      }
      next = [...urls.value, ...uploaded]
    } else {
      // 未注入宿主：仅本地预览，不伪造成功调用 uploadApi
      next = [...urls.value, ...slice.map((file) => URL.createObjectURL(file))]
    }
    urls.value = next
    emit('change', { value: next, eventType: 'pickChange' })
  } catch (err: any) {
    hostError.value = err?.message || '上传失败'
  } finally {
    busy.value = false
  }
}

function removeAt(index: number) {
  if (props.field?.disabled) return
  const merged = urls.value.filter((_, i) => i !== index)
  urls.value = merged
  emit('change', { value: merged, eventType: 'pickChange' })
}
</script>

<template>
  <div class="ctrl-upload-wrap">
    <div class="ctrl-upload">
      <div v-for="(url, index) in urls" :key="url + index" class="ctrl-upload-thumb">
        <img :src="url" alt="" />
        <button
          v-if="!field?.disabled"
          type="button"
          class="ctrl-upload-remove"
          aria-label="删除图片"
          @click="removeAt(index)"
        >
          ×
        </button>
      </div>
      <label v-if="canAdd" class="ctrl-upload-add">
        <span>+</span>
        <span class="ctrl-upload-hint">{{ busy ? '…' : item.placeholder || '上传' }}</span>
        <input
          type="file"
          accept="image/*"
          :multiple="maxCount > 1"
          hidden
          @change="onPick"
        />
      </label>
    </div>
    <div v-if="hostError" class="ctrl-upload-error">{{ hostError }}</div>
  </div>
</template>

<style scoped>
.ctrl-upload-wrap { width: 100%; }
.ctrl-upload { display: flex; flex-wrap: wrap; gap: 8px; }
.ctrl-upload-thumb {
  position: relative; width: 64px; height: 64px; border-radius: 6px; overflow: hidden;
  background: #f5f5f5;
}
.ctrl-upload-thumb img { width: 100%; height: 100%; object-fit: cover; display: block; }
.ctrl-upload-remove {
  position: absolute; top: 2px; right: 2px; width: 18px; height: 18px; border: none;
  border-radius: 50%; background: rgba(0,0,0,.55); color: #fff; font-size: 12px;
  line-height: 18px; cursor: pointer; padding: 0;
}
.ctrl-upload-add {
  width: 64px; height: 64px; border: 1px dashed #d9d9d9; border-radius: 6px;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
  color: #999; font-size: 20px; cursor: pointer; gap: 2px;
}
.ctrl-upload-hint { font-size: 11px; line-height: 1; }
.ctrl-upload-error { font-size: 11px; color: #e74c3c; margin-top: 4px; }
</style>

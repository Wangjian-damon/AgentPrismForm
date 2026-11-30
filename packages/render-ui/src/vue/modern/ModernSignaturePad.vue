<script setup lang="ts">
/**
 * 零依赖自研 Canvas 电子手写签名板（支持鼠标与触控 Pointer 事件 + Retina 高清绘制）。
 */
import { computed, inject, nextTick, ref, unref, watch } from 'vue'
import ModernBottomSheet from './ModernBottomSheet.vue'
import { MODERN_LOCALE_KEY, getModernMessages, normalizeModernLocale } from './skins'

const props = withDefaults(
  defineProps<{
    visible: boolean
    title?: string
  }>(),
  {
    title: '',
  },
)

const injectedLocale = inject(MODERN_LOCALE_KEY, 'zh-CN')
const msg = computed(() => getModernMessages(normalizeModernLocale(unref(injectedLocale))))

const emit = defineEmits<{
  (e: 'update:visible', v: boolean): void
  (e: 'confirm', dataUrl: string): void
}>()

const canvasRef = ref<HTMLCanvasElement | null>(null)
const hasInk = ref(false)
let drawing = false
let ctx: CanvasRenderingContext2D | null = null

function initCanvas() {
  const el = canvasRef.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const dpr = Math.max(window.devicePixelRatio || 1, 2)
  const w = Math.max(280, Math.round(rect.width || 320))
  const h = 190
  el.width = w * dpr
  el.height = h * dpr
  ctx = el.getContext('2d')
  if (!ctx) return
  ctx.scale(dpr, dpr)
  ctx.fillStyle = '#FFFFFF'
  ctx.fillRect(0, 0, w, h)
  ctx.strokeStyle = '#0F172A'
  ctx.lineWidth = 2.6
  ctx.lineCap = 'round'
  ctx.lineJoin = 'round'
  hasInk.value = false
}

watch(
  () => props.visible,
  async (v) => {
    if (v) {
      await nextTick()
      initCanvas()
    }
  },
)

function getPoint(e: PointerEvent) {
  const el = canvasRef.value!
  const rect = el.getBoundingClientRect()
  return { x: e.clientX - rect.left, y: e.clientY - rect.top }
}

function onPointerDown(e: PointerEvent) {
  if (!ctx || !canvasRef.value) return
  canvasRef.value.setPointerCapture?.(e.pointerId)
  drawing = true
  const pt = getPoint(e)
  ctx.beginPath()
  ctx.moveTo(pt.x, pt.y)
  ctx.lineTo(pt.x + 0.1, pt.y + 0.1)
  ctx.stroke()
  hasInk.value = true
}

function onPointerMove(e: PointerEvent) {
  if (!drawing || !ctx) return
  const pt = getPoint(e)
  ctx.lineTo(pt.x, pt.y)
  ctx.stroke()
}

function onPointerUp() {
  drawing = false
}

function onClear() {
  initCanvas()
}

function onConfirm() {
  if (!canvasRef.value || !hasInk.value) return
  const dataUrl = canvasRef.value.toDataURL('image/png')
  emit('confirm', dataUrl)
  emit('update:visible', false)
}
</script>

<template>
  <ModernBottomSheet
    :visible="visible"
    :title="title || msg.signatureTitle"
    :show-confirm="true"
    :confirm-text="msg.signatureConfirm"
    @update:visible="emit('update:visible', $event)"
    @confirm="onConfirm"
  >
    <div class="fs-sig" data-testid="modern-signature-pad">
      <div class="fs-sig__hint">{{ msg.signatureHint }}</div>
      <div class="fs-sig__box">
        <canvas
          ref="canvasRef"
          class="fs-sig__canvas"
          @pointerdown="onPointerDown"
          @pointermove="onPointerMove"
          @pointerup="onPointerUp"
          @pointercancel="onPointerUp"
        />
        <span v-if="!hasInk" class="fs-sig__watermark">{{ msg.signatureWatermark }}</span>
      </div>
      <div class="fs-sig__actions">
        <button type="button" class="fs-sig__clear" @click="onClear">{{ msg.signatureClear }}</button>
        <span class="fs-sig__tip">{{ hasInk ? msg.signatureReadyTip : msg.signatureEmptyTip }}</span>
      </div>
    </div>
  </ModernBottomSheet>
</template>

<style scoped>
.fs-sig {
  padding: 14px 16px 20px;
}
.fs-sig__hint {
  font-size: 12px;
  color: #64748b;
  margin-bottom: 10px;
}
.fs-sig__box {
  position: relative;
  border: 1.5px dashed #cbd5e1;
  border-radius: 12px;
  background: #ffffff;
  overflow: hidden;
  height: 190px;
}
.fs-sig__canvas {
  width: 100%;
  height: 190px;
  display: block;
  touch-action: none;
  cursor: crosshair;
}
.fs-sig__watermark {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  font-weight: 700;
  letter-spacing: 0.3em;
  color: rgba(148, 163, 184, 0.28);
  pointer-events: none;
}
.fs-sig__actions {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 10px;
}
.fs-sig__clear {
  border: 1px solid #cbd5e1;
  background: #ffffff;
  color: #334155;
  border-radius: 7px;
  padding: 5px 12px;
  font-size: 12px;
  cursor: pointer;
}
.fs-sig__tip {
  font-size: 11.5px;
  color: #64748b;
}
</style>

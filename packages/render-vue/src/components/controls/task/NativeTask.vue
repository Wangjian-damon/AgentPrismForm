<script setup lang="ts">
/**
 * 原生页面 Task
 * - signature → Canvas 签名板
 * - map → 地图占位
 * - 其余 → 模拟确认弹窗（checkCard, wxBill, signDoc, auth_contract, bank_bill_files, xinge_authorize）
 */
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'
import { completeTask } from '@agentprismform/render-task'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
}>()

const taskType = computed(() => (props.item.props as any)?.taskType as string || '')

// ─── signature ────────────────────────────────────────────────
const sigVisible = ref(false)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const isDrawing = ref(false)
const ctx = ref<CanvasRenderingContext2D | null>(null)
const hasDrawn = ref(false)

function openSignature() {
  sigVisible.value = true
  hasDrawn.value = false
  nextTick(() => {
    const cvs = canvasRef.value
    if (!cvs) return
    const dpr = window.devicePixelRatio || 1
    const rect = cvs.getBoundingClientRect()
    cvs.width = rect.width * dpr
    cvs.height = rect.height * dpr
    const c = cvs.getContext('2d')!
    c.scale(dpr, dpr)
    c.strokeStyle = '#333'
    c.lineWidth = 3
    c.lineCap = 'round'
    c.lineJoin = 'round'
    ctx.value = c
  })
}

function getPos(e: MouseEvent | TouchEvent) {
  const cvs = canvasRef.value!
  const rect = cvs.getBoundingClientRect()
  const clientX = 'touches' in e ? e.touches[0].clientX : e.clientX
  const clientY = 'touches' in e ? e.touches[0].clientY : e.clientY
  return { x: clientX - rect.left, y: clientY - rect.top }
}

function onStart(e: MouseEvent | TouchEvent) {
  e.preventDefault()
  isDrawing.value = true
  hasDrawn.value = true
  const { x, y } = getPos(e)
  ctx.value!.beginPath()
  ctx.value!.moveTo(x, y)
}
function onMove(e: MouseEvent | TouchEvent) {
  e.preventDefault()
  if (!isDrawing.value) return
  const { x, y } = getPos(e)
  ctx.value!.lineTo(x, y)
  ctx.value!.stroke()
}
function onEnd() {
  isDrawing.value = false
}
function clearSignature() {
  const cvs = canvasRef.value!
  const c = ctx.value!
  c.clearRect(0, 0, cvs.width, cvs.height)
  hasDrawn.value = false
}
function confirmSignature() {
  const dataUrl = canvasRef.value!.toDataURL('image/png')
  sigVisible.value = false
  completeTask(props.formCore, props.item.key, {
    signatureDataUrl: dataUrl,
    _completed: true,
    _completedAt: new Date().toISOString(),
  })
}
function cancelSignature() {
  sigVisible.value = false
}

// ─── map ──────────────────────────────────────────────────────
const mapVisible = ref(false)

function openMap() {
  mapVisible.value = true
}
function confirmMap() {
  mapVisible.value = false
  completeTask(props.formCore, props.item.key, {
    lng: 116.404 + Math.random() * 0.1,
    lat: 39.915 + Math.random() * 0.1,
    address: `模拟选点地址 ${Date.now()}`,
    _completed: true,
    _completedAt: new Date().toISOString(),
  })
}

// ─── generic native ───────────────────────────────────────────
const nativeVisible = ref(false)

function openNative() {
  nativeVisible.value = true
}
function confirmNative() {
  nativeVisible.value = false
  completeTask(props.formCore, props.item.key, {
    _completed: true,
    _completedAt: new Date().toISOString(),
    _mock: `已完成原生任务: ${taskType.value}`,
  })
}

function onOverlayClick(e: MouseEvent, close: () => void) {
  e.stopPropagation()
  if (e.target === e.currentTarget) close()
}

// ─── open trigger ─────────────────────────────────────────────
function open() {
  if (taskType.value === 'signature') openSignature()
  else if (taskType.value === 'map') openMap()
  else openNative()
}

const hasValue = computed(() => {
  const v = props.field?.value
  return v && typeof v === 'object' && v._completed
})

const taskIcon = computed(() => {
  if (taskType.value === 'signature') return '✍️'
  if (taskType.value === 'map') return '📍'
  return '📱'
})
const taskColor = computed(() => {
  if (taskType.value === 'signature') return '#eb2f96'
  if (taskType.value === 'map') return '#2f54eb'
  return '#fa8c16'
})
</script>

<template>
  <div class="task-native" @click="open">
    <div class="task-trigger" :class="{ completed: hasValue }">
      <span class="task-icon">{{ taskIcon }}</span>
      <span class="task-label">{{ hasValue ? '✅ 已完成' : (item.placeholder || `点击完成${item.label}`) }}</span>
      <span class="task-arrow">▸</span>
    </div>

    <!-- Signature Modal -->
    <div v-if="sigVisible" class="modal-overlay" @click="onOverlayClick($event, cancelSignature)">
      <div class="sig-card">
        <div class="sig-header">
          <span>{{ item.label || '手写签名' }}</span>
          <button class="modal-close" @click="cancelSignature">✕</button>
        </div>
        <div class="sig-body">
          <canvas
            ref="canvasRef"
            class="sig-canvas"
            @mousedown="onStart" @mousemove="onMove" @mouseup="onEnd" @mouseleave="onEnd"
            @touchstart="onStart" @touchmove="onMove" @touchend="onEnd"
          />
          <div v-if="!hasDrawn" class="sig-placeholder">在此处签名</div>
        </div>
        <div class="sig-footer">
          <button class="btn-clear" @click="clearSignature">清除</button>
          <button class="btn-confirm-sig" @click="confirmSignature" :disabled="!hasDrawn">确认签名</button>
        </div>
      </div>
    </div>

    <!-- Map Modal -->
    <div v-if="mapVisible" class="modal-overlay" @click="onOverlayClick($event, confirmMap)">
      <div class="map-card">
        <div class="map-header">
          <span>{{ item.label || '地图选点' }}</span>
          <button class="modal-close" @click="confirmMap">✕</button>
        </div>
        <div class="map-placeholder">
          <span class="map-pin">📍</span>
          <p>地图选点（Demo 模拟）</p>
          <p class="map-hint">点击任意位置确认选点</p>
        </div>
        <div class="map-footer">
          <button class="btn-confirm-sig" @click="confirmMap">在此位置选点</button>
        </div>
      </div>
    </div>

    <!-- Generic Native Modal -->
    <div v-if="nativeVisible" class="modal-overlay" @click="onOverlayClick($event, () => nativeVisible = false)">
      <div class="native-card">
        <div class="native-icon">{{ taskIcon }}</div>
        <div class="native-title">{{ item.label || '原生页面任务' }}</div>
        <div class="native-hint">（Demo 模拟：实际将拉起原生页面）</div>
        <div class="native-desc">taskType: {{ taskType }}</div>
        <div class="native-actions">
          <button class="btn-cancel" @click="nativeVisible = false">取消</button>
          <button class="btn-confirm-sig" @click="confirmNative">模拟完成</button>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.task-native { user-select: none; }
.task-trigger {
  display: flex; align-items: center; gap: 8px;
  padding: 10px 12px; border: 1px solid v-bind(taskColor);
  border-radius: 8px; background: #fff7e6; cursor: pointer;
}
.task-trigger:active { background: #ffe7ba; }
.task-trigger.completed { border-color: #52c41a; background: #f6ffed; }
.task-icon { font-size: 18px; }
.task-label { flex: 1; font-size: 14px; color: #333; }
.task-arrow { color: v-bind(taskColor); font-size: 16px; font-weight: bold; }

/* Modal base */
.modal-overlay {
  position: fixed; inset: 0; background: rgba(0,0,0,0.45);
  display: flex; align-items: center; justify-content: center;
  z-index: 1000;
}
.modal-close { border: none; background: none; font-size: 18px; cursor: pointer; color: #999; }

/* Signature */
.sig-card {
  width: 360px; background: #fff; border-radius: 12px; overflow: hidden;
}
.sig-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 16px; border-bottom: 1px solid #f0f0f0;
  font-size: 15px; font-weight: 600;
}
.sig-body { position: relative; height: 200px; }
.sig-canvas { width: 100%; height: 100%; background: #fafafa; cursor: crosshair; }
.sig-placeholder {
  position: absolute; inset: 0; display: flex; align-items: center;
  justify-content: center; color: #ccc; font-size: 20px;
  pointer-events: none; letter-spacing: 2px;
}
.sig-footer { display: flex; gap: 12px; padding: 12px 16px; border-top: 1px solid #f0f0f0; }
.btn-clear {
  flex: 1; padding: 10px; border: 1px solid #d9d9d9;
  border-radius: 6px; background: #fff; font-size: 14px; cursor: pointer;
}
.btn-confirm-sig {
  flex: 1; padding: 10px; border: none; border-radius: 6px;
  background: #eb2f96; color: #fff; font-size: 14px; cursor: pointer;
}
.btn-confirm-sig:disabled { opacity: 0.4; cursor: not-allowed; }
.btn-cancel {
  flex: 1; padding: 10px; border: 1px solid #d9d9d9;
  border-radius: 6px; background: #fff; font-size: 14px; cursor: pointer;
}

/* Map */
.map-card { width: 340px; background: #fff; border-radius: 12px; overflow: hidden; }
.map-header {
  display: flex; justify-content: space-between; align-items: center;
  padding: 12px 16px; border-bottom: 1px solid #f0f0f0;
  font-size: 15px; font-weight: 600;
}
.map-placeholder {
  height: 200px; background: #e6f7ff; display: flex; flex-direction: column;
  align-items: center; justify-content: center; gap: 8px;
}
.map-pin { font-size: 48px; }
.map-placeholder p { margin: 0; font-size: 14px; color: #333; }
.map-hint { font-size: 12px !important; color: #999 !important; }
.map-footer { padding: 12px 16px; border-top: 1px solid #f0f0f0; }

/* Generic native */
.native-card {
  width: 280px; background: #fff; border-radius: 12px;
  padding: 24px; text-align: center;
}
.native-icon { font-size: 40px; margin-bottom: 12px; }
.native-title { font-size: 16px; font-weight: 600; margin-bottom: 8px; }
.native-hint { font-size: 11px; color: #faad14; margin-bottom: 4px; }
.native-desc {
  font-size: 12px; color: #999; background: #f5f5f5;
  padding: 4px 10px; border-radius: 4px; margin-bottom: 20px; display: inline-block;
}
.native-actions { display: flex; gap: 12px; }
</style>

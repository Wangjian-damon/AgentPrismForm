<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import type { FormItem } from '@agentprismform/core'
import type { FetchLinkageFn, LinkageOption } from '@agentprismform/render'

const props = defineProps<{
  item: FormItem
  field: any
  formCore: any
  onFetchLinkage?: FetchLinkageFn
}>()
const emit = defineEmits(['change'])

const url = computed(() => props.item?.props?.linkageUrl || 'service/geo_code')
const mapLevel = computed(() => props.item?.props?.mapLevel || 3)

const showPanel = ref(false)
const currentIndex = ref(0)
const requestLoading = ref(false)
const hasFinish = ref(false)
const dataList = ref<LinkageOption[]>([])
const textList = ref<LinkageOption[]>([{ adcode: '', name: '请选择' }])
const listMap = new Map<string, LinkageOption[]>()

const displayText = computed(() => {
  const val = props.field?.value
  if (Array.isArray(val) && val.length) return val.map((v: any) => v.name).join('')
  if (props.field?.showValue) return props.field.showValue
  // fallback: construct from value parts
  if (val && typeof val === 'object') {
    const parts = [val.province, val.city, val.country].filter(Boolean)
    if (parts.length) return parts.join('')
  }
  if (props.field?.province) {
    return [props.field.province, props.field.city, props.field.country].filter(Boolean).join('')
  }
  // ultimate fallback: plain string value
  if (typeof val === 'string' && val) return val
  return ''
})

const crumbItems = computed(() => textList.value.slice(0, mapLevel.value))

function getFetcher(): FetchLinkageFn {
  if (props.onFetchLinkage) return props.onFetchLinkage
  if ((props.formCore as any)?._linkageFetcher) return (props.formCore as any)._linkageFetcher
  return async () => ({ data: [] })
}

async function linkageSearch(parentCode?: string) {
  requestLoading.value = true
  const fetcher = getFetcher()
  const selected = textList.value.filter(i => i.adcode)
  const params = {
    province_code: selected[0]?.adcode || '',
    city_code: selected[1]?.adcode || '',
    district_code: selected[2]?.adcode || '',
  }
  try {
    const res = await fetcher(params, url.value)
    if (res.data === null) {
      textList.value = textList.value.filter(i => i.adcode)
      hasFinish.value = true
      requestLoading.value = false
      confirmSelection()
      return
    }
    dataList.value = res.data || []
    const cacheKey = parentCode || params.district_code || params.city_code || params.province_code || 'root'
    if (dataList.value.length > 0) listMap.set(cacheKey, dataList.value)
  } catch { /* ignore */ }
  finally { requestLoading.value = false }
}

function open() {
  if (props.field?.disabled) return
  currentIndex.value = 0
  const val = props.field?.value
  if (Array.isArray(val) && val.length && val[0].code) {
    textList.value = val.map((v: any) => ({ adcode: v.code, name: v.name }))
    hasFinish.value = textList.value.length >= 2
  } else {
    textList.value = [{ adcode: '', name: '请选择' }]
    hasFinish.value = false
  }
  showPanel.value = true
  const cached = listMap.get('root')
  if (cached) dataList.value = cached
  else linkageSearch('root')
}

function closePanel() { showPanel.value = false }

function selectItem(item: LinkageOption) {
  if (requestLoading.value || !item.adcode) return
  const SPEC: Record<string, number> = { '710000': 1, '810000': 2, '820000': 2 }
  const ntl = [...textList.value]
  item.brother = dataList.value
  ntl[currentIndex.value] = item

  const max = SPEC[item.adcode]
  if (max !== undefined) {
    ntl.splice(max, ntl.length - max)
    textList.value = ntl.filter(i => i.adcode)
    hasFinish.value = true
    confirmSelection()
    return
  }

  if (currentIndex.value < mapLevel.value - 1) {
    ntl[currentIndex.value + 1] = { adcode: '', name: '' }
    ntl.splice(currentIndex.value + 2)
  }
  currentIndex.value += 1
  textList.value = ntl.slice(0, mapLevel.value)

  const filled = ntl.filter(i => i.adcode)
  if (filled.length >= mapLevel.value) { hasFinish.value = true; confirmSelection(); return }

  const cached = listMap.get(item.adcode)
  if (cached) { dataList.value = cached }
  else { linkageSearch(item.adcode) }
}

function selectCrumb(index: number) {
  currentIndex.value = index
  hasFinish.value = false
  const truncated = textList.value.slice(0, index + 1)
  if (!truncated[index].adcode) truncated[index] = { adcode: '', name: '请选择' }
  textList.value = truncated
  const item = textList.value[index]
  if (item.adcode && item.brother) {
    dataList.value = item.brother
  } else {
    const pc = index > 0 ? textList.value[index - 1]?.adcode : 'root'
    const cached = listMap.get(pc)
    if (cached) { dataList.value = cached }
    else { linkageSearch(pc) }
  }
}

function confirmSelection() {
  const selected = textList.value.filter(i => i.adcode)
  if (selected.length === 0) return
  const result = selected.map(i => ({ code: i.adcode, name: i.name }))
  const addr: Record<string, any> = { showValue: '' }
  result.forEach((item, idx) => {
    addr.showValue += item.name
    if (idx === 0) { addr.province_code = item.code; addr.province = item.name }
    if (idx === 1) { addr.city_code = item.code; addr.city = item.name }
    if (idx === 2) { addr.country_code = item.code; addr.country = item.name }
  })
  emit('change', { value: result, eventType: 'pickChange', ...addr })
  showPanel.value = false
}

watch(() => props.field?.value, (val) => {
  if (!showPanel.value && Array.isArray(val) && val.length) {
    textList.value = val.map((v: any) => ({ adcode: v.code, name: v.name }))
  }
})
</script>

<template>
  <div class="ctrl-address">
    <div class="address-trigger" :class="{ disabled: field?.disabled, placeholder: !displayText }" @click="open">
      <span>{{ displayText || item.placeholder || '请选择省市区' }}</span>
    </div>

    <Transition name="addr-fade">
      <div v-if="showPanel" class="addr-mask" @click="closePanel">
        <Transition name="addr-slide">
          <div v-if="showPanel" class="addr-panel" @click.stop>
            <div class="addr-hd">
              <span class="addr-hd-cancel" @click="closePanel">取消</span>
              <span class="addr-hd-title">选择地址</span>
              <span class="addr-hd-ok" :class="{ on: hasFinish }" @click="hasFinish ? confirmSelection() : null">确定</span>
            </div>

            <div class="addr-crumbs">
              <template v-for="(t, idx) in crumbItems" :key="idx">
                <span class="addr-dot" :class="{ cur: idx === currentIndex, done: !!t.adcode && idx < currentIndex }" />
                <span class="addr-label" :class="{ cur: idx === currentIndex, done: !!t.adcode }" @click="t.adcode ? selectCrumb(idx) : null">
                  {{ t.adcode ? t.name : '请选择' }}
                </span>
                <span v-if="idx < crumbItems.length - 1" class="addr-line" :class="{ done: !!t.adcode && idx < currentIndex }" />
              </template>
            </div>

            <div class="addr-body">
              <div v-if="requestLoading" class="addr-loading"><span class="addr-spinner" />加载中...</div>
              <div v-for="opt in dataList" :key="opt.adcode" class="addr-item" :class="{ sel: textList[currentIndex]?.adcode === opt.adcode }" @click="selectItem(opt)">
                <span>{{ opt.name }}</span>
                <span v-if="textList[currentIndex]?.adcode === opt.adcode" class="addr-check">&#10003;</span>
              </div>
              <div v-if="!requestLoading && dataList.length === 0" class="addr-empty">暂无数据</div>
            </div>

            <div class="addr-safe" />
          </div>
        </Transition>
      </div>
    </Transition>
  </div>
</template>

<style scoped>
.ctrl-address { position: relative; }
.address-trigger { display: flex; align-items: center; font-size: 13px; cursor: pointer; color: #333; line-height: 20px; }
.address-trigger.disabled { color: #999; cursor: not-allowed; }
.address-trigger.placeholder { color: #bfbfbf; }

.addr-mask { position: fixed; inset: 0; z-index: 9000; background: rgba(0,0,0,0.5); }
.addr-panel { position: absolute; bottom: 0; left: 0; right: 0; background: #fff; border-radius: 16px 16px 0 0; max-height: 70vh; display: flex; flex-direction: column; overflow: hidden; }

.addr-hd { display: flex; align-items: center; justify-content: space-between; padding: 0 16px; height: 44px; flex-shrink: 0; }
.addr-hd-cancel { font-size: 15px; color: rgba(0,0,0,0.65); cursor: pointer; }
.addr-hd-title { font-size: 16px; font-weight: 500; }
.addr-hd-ok { font-size: 15px; color: #1677FF; cursor: pointer; visibility: hidden; }
.addr-hd-ok.on { visibility: visible; }

.addr-crumbs { display: flex; align-items: center; padding: 6px 16px; min-height: 40px; border-bottom: 1px solid #f1f1f1; overflow-x: auto; white-space: nowrap; flex-shrink: 0; }
.addr-dot { width: 6px; height: 6px; border-radius: 50%; background: #1677FF; flex-shrink: 0; }
.addr-dot.cur, .addr-dot:not(.done) { background: #fff; border: 1px solid #1677FF; width: 5px; height: 5px; }
.addr-label { font-size: 13px; font-weight: 500; margin: 0 4px; color: rgba(0,0,0,0.35); flex-shrink: 0; max-width: 70px; overflow: hidden; text-overflow: ellipsis; }
.addr-label.done { color: rgba(0,0,0,0.85); cursor: pointer; }
.addr-label.cur { color: #1677FF; }
.addr-line { width: 14px; height: 1px; background: #e8e8e8; flex-shrink: 0; }
.addr-line.done { background: #1677FF; }

.addr-body { overflow-y: auto; flex: 1; position: relative; min-height: 120px; }
.addr-loading {
  position: absolute; inset: 0; z-index: 2;
  display: flex; align-items: center; justify-content: center; gap: 8px;
  background: rgba(255,255,255,0.7); color: #1677FF; font-size: 13px;
}
.addr-spinner {
  width: 16px; height: 16px; border: 2px solid #e8e8e8;
  border-top-color: #1677FF; border-radius: 50%;
  animation: addr-spin 0.6s linear infinite;
}
@keyframes addr-spin { to { transform: rotate(360deg); } }
.addr-empty { padding: 30px 0; text-align: center; color: rgba(0,0,0,0.25); font-size: 14px; }
.addr-item { display: flex; align-items: center; justify-content: space-between; padding: 14px 24px; font-size: 14px; line-height: 20px; cursor: pointer; color: rgba(0,0,0,0.85); }
.addr-item:active { background: #f5f5f5; }
.addr-item.sel { color: #1677FF; font-weight: 500; }
.addr-check { font-size: 14px; color: #1677FF; }
.addr-safe { height: env(safe-area-inset-bottom, 0px); flex-shrink: 0; }

.addr-fade-enter-active, .addr-fade-leave-active { transition: opacity .25s; }
.addr-fade-enter-from, .addr-fade-leave-to { opacity: 0; }
.addr-slide-enter-active { transition: transform .25s ease-out; }
.addr-slide-leave-active { transition: transform .2s ease-in; }
.addr-slide-enter-from, .addr-slide-leave-to { transform: translateY(100%); }
</style>

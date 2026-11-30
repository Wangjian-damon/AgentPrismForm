<script setup lang="ts">
/**
 * 零依赖自研 Modern 分组卡片壳：
 * 响应 A(现代金融极简) / B(极简线框) / C(国民银行卡片) 三套 Design Token 皮肤，
 * 并支持商户级 Theme Override（品牌主色 / 圆角 / 密度 / 信任背书条）与长表单分组折叠。
 */
import { computed, inject, ref, unref, watch, type Component, type ComputedRef } from 'vue'
import type { FormCore } from '@agentprismform/core'
import type { ResolvedFormGroup } from '@agentprismform/render'
import ModernFormItemBridge from './ModernFormItemBridge.vue'
import {
  MODERN_COLLAPSIBLE_KEY,
  MODERN_LOCALE_KEY,
  MODERN_SHELL_SKIN_KEY,
  MODERN_SKINS,
  MODERN_THEME_OVERRIDE_KEY,
  getModernMessages,
  isFieldFilledValue,
  normalizeModernLocale,
  resolveModernThemeVars,
  resolveShowTrustBar,
  type ModernShellSkin,
  type ModernThemeOverride,
} from './skins'

const props = defineProps<{
  group: ResolvedFormGroup
  fields: Record<string, any>
  formCore: FormCore
}>()

const injectedItem = inject<Component | ComputedRef<Component> | undefined>(
  'FormItemComponent',
  undefined,
)
const injectedSkin = inject(MODERN_SHELL_SKIN_KEY, 'fin-minimal')
const injectedThemeOverride = inject(MODERN_THEME_OVERRIDE_KEY, null)
const injectedCollapsible = inject(MODERN_COLLAPSIBLE_KEY, false)
const injectedLocale = inject(MODERN_LOCALE_KEY, 'zh-CN')
const msg = computed(() => getModernMessages(normalizeModernLocale(unref(injectedLocale))))

const skinId = computed<ModernShellSkin>(() => {
  const raw = unref(injectedSkin) as ModernShellSkin | undefined
  return raw && MODERN_SKINS[raw] ? raw : 'fin-minimal'
})
const themeOverride = computed<ModernThemeOverride | null>(() => {
  const raw = unref(injectedThemeOverride)
  return raw && typeof raw === 'object' ? raw : null
})
const themeVars = computed(() => resolveModernThemeVars(skinId.value, themeOverride.value))
const showTrustBar = computed(() => resolveShowTrustBar(skinId.value, themeOverride.value))
const isCollapsible = computed(() => Boolean(unref(injectedCollapsible)))
const collapsed = ref(false)

const FormItemComp = computed(
  () => (injectedItem ? unref(injectedItem) : ModernFormItemBridge) as Component,
)

const visibleItems = computed(() =>
  props.group.items.filter((item) => {
    const field = props.fields[item.key]
    return !field || field.visible !== false
  }),
)

const filledCount = computed(() => {
  let n = 0
  for (const it of visibleItems.value) {
    if (isFieldFilledValue(props.fields[it.key]?.value)) {
      n += 1
    }
  }
  return n
})

const errorCount = computed(() => {
  let n = 0
  for (const it of visibleItems.value) {
    if (props.fields[it.key]?.errMsg) n += 1
  }
  return n
})

watch(errorCount, (cnt) => {
  if (cnt > 0 && collapsed.value) {
    collapsed.value = false
  }
})

watch(isCollapsible, (enabled) => {
  if (!enabled) collapsed.value = false
})

function toggleCollapse() {
  if (!isCollapsible.value) return
  collapsed.value = !collapsed.value
}
</script>

<template>
  <section
    v-if="visibleItems.length > 0"
    class="fs-group"
    :class="{ 'is-collapsed': collapsed }"
    :data-modern-skin="skinId"
    :data-group-key="group.key"
    :style="themeVars"
  >
    <div v-if="showTrustBar" class="fs-trust-bar">
      <svg class="fs-trust-bar__icon" viewBox="0 0 16 16" fill="none">
        <path
          d="M8 1.5L2.5 3.8v4.1c0 3.3 2.3 6 5.5 6.8 3.2-.8 5.5-3.5 5.5-6.8V3.8L8 1.5z"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linejoin="round"
        />
        <path
          d="M5.6 8.1L7.3 9.7L10.6 6.4"
          stroke="currentColor"
          stroke-width="1.4"
          stroke-linecap="round"
          stroke-linejoin="round"
        />
      </svg>
      <span>{{ msg.trustBarText }}</span>
    </div>

    <header
      v-if="group.title || isCollapsible"
      class="fs-group__head"
      :class="{ 'is-collapsible': isCollapsible }"
      @click="toggleCollapse"
    >
      <div class="fs-group__title-wrap">
        <span class="fs-group__title">{{ group.title || msg.defaultGroupTitle }}</span>
        <span v-if="errorCount > 0" class="fs-group__err-badge">{{ msg.groupErrorBadge(errorCount) }}</span>
      </div>
      <div class="fs-group__head-right">
        <span class="fs-group__progress" :class="{ 'is-done': filledCount === visibleItems.length }">
          {{ filledCount }}/{{ visibleItems.length }}
        </span>
        <span
          v-if="isCollapsible"
          class="fs-group__chevron"
          :class="{ 'is-folded': collapsed }"
          aria-hidden="true"
        >
          ▾
        </span>
      </div>
    </header>

    <div v-show="!collapsed" class="fs-group__card">
      <component
        :is="FormItemComp"
        v-for="(item, idx) in visibleItems"
        :key="item.key"
        :item="item"
        :field="fields[item.key]"
        :formCore="formCore"
        :data-last-item="idx === visibleItems.length - 1 ? '1' : undefined"
      />
    </div>
  </section>
</template>

<style scoped>
.fs-group {
  padding: 0 16px;
  margin-bottom: 14px;
  font-family: -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'PingFang SC', 'Helvetica Neue',
    sans-serif;
}
.fs-trust-bar {
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 7px 12px;
  margin-bottom: 10px;
  border-radius: 10px;
  background: var(--fs-brand-soft, #e6f4ff);
  color: var(--fs-brand, #1677ff);
  font-size: 12px;
  line-height: 1.3;
}
.fs-group:not(:first-of-type) .fs-trust-bar {
  display: none;
}
.fs-trust-bar__icon {
  width: 14px;
  height: 14px;
  flex-shrink: 0;
}
.fs-group__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 6px 4px 8px;
}
.fs-group__head.is-collapsible {
  cursor: pointer;
  user-select: none;
}
.fs-group__title-wrap {
  display: flex;
  align-items: center;
  gap: 6px;
  min-width: 0;
}
.fs-group__title {
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.01em;
  color: var(--fs-text-sub, #475569);
}
.fs-group__err-badge {
  font-size: 10.5px;
  font-weight: 600;
  padding: 1px 6px;
  border-radius: 999px;
  background: var(--fs-error-soft, #fef2f2);
  color: var(--fs-error, #dc2626);
}
.fs-group__head-right {
  display: flex;
  align-items: center;
  gap: 6px;
}
.fs-group__progress {
  font-size: 11px;
  font-weight: 500;
  color: var(--fs-text-muted, #94a3b8);
  background: rgba(15, 23, 42, 0.04);
  padding: 1px 7px;
  border-radius: 999px;
}
.fs-group__progress.is-done {
  background: var(--fs-success-soft, #ecfdf5);
  color: var(--fs-success, #059669);
}
.fs-group__chevron {
  font-size: 14px;
  color: var(--fs-text-muted, #94a3b8);
  transition: transform 0.18s ease;
  line-height: 1;
}
.fs-group__chevron.is-folded {
  transform: rotate(-90deg);
}
.fs-group__card {
  background: var(--fs-card-bg, #ffffff);
  border-radius: var(--fs-card-radius, 16px);
  border: var(--fs-card-border, 1px solid rgba(15, 23, 42, 0.06));
  box-shadow: var(--fs-card-shadow, 0 2px 12px rgba(15, 23, 42, 0.035));
  overflow: hidden;
}
.fs-group[data-modern-skin='clean-outline'] .fs-group__card {
  padding: 4px 0;
}
</style>

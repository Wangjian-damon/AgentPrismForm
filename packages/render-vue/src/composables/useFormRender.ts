import { reactive, onUnmounted, getCurrentInstance } from 'vue'
import type { FormSchema, FormCore } from '@agentprismform/core'
import { createFormRenderState } from '@agentprismform/render'
import type { ResolvedFormGroup } from '@agentprismform/render'
import type { ResolveOptions } from '@agentprismform/render'

/**
 * Vue 3 composable：将 FormCore 的字段状态桥接到 form-render 的解析配置。
 * @param schema - 表单 Schema
 * @param formCore - FormCore 实例
 * @param options - 解析选项（如 excludeTaskAndAgreement 控制是否过滤 task/agreement）
 */
export function useFormRender(schema: FormSchema, formCore: FormCore, options?: ResolveOptions) {
  const state = createFormRenderState(schema, undefined, options)

  const ctx = reactive<{
    groups: ResolvedFormGroup[]
    fields: Record<string, any>
  }>({
    groups: state.groups,
    fields: {},
  })

  function syncFields() {
    const fs: Record<string, any> = {}
    for (const key of Object.keys(formCore.fields)) {
      fs[key] = { ...formCore.fields[key] }
    }
    Object.assign(ctx.fields, fs)
  }

  function handleAfterChange() {
    syncFields()
    const fs: Record<string, any> = {}
    for (const key of Object.keys(formCore.fields)) {
      fs[key] = formCore.fields[key]
    }
    state.update(fs)
    // 原地更新数组，保持 reactive 引用有效
    ctx.groups.splice(0, ctx.groups.length, ...state.groups)
  }

  formCore.on('afterChange', handleAfterChange)

  function destroy() {
    formCore.off('afterChange', handleAfterChange)
  }

  // demo 等场景会在 setup 外调用；仅在组件 setup 内注册 onUnmounted
  if (getCurrentInstance()) {
    onUnmounted(destroy)
  }

  syncFields()
  const fs: Record<string, any> = {}
  for (const key of Object.keys(formCore.fields)) {
    fs[key] = formCore.fields[key]
  }
  state.update(fs)
  ctx.groups = state.groups

  return { groups: ctx.groups, fields: ctx.fields, formCore, destroy }
}

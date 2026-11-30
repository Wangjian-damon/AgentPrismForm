<script setup lang="ts">
import { defineComponent, h } from 'vue'
import { FormRender } from '@agentprismform/render-vue'
import { getModernShellComponents, type ModernCustomControlProps } from '@agentprismform/render-ui'

// Example: register a custom "deptPicker" type OR override a single field by item.key ("full_name")
const DeptPickerControl = defineComponent({
  props: ['item', 'value', 'disabled', 'onChange', 'onBlur'],
  setup(props: Partial<ModernCustomControlProps>) {
    const depts = ['Platform', 'Product', 'AI Research']
    return () =>
      h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' },
        depts.map((dept) =>
          h('button', {
            type: 'button',
            disabled: props.disabled,
            style: `padding:6px 12px;border-radius:8px;border:1px solid ${props.value === dept ? '#0F52BA' : '#CBD5E1'}`,
            onClick: () => {
              props.onChange?.(dept, 'pickChange')
              props.onBlur?.(dept)
            },
          }, dept),
        ),
      )
  },
})

defineProps<{ groups: any[]; fields: Record<string, any>; formCore: any }>()
const modernShell = getModernShellComponents()
const customControls = {
  deptPicker: DeptPickerControl, // matches any schema item with type: "deptPicker"
}
</script>

<template>
  <FormRender
    :groups="groups"
    :fields="fields"
    :formCore="formCore"
    :custom-controls="customControls"
    v-bind="modernShell"
  />
</template>

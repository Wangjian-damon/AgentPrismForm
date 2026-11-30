/**
 * form-render-task 类型定义
 * 对标 docs/form-schema-design.md §3.10-3.12
 */

// ═══════════════════════════════════════════════════════════════
// TaskType — 任务类型枚举（23 种）
// ═══════════════════════════════════════════════════════════════

export type TaskType =
  // navigate: 标准外跳
  | 'signature'             // 手写签名
  | 'map'                   // 地图选点
  | 'checkCard'            // 绑卡验卡
  | 'wxBill'               // 微信账单授权
  | 'signDoc'              // 签章/待办签署
  | 'auth_contract'        // 授权合同签署
  | 'xinge_authorize'      // 信鸽授权签约
  // subForm: 子表单
  | 'contact_info'         // 联系人信息
  | 'business_info'        // 经营信息
  | 'card_info_auth'       // 卡片信息授权
  | 'outside_authorize'    // 外部授权
  | 'subForm'              // 动态子表单
  // webview: H5 WebView
  | 'taxLink'              // 税务授权
  | 'standard_tianxun_paas_auth' // 标准天讯 PAAS
  | 'tianxun_paas_auth'    // 天讯 PAAS
  | 'h5_jump'              // H5 通用跳转
  // inline: 内联处理
  | 'business_agency'      // 管户分配（API）
  | 'inqure_tax_administartion' // 个税查询（API）
  | 're_credit_living'     // 重授信活体（SDK）
  | 'face_verify_sign'     // 人脸验证签名（SDK）
  | 'navigate_h5_tax_copy' // H5 链接复制
  | 'bank_bill_files'      // 银行流水采集
  // actionSheet
  | 'company_seal'         // 公司印章（ActionSheet 分流）

// ═══════════════════════════════════════════════════════════════
// JumpMode — 5 种行为模式
// ═══════════════════════════════════════════════════════════════

export type TaskJumpMode =
  | 'navigate'       // navigateTo 到页面，onShow 通过 callbackKey 取结果
  | 'subForm'        // navigateTo 子表单 /pages/dynamic-form/sub-form
  | 'webview'        // 先构建 URL，再 navigateTo web/web
  | 'inline'         // 不跳页面，直接执行 API/SDK/内联操作
  | 'actionSheet'    // 弹出 ActionSheet 让用户选择，分流跳转

// ═══════════════════════════════════════════════════════════════
// 任务元数据（注册表条目）
// ═══════════════════════════════════════════════════════════════

export interface TaskHandlerMeta {
  /** 行为模式 */
  jumpMode: TaskJumpMode
  /** [navigate/subForm/webview] 跳转目标页面路径 */
  page?: string
  /** [所有模式] 回来后的回调全局 key */
  callbackKey?: string
  /** actionSheet 的选项列表 */
  actions?: ActionSheetItem[]
  /** 分类标注（Schema 可读性，端侧不依赖） */
  category?: 'TASKS' | 'CUSTOMER_TASK' | 'inline'
  /** UI 展示分类（驱动 TaskControl 选择渲染哪个子组件） */
  uiCategory: TaskUICategory
}

export interface ActionSheetItem {
  label: string
  type: 'navigate' | 'chooseImage'
  page?: string
}

// ═══════════════════════════════════════════════════════════════
// 任务上下文（运行时传递给 handler 的信息）
// ═══════════════════════════════════════════════════════════════

export interface TaskContext {
  /** 控件 key */
  key: string
  /** 控件配置（含 props 中所有字段） */
  controlConfig: Record<string, any>
  /** 控件当前值 */
  value: any
  /** 收集表单数据（跳过校验） */
  getFormData: () => Record<string, any>
  /** 写入控件值 */
  setControlData: (key: string, value: any, opts?: { skipVerify?: boolean }) => void
  /** 注册待完成任务 */
  saveTask: (opts: { type: string; resolveFn: (v: any) => void; rejectFn: () => void }) => void
}

// ═══════════════════════════════════════════════════════════════
// 任务处理器（消费方注入的业务逻辑）
// ═══════════════════════════════════════════════════════════════

export interface TaskHandler {
  /** 跳转前守卫：返回 false 阻止跳转 */
  guard?: (ctx: TaskContext) => Promise<boolean>
  /** 跳转前钩子：准备参数/构建 URL，返回 string 作为最终跳转 URL */
  beforeJump?: (ctx: TaskContext) => Promise<string | void>
  /** 回调用转换函数：rawData → 表单值 */
  callback?: (rawData: any, ctx: TaskContext) => any
  /** [inline] 内联执行函数 */
  action?: (ctx: TaskContext) => Promise<any>
}

// ═══════════════════════════════════════════════════════════════
// 分类常量（对应 taskCategory）
// ═══════════════════════════════════════════════════════════════

export const TASK_CATEGORIES = {
  TASKS: 'TASKS' as const,
  CUSTOMER_TASK: 'CUSTOMER_TASK' as const,
  INLINE: 'inline' as const,
}

// ═══════════════════════════════════════════════════════════════
// UI 展示分类（对应 6 种子组件）
// ═══════════════════════════════════════════════════════════════

export type TaskUICategory = 'subForm' | 'h5' | 'native' | 'api' | 'customer' | 'inline'

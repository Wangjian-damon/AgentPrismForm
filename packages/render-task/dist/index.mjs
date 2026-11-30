// output/oss-release/agentprismform-1.4.0-stage/packages/render-task/src/types.ts
var TASK_CATEGORIES = {
  TASKS: "TASKS",
  CUSTOMER_TASK: "CUSTOMER_TASK",
  INLINE: "inline"
};

// output/oss-release/agentprismform-1.4.0-stage/packages/render-task/src/registry.ts
var SUB_FORM_PAGE = "/pages/dynamic-form/sub-form";
var WEBVIEW_PAGE = "/packageSub/pages/web/web";
var navigateTasks = {
  signature: {
    jumpMode: "navigate",
    page: "/packageSub/pages/auth/signature",
    callbackKey: "signatureData",
    category: "TASKS",
    uiCategory: "native"
  },
  map: {
    jumpMode: "navigate",
    page: "/packageSub/pages/auth/map",
    callbackKey: "selectMapItem",
    category: "TASKS",
    uiCategory: "native"
  },
  checkCard: {
    jumpMode: "navigate",
    page: "/packageSub/pages/bank-card/bind?fromTaxLink=true",
    callbackKey: "checkCardData",
    category: "TASKS",
    uiCategory: "native"
  },
  wxBill: {
    jumpMode: "navigate",
    page: "/packageCoBorrow/pages/increase-quota/wechat-credit",
    callbackKey: "wxbillRecordId",
    category: "TASKS",
    uiCategory: "native"
  },
  signDoc: {
    jumpMode: "navigate",
    page: "/packageThird/pages/todo/signAndDoc?needCallBack=1",
    callbackKey: "hasSignDoc",
    category: "TASKS",
    uiCategory: "native"
  },
  auth_contract: {
    jumpMode: "navigate",
    page: "/packageThird/pages/todo-sign/sign",
    callbackKey: "auth_contract",
    category: "TASKS",
    uiCategory: "native"
  },
  xinge_authorize: {
    jumpMode: "navigate",
    callbackKey: "xinge_auth_data",
    category: "TASKS",
    uiCategory: "native"
  }
};
var subFormTasks = {
  contact_info: {
    jumpMode: "subForm",
    page: SUB_FORM_PAGE,
    callbackKey: "contact_info",
    category: "TASKS",
    uiCategory: "subForm"
  },
  business_info: {
    jumpMode: "subForm",
    page: SUB_FORM_PAGE,
    callbackKey: "business_info",
    category: "TASKS",
    uiCategory: "subForm"
  },
  card_info_auth: {
    jumpMode: "subForm",
    page: SUB_FORM_PAGE,
    callbackKey: "card_info_auth",
    category: "TASKS",
    uiCategory: "subForm"
  },
  outside_authorize: {
    jumpMode: "subForm",
    page: SUB_FORM_PAGE,
    callbackKey: "outside_authorize",
    category: "TASKS",
    uiCategory: "subForm"
  },
  subForm: {
    jumpMode: "subForm",
    page: SUB_FORM_PAGE,
    category: "TASKS",
    uiCategory: "subForm"
  }
};
var webviewTasks = {
  taxLink: {
    jumpMode: "webview",
    page: WEBVIEW_PAGE,
    callbackKey: "taxHandleData",
    category: "TASKS",
    uiCategory: "h5"
  },
  standard_tianxun_paas_auth: {
    jumpMode: "webview",
    page: WEBVIEW_PAGE,
    category: "TASKS",
    uiCategory: "h5"
  },
  tianxun_paas_auth: {
    jumpMode: "webview",
    callbackKey: "tianxun_paas_auth",
    category: "TASKS",
    uiCategory: "h5"
  },
  h5_jump: {
    jumpMode: "webview",
    page: WEBVIEW_PAGE,
    category: "TASKS",
    uiCategory: "h5"
  }
};
var inlineTasks = {
  business_agency: {
    jumpMode: "inline",
    callbackKey: "userAllotInfo",
    category: "inline",
    uiCategory: "api"
  },
  bank_bill_files: {
    jumpMode: "inline",
    page: "/packageThird/pages/collect-bill/index",
    callbackKey: "collect_bill_data",
    category: "TASKS",
    uiCategory: "native"
  },
  inqure_tax_administartion: {
    jumpMode: "inline",
    category: "inline",
    uiCategory: "api"
  },
  re_credit_living: {
    jumpMode: "inline",
    callbackKey: "reCreditLiving",
    category: "CUSTOMER_TASK",
    uiCategory: "customer"
  },
  face_verify_sign: {
    jumpMode: "inline",
    callbackKey: "creditApplyFaceSignResult",
    category: "CUSTOMER_TASK",
    uiCategory: "customer"
  },
  navigate_h5_tax_copy: {
    jumpMode: "inline",
    category: "inline",
    uiCategory: "inline"
  }
};
var actionSheetTasks = {
  company_seal: {
    jumpMode: "actionSheet",
    callbackKey: "company_seal_info",
    actions: [
      { label: "\u62CD\u6444", type: "navigate", page: "/packageSub/pages/auth/companySeal/card-photo?cardType=font" },
      { label: "\u4ECE\u624B\u673A\u76F8\u518C\u4E2D\u9009\u62E9", type: "chooseImage" }
    ],
    category: "TASKS",
    uiCategory: "api"
  }
};
var taskRegistry = {
  ...navigateTasks,
  ...subFormTasks,
  ...webviewTasks,
  ...inlineTasks,
  ...actionSheetTasks
};
function getTaskMeta(taskType) {
  return taskRegistry[taskType];
}
function isKnownTaskType(taskType) {
  return taskType in taskRegistry;
}

// output/oss-release/agentprismform-1.4.0-stage/packages/render-task/src/renderer.ts
var _handlers = {};
function setTaskHandlers(handlers) {
  _handlers = { ...handlers };
}
function getTaskHandlers() {
  return { ..._handlers };
}
function getHandler(taskType) {
  const meta = getTaskMeta(taskType);
  if (!meta) return null;
  const handler = _handlers[taskType] || {};
  return { meta, handler };
}
var TaskRenderer = {
  /**
   * 执行一个任务。
   * @param taskType - 任务类型
   * @param ctx - 任务上下文
   * @param resolveFn - 成功回调（写入表单值）
   * @param rejectFn - 失败回调
   * @param navigateFn - 页面跳转函数（平台注入：wx.navigateTo / Taro.navigateTo / router.push）
   * @param showActionSheetFn - ActionSheet 函数（平台注入）
   */
  async execute(taskType, ctx, resolveFn, rejectFn, navigateFn, showActionSheetFn) {
    const entry = getHandler(taskType);
    if (!entry) {
      console.error(`[TaskRenderer] Unknown taskType: ${taskType}`);
      rejectFn();
      return;
    }
    const { meta, handler } = entry;
    if (handler.guard) {
      const ok = await handler.guard(ctx);
      if (!ok) return;
    }
    let url = meta.page;
    if (handler.beforeJump) {
      try {
        url = await handler.beforeJump(ctx) || url;
      } catch (e) {
        console.error(`[TaskRenderer] beforeJump error:`, e);
        return;
      }
    }
    ctx.saveTask({ type: taskType, resolveFn, rejectFn });
    await executeJump(meta.jumpMode, url, ctx, handler, navigateFn, showActionSheetFn);
  },
  /**
   * onShow 回调：处理任务返回结果
   * 消费方在页面 onShow 中调用此方法。
   */
  handleCallback(taskType, rawData, ctx) {
    const entry = getHandler(taskType);
    if (!entry) return rawData;
    const { handler } = entry;
    if (handler.callback) {
      return handler.callback(rawData, ctx);
    }
    return rawData;
  },
  /** 获取 registry 元数据 */
  getMeta: getTaskMeta
};
async function executeJump(jumpMode, url, ctx, handler, navigateFn, showActionSheetFn) {
  switch (jumpMode) {
    case "navigate":
    case "subForm":
    case "webview":
      if (url) navigateFn(url);
      break;
    case "inline": {
      if (!handler.action) {
        console.warn("[TaskRenderer] inline task missing action handler");
        return;
      }
      const result = await handler.action(ctx);
      ctx.saveTask({ type: "inline_done", resolveFn: () => {
      }, rejectFn: () => {
      } });
      break;
    }
    case "actionSheet": {
      if (!showActionSheetFn) {
        console.warn("[TaskRenderer] actionSheet not supported on this platform");
        return;
      }
      const meta = getTaskMeta(ctx.key);
      const actions = meta?.actions || [];
      const idx = await showActionSheetFn(actions.map((a) => ({ label: a.label })));
      if (idx < 0) return;
      const item = actions[idx];
      if (item.type === "navigate" && item.page) {
        navigateFn(item.page);
      }
      break;
    }
  }
}

// output/oss-release/agentprismform-1.4.0-stage/packages/render-task/src/helpers.ts
function classifyTask(props) {
  const taskType = props?.taskType || "";
  const taskCategory = props?.taskCategory || "";
  const meta = taskRegistry[taskType];
  if (meta) {
    return meta.uiCategory;
  }
  if (taskCategory === "CUSTOMER_TASK") return "customer";
  if (taskCategory === "inline") return "inline";
  if (taskCategory === "TASKS") return "native";
  return "subForm";
}
var _keyToCategory = null;
function getKeyToCategory() {
  if (!_keyToCategory) {
    _keyToCategory = {};
    for (const [taskType, meta] of Object.entries(taskRegistry)) {
      _keyToCategory[taskType] = meta.uiCategory;
    }
  }
  return _keyToCategory;
}
function resolveTaskByKey(key) {
  return getKeyToCategory()[key] || null;
}
var TASK_TYPE_LABELS = {
  contact_info: "\u8054\u7CFB\u4EBA\u4FE1\u606F",
  business_info: "\u7ECF\u8425\u4FE1\u606F",
  card_info_auth: "\u8EAB\u4EFD\u8BC1\u8BA4\u8BC1",
  outside_authorize: "\u5916\u90E8\u6388\u6743",
  subForm: "\u5B50\u8868\u5355",
  taxLink: "\u7A0E\u52A1\u94FE\u63A5",
  h5_jump: "H5 \u8DF3\u8F6C",
  standard_tianxun_paas_auth: "\u5929\u8BAF\u6388\u6743",
  tianxun_paas_auth: "\u5929\u8BAF\u6388\u6743",
  signature: "\u624B\u5199\u7B7E\u540D",
  map: "\u5730\u56FE\u9009\u70B9",
  checkCard: "\u7ED1\u5361\u9A8C\u5361",
  wxBill: "\u5FAE\u4FE1\u8D26\u5355",
  signDoc: "\u7B7E\u7AE0\u7B7E\u7F72",
  auth_contract: "\u6388\u6743\u7B7E\u7F72",
  bank_bill_files: "\u6D41\u6C34\u91C7\u96C6",
  xinge_authorize: "\u4FE1\u9E3D\u6388\u6743",
  business_agency: "\u4E1A\u52A1\u529E\u7406\u673A\u6784",
  company_seal: "\u516C\u53F8\u5370\u7AE0",
  inqure_tax_administartion: "\u4E2A\u7A0E\u67E5\u8BE2",
  re_credit_living: "\u6D3B\u4F53\u68C0\u6D4B",
  face_verify_sign: "\u4EBA\u8138\u9A8C\u8BC1",
  navigate_h5_tax_copy: "\u590D\u5236\u94FE\u63A5"
};
var TASK_CATEGORY_LABELS = {
  TASKS: "\u5916\u8DF3\u4EFB\u52A1",
  CUSTOMER_TASK: "\u672C\u5730\u68C0\u6D4B",
  inline: "\u5185\u8054\u64CD\u4F5C"
};
function completeTask(formCore, key, result) {
  formCore.setControlData(key, result, { skipJump: true });
}
export {
  SUB_FORM_PAGE,
  TASK_CATEGORIES,
  TASK_CATEGORY_LABELS,
  TASK_TYPE_LABELS,
  TaskRenderer,
  WEBVIEW_PAGE,
  classifyTask,
  completeTask,
  getTaskHandlers,
  getTaskMeta,
  isKnownTaskType,
  resolveTaskByKey,
  setTaskHandlers,
  taskRegistry
};

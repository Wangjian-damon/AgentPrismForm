"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.taskRegistry = exports.WEBVIEW_PAGE = exports.SUB_FORM_PAGE = void 0;
exports.getTaskMeta = getTaskMeta;
exports.isKnownTaskType = isKnownTaskType;
exports.SUB_FORM_PAGE = '/pages/dynamic-form/sub-form';
exports.WEBVIEW_PAGE = '/packageSub/pages/web/web';
// ─── navigate 模式（7 个） ────────────────────────────────────
const navigateTasks = {
    signature: {
        jumpMode: 'navigate',
        page: '/packageSub/pages/auth/signature',
        callbackKey: 'signatureData',
        category: 'TASKS',
        uiCategory: 'native',
    },
    map: {
        jumpMode: 'navigate',
        page: '/packageSub/pages/auth/map',
        callbackKey: 'selectMapItem',
        category: 'TASKS',
        uiCategory: 'native',
    },
    checkCard: {
        jumpMode: 'navigate',
        page: '/packageSub/pages/bank-card/bind?fromTaxLink=true',
        callbackKey: 'checkCardData',
        category: 'TASKS',
        uiCategory: 'native',
    },
    wxBill: {
        jumpMode: 'navigate',
        page: '/packageCoBorrow/pages/increase-quota/wechat-credit',
        callbackKey: 'wxbillRecordId',
        category: 'TASKS',
        uiCategory: 'native',
    },
    signDoc: {
        jumpMode: 'navigate',
        page: '/packageThird/pages/todo/signAndDoc?needCallBack=1',
        callbackKey: 'hasSignDoc',
        category: 'TASKS',
        uiCategory: 'native',
    },
    auth_contract: {
        jumpMode: 'navigate',
        page: '/packageThird/pages/todo-sign/sign',
        callbackKey: 'auth_contract',
        category: 'TASKS',
        uiCategory: 'native',
    },
    xinge_authorize: {
        jumpMode: 'navigate',
        callbackKey: 'xinge_auth_data',
        category: 'TASKS',
        uiCategory: 'native',
    },
};
// ─── subForm 模式（5 个） ─────────────────────────────────────
const subFormTasks = {
    contact_info: {
        jumpMode: 'subForm',
        page: exports.SUB_FORM_PAGE,
        callbackKey: 'contact_info',
        category: 'TASKS',
        uiCategory: 'subForm',
    },
    business_info: {
        jumpMode: 'subForm',
        page: exports.SUB_FORM_PAGE,
        callbackKey: 'business_info',
        category: 'TASKS',
        uiCategory: 'subForm',
    },
    card_info_auth: {
        jumpMode: 'subForm',
        page: exports.SUB_FORM_PAGE,
        callbackKey: 'card_info_auth',
        category: 'TASKS',
        uiCategory: 'subForm',
    },
    outside_authorize: {
        jumpMode: 'subForm',
        page: exports.SUB_FORM_PAGE,
        callbackKey: 'outside_authorize',
        category: 'TASKS',
        uiCategory: 'subForm',
    },
    subForm: {
        jumpMode: 'subForm',
        page: exports.SUB_FORM_PAGE,
        category: 'TASKS',
        uiCategory: 'subForm',
    },
};
// ─── webview 模式（4 个） ─────────────────────────────────────
const webviewTasks = {
    taxLink: {
        jumpMode: 'webview',
        page: exports.WEBVIEW_PAGE,
        callbackKey: 'taxHandleData',
        category: 'TASKS',
        uiCategory: 'h5',
    },
    standard_tianxun_paas_auth: {
        jumpMode: 'webview',
        page: exports.WEBVIEW_PAGE,
        category: 'TASKS',
        uiCategory: 'h5',
    },
    tianxun_paas_auth: {
        jumpMode: 'webview',
        callbackKey: 'tianxun_paas_auth',
        category: 'TASKS',
        uiCategory: 'h5',
    },
    h5_jump: {
        jumpMode: 'webview',
        page: exports.WEBVIEW_PAGE,
        category: 'TASKS',
        uiCategory: 'h5',
    },
};
// ─── inline 模式（6 个） ──────────────────────────────────────
const inlineTasks = {
    business_agency: {
        jumpMode: 'inline',
        callbackKey: 'userAllotInfo',
        category: 'inline',
        uiCategory: 'api',
    },
    bank_bill_files: {
        jumpMode: 'inline',
        page: '/packageThird/pages/collect-bill/index',
        callbackKey: 'collect_bill_data',
        category: 'TASKS',
        uiCategory: 'native',
    },
    inqure_tax_administartion: {
        jumpMode: 'inline',
        category: 'inline',
        uiCategory: 'api',
    },
    re_credit_living: {
        jumpMode: 'inline',
        callbackKey: 'reCreditLiving',
        category: 'CUSTOMER_TASK',
        uiCategory: 'customer',
    },
    face_verify_sign: {
        jumpMode: 'inline',
        callbackKey: 'creditApplyFaceSignResult',
        category: 'CUSTOMER_TASK',
        uiCategory: 'customer',
    },
    navigate_h5_tax_copy: {
        jumpMode: 'inline',
        category: 'inline',
        uiCategory: 'inline',
    },
};
// ─── actionSheet 模式（1 个） ─────────────────────────────────
const actionSheetTasks = {
    company_seal: {
        jumpMode: 'actionSheet',
        callbackKey: 'company_seal_info',
        actions: [
            { label: '拍摄', type: 'navigate', page: '/packageSub/pages/auth/companySeal/card-photo?cardType=font' },
            { label: '从手机相册中选择', type: 'chooseImage' },
        ],
        category: 'TASKS',
        uiCategory: 'api',
    },
};
// ─── 完整注册表 ────────────────────────────────────────────────
exports.taskRegistry = {
    ...navigateTasks,
    ...subFormTasks,
    ...webviewTasks,
    ...inlineTasks,
    ...actionSheetTasks,
};
/** 获取指定 taskType 的元数据 */
function getTaskMeta(taskType) {
    return exports.taskRegistry[taskType];
}
/** 判断是否为已知的 taskType */
function isKnownTaskType(taskType) {
    return taskType in exports.taskRegistry;
}

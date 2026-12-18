"use strict";
// ═══════════════════════════════════════════════════════════════
// FormCore — 对标 legacy-form-core Form class（完整版）
// 所有 10 个缺口已补齐
// ═══════════════════════════════════════════════════════════════
Object.defineProperty(exports, "__esModule", { value: true });
exports.FormCore = void 0;
const validate_1 = require("./validate");
const relations_1 = require("./relations");
const utils_1 = require("./utils");
const noopStorage = {
    get: () => ({}),
    set: () => { },
    remove: () => { },
};
// ─── FormCore ─────────────────────────────────────────────────
class FormCore {
    constructor(schema, storage, expressionOptions) {
        this._fields = {};
        this._itemMap = {};
        this._relationsMap = {};
        this._listeners = new Map();
        this._isInit = false;
        this._dirtyTracking = false;
        this._queue = [];
        this._pendingAsyncTasks = [];
        this._isProcessing = false;
        this._lastRelationTrace = null;
        this._lastValidateFails = [];
        this.schema = schema;
        this._storage = storage || noopStorage;
        this._expressionOptions = expressionOptions ?? { trust: 'trusted', dialect: 'legacy' };
        for (const group of schema.groups) {
            for (const item of group.items) {
                this._itemMap[item.key] = item;
                if (item.relations && item.relations.length > 0) {
                    this._relationsMap[item.key] = item.relations;
                }
            }
        }
    }
    // ─── 公开 API ───────────────────────────────────────────────
    get fields() { return this._fields; }
    get isInit() { return this._isInit; }
    getItem(key) { return this._itemMap[key]; }
    /** 最近一次联动轨迹（无则 null） */
    getLastRelationTrace() {
        return this._lastRelationTrace ? (0, utils_1.cloneObj)(this._lastRelationTrace) : null;
    }
    /** 最近一批校验失败明细（按发生顺序；新的 setControlData 校验会追加/覆盖同 key） */
    getLastValidateFails() {
        return (0, utils_1.cloneObj)(this._lastValidateFails);
    }
    clearDebugTraces() {
        this._lastRelationTrace = null;
        this._lastValidateFails = [];
    }
    /**
     * explainField（字段可调试快照）：当前态 + 规则摘要 + 作为 source/target 的 relations
     */
    explainField(key) {
        const item = this._itemMap[key];
        const field = this._fields[key];
        if (!item) {
            return { key, exists: false, asSource: [], asTarget: [] };
        }
        const asSource = this._relationsMap[key] ? (0, utils_1.cloneObj)(this._relationsMap[key]) : [];
        const asTarget = [];
        for (const [sourceKey, rels] of Object.entries(this._relationsMap)) {
            for (const relation of rels) {
                if (relation.target === key) {
                    asTarget.push({ sourceKey, relation: (0, utils_1.cloneObj)(relation) });
                }
            }
        }
        return {
            key,
            exists: true,
            type: item.type,
            label: item.label,
            value: field?.value,
            visible: field?.visible,
            disabled: field?.disabled,
            errMsg: field?.errMsg || '',
            warningMsg: field?.warningMsg || '',
            required: item.required === true,
            dataKey: key,
            rules: (item.rules || []).map((r) => ({
                type: r.type,
                message: r.message,
                trigger: r.trigger,
            })),
            asSource,
            asTarget,
        };
    }
    /**
     * 统一表达式 seam；AI/不可信预览传入 untrusted + safe-v1
     */
    _evalLogic(injects, logic) {
        return (0, utils_1.calculateValueFromLogicStr)(injects, logic, this._expressionOptions);
    }
    _recordValidateFail(detail) {
        const entry = { ...detail, at: Date.now() };
        this._lastValidateFails = this._lastValidateFails.filter((d) => d.key !== detail.key);
        this._lastValidateFails.push(entry);
    }
    /**
     * 初始化表单
     * 数据源优先级：initData > storedData > paybackData > defaultValue > defaultSelectCode
     */
    async init(initData) {
        const storageKey = this.schema.storageKey;
        this._global = { SL: {}, selectors: {}, admittanceData: [] };
        // 0. 调用 enumeration / payback / admittance API（localData 单独处理，不发 HTTP）
        const HTTP_SCENES = ['enumeration', 'payback', 'admittance'];
        const httpApis = (this.schema.apis || []).filter(a => HTTP_SCENES.includes(a.scene));
        let enumData = {};
        let paybackData = {};
        let admittanceData = [];
        for (const api of httpApis) {
            try {
                const result = await this._fetchAPI(api);
                if (api.scene === 'enumeration' && result) {
                    enumData = { ...enumData, ...result };
                }
                else if (api.scene === 'payback' && result) {
                    paybackData = { ...paybackData, ...result };
                }
                else if (api.scene === 'admittance' && result) {
                    admittanceData = Array.isArray(result) ? result : [result];
                }
            }
            catch { /* API 失败不阻塞 */ }
        }
        // 存储全局数据
        ;
        this._admittanceData = admittanceData;
        this._enumData = enumData;
        // 处理 localData (对应 global.SL) — 读本地存储，不走 HTTP
        const localApis = (this.schema.apis || []).filter((a) => a.scene === 'localData');
        const sl = {};
        for (const api of localApis) {
            try {
                const params = api.params || [];
                for (const p of params) {
                    if (p.source === 'inject' || p.key) {
                        sl[p.name] = this._storage.get(p.key || p.name);
                    }
                }
            }
            catch { /* ignore */ }
        }
        ;
        this._global = { SL: sl, selectors: enumData, admittanceData };
        let storedData = {};
        if (storageKey) {
            storedData = this._storage.get(storageKey) || {};
        }
        // 1. 初始化每个字段
        for (const group of this.schema.groups) {
            for (const item of group.items) {
                const key = item.key;
                // 合并数据源
                let initVal = undefined;
                if (initData?.[key] !== undefined)
                    initVal = initData[key];
                else if (storedData[key] !== undefined)
                    initVal = storedData[key];
                else if (paybackData[key] !== undefined)
                    initVal = paybackData[key];
                // 【差异3】defaultValue 可能是逻辑表达式，用 global 作为上下文
                if (initVal === undefined && item.defaultValue !== undefined) {
                    initVal = item.defaultValue;
                    if (typeof initVal === 'string' && item.defaultValueMode !== 'literal') {
                        try {
                            const useSafe = this._expressionOptions.dialect === 'safe-v1' ||
                                this._expressionOptions.trust === 'untrusted';
                            const expr = useSafe
                                ? initVal
                                : (initVal.startsWith('return ') ? initVal : 'return ' + initVal);
                            const calcVal = this._evalLogic({ ...(this._global || {}) }, expr);
                            initVal = calcVal !== undefined ? calcVal : initVal;
                        }
                        catch { /* ignore */ }
                    }
                }
                // 【缺口 2】选择器默认值（仅当 initVal 仍为 undefined 且无 defaultValue 时）
                if (initVal === undefined) {
                    initVal = this._resolveSelectDefault(item);
                }
                // backfillable=false → 跳过历史数据
                if (item.backfillable === false && storedData[key] !== undefined) {
                    initVal = item.defaultValue;
                }
                // 【差异5】initOptions 值校验 — 值必须存在选项列表中
                if (item.initOptions && item.initOptions.length > 0 &&
                    initVal != null && initVal !== '' && typeof initVal === 'object' &&
                    !item.isJustValidate) {
                    const opts = item.initOptions;
                    const isSingle = item.props?.isSingle !== false;
                    const isMultiStep = item.extra?.defaultMultiStepCodes;
                    const isSelectCode = item.extra?.defaultSelectCode;
                    if (isMultiStep || isSelectCode) {
                        if (Array.isArray(initVal) && isMultiStep) {
                            let children = opts;
                            let isMatch = true;
                            for (const v of initVal) {
                                const idx = children.findIndex((c) => c.code === v.code && c.name === v.name);
                                if (idx === -1) {
                                    isMatch = false;
                                    break;
                                }
                                children = children[idx]?.child || [];
                            }
                            initVal = isMatch ? initVal : '';
                        }
                        else if (Array.isArray(initVal) && isSelectCode && !isSingle) {
                            const contains = initVal.every((v) => opts.some((o) => o.code === v.code && o.name === v.name));
                            initVal = contains ? initVal : '';
                        }
                        else {
                            initVal = opts.some((o) => o.code === initVal.code && o.name === initVal.name) ? initVal : '';
                        }
                    }
                }
                // 【差异4/8】showValue 用完整 injects 计算（含 form values + global）
                let showValue = '';
                if (initVal != null && initVal !== '' && item.showValueTemplate) {
                    try {
                        const injects = { ...this._buildFormValues(), value: initVal, global: this._global };
                        showValue = String(this._evalLogic(injects, item.showValueTemplate) || '');
                    }
                    catch { /* ignore */ }
                }
                // 兜底：模板失败时（如 address 字符串值），手动拼 showValue
                if (!showValue && initVal != null && initVal !== '') {
                    if (Array.isArray(initVal)) {
                        showValue = initVal.map((v) => v.name || v).join('');
                    }
                    else {
                        showValue = String(initVal);
                    }
                }
                this._fields[key] = {
                    value: initVal !== undefined ? initVal : '',
                    showValue,
                    visible: item.visible !== false,
                    disabled: item.disabled === true,
                    focused: false,
                    errMsg: '',
                    warningMsg: '',
                    valueType: item.valueType,
                    defaultValue: item.defaultValue,
                };
                // 【缺口 3】处理 extra 中的 init* 动态字段
                if (item.extra) {
                    for (const ek of Object.keys(item.extra)) {
                        if (ek.startsWith('init') && typeof item.extra[ek] === 'string') {
                            try {
                                const computed = this._evalLogic({ ...this._buildFormValues(), global: this._global, value: initVal }, item.extra[ek]);
                                if (computed !== undefined) {
                                    this._fields[key][ek.replace(/^init/, '')] = computed;
                                }
                            }
                            catch { /* ignore */ }
                        }
                    }
                }
            }
        }
        // 2. 【缺口 4】初始化联动 — 考虑 relationsWhenHidden
        for (const group of this.schema.groups) {
            for (const item of group.items) {
                const field = this._fields[item.key];
                if (!field)
                    continue;
                const shouldFire = item.initRelationsAtStart &&
                    this._relationsMap[item.key] &&
                    (field.visible || item.relationsWhenHidden) &&
                    !field.errMsg;
                if (shouldFire) {
                    const value = field.value;
                    if ((0, utils_1.isValidValue)(value)) {
                        this._trackAsync(this._applyRelations(item.key, value));
                    }
                    else {
                        // 空源值也有确定的可见/禁用状态；保持远程及赋值联动的既有空值跳过行为。
                        this._trackAsync(this._applyRelations(item.key, value, true));
                    }
                }
            }
        }
        // 等待所有 initRelationsAtStart 联动完成 + 级联异步任务（如地址字符串解析）
        while (this._pendingAsyncTasks.length > 0) {
            const tasks = this._pendingAsyncTasks.splice(0);
            await Promise.all(tasks);
        }
        this._isInit = true;
        this._dirtyTracking = true;
        await this._emit('afterInit', (0, utils_1.cloneObj)(this._fields));
    }
    /**
     * 设置控件数据 — 完整中间件管道
     * eventType 控制校验/存储时机（对标 parser IGNORE_FORMEVENTTYPES）
     */
    setControlData(key, value, opts) {
        if (!this._fields[key] && !this._itemMap[key])
            return;
        // 对标 parser: inputChange/inputFocus/pickShow → 忽略（仅用于埋点）
        const IGNORED = ['inputChange', 'inputFocus', 'pickShow'];
        if (opts?.eventType &&
            IGNORED.includes(opts.eventType) &&
            !(this._itemMap[key]?.type === 'list' && opts.eventType === 'inputChange')) {
            this._emit('controlAction', { key, eventType: opts.eventType, value });
            return;
        }
        // searchChange → 跳过联动
        if (opts?.eventType === 'searchChange') {
            opts = { ...opts, skipRelation: true };
        }
        const task = () => {
            const item = this._itemMap[key];
            // 【缺口 5】clearValue / clearBoth
            if (opts?.changeType === 'clear') {
                const extra = item?.extra || {};
                const clearBoth = extra['clearBoth'];
                const clearVal = extra['clearValue'];
                value = clearVal !== undefined ? clearVal : (item?.defaultValue ?? '');
                if (Array.isArray(clearBoth)) {
                    for (const target of clearBoth) {
                        if (this._fields[target]) {
                            if (this._dirtyTracking && this._fields[target].value !== '')
                                this._fields[target]._dirty = true; // 联动清除标记 dirty
                            this._fields[target].value = '';
                            this._fields[target].showValue = '';
                            this._fields[target].errMsg = '';
                        }
                    }
                }
            }
            // 标记 dirty：仅当 _dirtyTracking 开启且值实际变化
            if (this._dirtyTracking && this._fields[key]) {
                const oldVal = this._fields[key].value;
                if (oldVal !== value) {
                    this._fields[key]._dirty = true;
                }
            }
            // 1. processForExtraControlWork
            if (opts?.extraFields) {
                Object.assign(this._fields[key], opts.extraFields);
            }
            // 2. processForChangeControlValue
            this._fields[key].value = value;
            this._computeShowValue(key, value, item);
            // Collection rules（集合规则）使用列表容器提供上下文；blur（失焦）或列表值变更时重算。
            if (!opts?.skipVerify &&
                item?.type === 'list' &&
                (opts?.eventType === undefined ||
                    opts.eventType === 'inputChange' ||
                    opts.eventType === 'inputBlur' ||
                    opts.eventType === 'confirm')) {
                this._validateListCollections(key, value, 'blur', true);
            }
            // 3. 【差异6】processForVerifyControl — isExportMsg 默认 false
            if (!opts?.skipVerify) {
                const hasRules = item?.rules && item.rules.length > 0;
                const hasWarnings = item?.warningRules && item.warningRules.length > 0;
                const hasRequired = item?.required;
                if (hasRules || hasWarnings || hasRequired) {
                    const result = (0, validate_1.validateControlValue)({
                        expressionOptions: this._expressionOptions,
                        item: item,
                        value,
                        formValues: this._buildFormValues(),
                    });
                    // trigger='blur'（或未设）→ 即时展示；全部 trigger='submit' → 延迟到 collectFormData
                    const allSubmitOnly = item?.rules && item.rules.length > 0 &&
                        item.rules.every((r) => r.trigger === 'submit');
                    if (allSubmitOnly) {
                        this._fields[key]._pendingErrMsg = result.errMsg;
                    }
                    else {
                        this._fields[key].errMsg = result.errMsg;
                        this._fields[key].warningMsg = result.popMsg;
                    }
                    if (result.errMsg || result.popMsg) {
                        this._recordValidateFail({
                            key,
                            errMsg: result.errMsg,
                            popMsg: result.popMsg,
                            value,
                            rules: (item?.rules || [])
                                .filter((r) => !allSubmitOnly || r.trigger === 'submit')
                                .map((r) => ({ type: r.type, message: r.message, trigger: r.trigger })),
                        });
                        this._emit('checkFail', {
                            key,
                            errMsg: result.errMsg,
                            popMsg: result.popMsg,
                            value,
                            rules: (item?.rules || []).map((r) => ({
                                type: r.type,
                                message: r.message,
                                trigger: r.trigger,
                            })),
                        });
                    }
                    else {
                        this._lastValidateFails = this._lastValidateFails.filter((d) => d.key !== key);
                    }
                }
            }
            // 4. processForStoreControl
            this._persistField(key);
            // 5. 【缺口 7】processForLinkageControls — 考虑 relationsWhenHidden
            const shouldRelate = !opts?.skipRelation &&
                (this._fields[key].visible || item?.relationsWhenHidden);
            if (shouldRelate) {
                this._trackAsync(this._applyRelations(key, value));
            }
            // afterChange 回调
            this._emit('afterChange', { key, value });
            // task 类型：发射 controlJump，消费者处理外跳；回写时 skipJump=true 防循环
            if (item?.type === 'task' && !opts?.skipJump) {
                this._emit('controlJump', {
                    key,
                    value,
                    taskType: item.props?.taskType,
                    taskCategory: item.props?.taskCategory,
                    props: item.props,
                });
            }
        };
        this._queue.push(task);
        if (!this._isProcessing)
            this._drainQueue();
    }
    /**
     * 校验所有可见字段，设置 errMsg 并触发 afterChange
     * 用于提交前展示所有错误
     */
    validateAll() {
        let hasError = false;
        for (const key of Object.keys(this._fields)) {
            const field = this._fields[key];
            const item = this._itemMap[key];
            if (!item)
                continue;
            if (!field.visible)
                continue;
            // 跳过 AI 卡片模式中不渲染的项（agreement + task key + 无 label 隐藏项）
            if (item.type === 'agreement')
                continue;
            if (!item.label)
                continue;
            // 也检查 submit-only 规则
            if (field._pendingErrMsg) {
                field.errMsg = field._pendingErrMsg;
                delete field._pendingErrMsg;
            }
            const result = (0, validate_1.validateControlValue)({
                expressionOptions: this._expressionOptions,
                item,
                value: field.value,
                formValues: this._buildFormValues(),
            });
            if (result.errMsg) {
                field.errMsg = result.errMsg;
                hasError = true;
            }
            else {
                field.errMsg = '';
            }
            field.warningMsg = result.popMsg;
            if (result.errMsg || result.popMsg) {
                this._emit('checkFail', {
                    key,
                    errMsg: result.errMsg,
                    popMsg: result.popMsg,
                    value: field.value,
                });
            }
            if (item.type === 'list') {
                const hasCollectionError = this._validateListCollections(key, field.value, 'submit', true);
                if (hasCollectionError)
                    hasError = true;
            }
        }
        // Always emit afterChange after validateAll so UI syncs (show new errors / clear old ones)
        this._emit('afterChange', { validateAll: true, hasError });
        return !hasError;
    }
    getControlData(key) {
        return this._fields[key] ? (0, utils_1.cloneObj)(this._fields[key]) : undefined;
    }
    /**
     * 【差异1+差异2 修复】收集表单数据 — 对标原 collectFormData
     */
    collectFormData(opts) {
        const result = {};
        const visiblePaths = [];
        // 第一阶段：处理隐藏控件 + 收集可见控件路径（差异2）
        for (const key of Object.keys(this._fields)) {
            const field = this._fields[key];
            const item = this._itemMap[key];
            if (!item)
                continue;
            if (!field.visible) {
                const value = item.collectWhenHidden ? field.value : item.defaultValue;
                if ((0, utils_1.isValidValue)(value)) {
                    result[key] = value;
                }
                if (!result[key] ||
                    (Array.isArray(result[key]) && !result[key].length)) {
                    delete result[key];
                    continue;
                }
            }
            if (field.visible) {
                visiblePaths.push(key);
            }
        }
        // 第二阶段（差异1）：对可见字段重新走中间件管道（submit 校验）
        for (const key of visiblePaths) {
            const task = () => {
                const field = this._fields[key];
                const item = this._itemMap[key];
                if (!item)
                    return;
                // processForVerifyControl with triggerTime='submit'
                if (!opts?.skipVerify && item.rules && item.rules.length > 0) {
                    const result = (0, validate_1.validateControlValue)({
                        expressionOptions: this._expressionOptions,
                        item,
                        value: field.value,
                        formValues: this._buildFormValues(),
                    });
                    field.errMsg = result.errMsg;
                    field.warningMsg = result.popMsg;
                }
                if (!opts?.skipVerify && item.type === 'list') {
                    this._validateListCollections(key, field.value, 'submit', true);
                }
            };
            task(); // 同步执行
        }
        // 第三阶段：统一处理验证和数据收集
        for (const key of visiblePaths) {
            const field = this._fields[key];
            const item = this._itemMap[key];
            if (!item)
                continue;
            if (item.submittable === false)
                continue;
            if (!opts?.skipVerify) {
                // 检查 submit-only 校验错误
                if (field._pendingErrMsg) {
                    field.errMsg = field._pendingErrMsg;
                    delete field._pendingErrMsg;
                }
                if (field.errMsg) {
                    throw new Error(`字段校验失败: ${key}, 错误信息: ${field.errMsg}`);
                }
                const collectionErrors = field.collectionErrors;
                const firstCollectionError = collectionErrors && Object.entries(collectionErrors)[0];
                if (firstCollectionError) {
                    throw new Error(`字段校验失败: ${firstCollectionError[0]}, 错误信息: ${firstCollectionError[1]}`);
                }
            }
            result[key] = item.emptyValuePolicy === 'preserve' && (0, validate_1.isEmptyValue)(field.value)
                ? field.value : (0, utils_1.adjustValueType)(field.value, item.valueType);
        }
        this._emit('fetchFormFields', result);
        return result;
    }
    /**
     * 【缺口 9】异步收集（含 serverValidate）
     */
    async collectFormDataAsync(opts) {
        const result = {};
        for (const key of Object.keys(this._fields)) {
            const field = this._fields[key];
            const item = this._itemMap[key];
            if (!item)
                continue;
            if (!field.visible && !item.collectWhenHidden)
                continue;
            if (item.submittable === false)
                continue;
            if (!opts?.skipVerify && field.visible) {
                // check submit-only rules
                if (field._pendingErrMsg) {
                    field.errMsg = field._pendingErrMsg;
                    delete field._pendingErrMsg;
                    throw new Error(`字段校验失败: ${key}, ${field.errMsg}`);
                }
                const valResult = (0, validate_1.validateControlValue)({
                    expressionOptions: this._expressionOptions,
                    item, value: field.value, formValues: this._buildFormValues(),
                });
                if (valResult.errMsg) {
                    field.errMsg = valResult.errMsg;
                    throw new Error(`字段校验失败: ${key}, ${valResult.errMsg}`);
                }
                if (item.type === 'list' && this._validateListCollections(key, field.value, 'submit', true)) {
                    const collectionErrors = field.collectionErrors;
                    const firstCollectionError = Object.entries(collectionErrors)[0];
                    throw new Error(`字段校验失败: ${firstCollectionError[0]}, ${firstCollectionError[1]}`);
                }
                // serverValidate 异步校验
                if (item.serverValidate && (item.required !== false || !(0, validate_1.isEmptyValue)(field.value))) {
                    try {
                        const api = (this.schema.apis || []).find(a => a.id === item.serverValidate);
                        if (api) {
                            const svResult = await this._fetchAPI(api, { key, value: field.value });
                            if (svResult && svResult.code !== 0) {
                                field.errMsg = svResult.msg || '服务端校验不通过';
                                throw new Error(`字段校验失败: ${key}, ${field.errMsg}`);
                            }
                            field.errMsg = '';
                        }
                    }
                    catch (e) {
                        if (e.message?.includes('字段校验失败'))
                            throw e;
                        // API 调用失败不阻塞
                    }
                }
            }
            result[key] = item.emptyValuePolicy === 'preserve' && (0, validate_1.isEmptyValue)(field.value)
                ? field.value : (0, utils_1.adjustValueType)(field.value, item.valueType);
        }
        this._emit('fetchFormFields', result);
        return result;
    }
    /**
     * 【缺口 10】提交表单 — isClearStore
     */
    async submitForm(opts) {
        let formData = await this.collectFormDataAsync(opts);
        const beforeResult = await this._emitAsync('beforeSubmit', formData);
        if (beforeResult !== undefined)
            formData = beforeResult;
        let response;
        let err;
        try {
            const submitApi = (this.schema.apis || []).find(a => a.id === this.schema.submitApi);
            if (submitApi) {
                response = await this._fetchAPI(submitApi, { submitData: formData });
            }
        }
        catch (e) {
            err = e;
        }
        await this._emitAsync('afterSubmit', { response, err });
        if (opts?.isClearStore)
            this.clearStore();
        if (err)
            throw err;
        return response;
    }
    clearStore() {
        if (this.schema.storageKey) {
            this._storage.remove(this.schema.storageKey);
        }
    }
    on(event, handler) {
        const list = this._listeners.get(event) || [];
        list.push(handler);
        this._listeners.set(event, list);
    }
    off(event, handler) {
        const list = this._listeners.get(event) || [];
        this._listeners.set(event, list.filter((h) => h !== handler));
    }
    destroy() {
        this._listeners.clear();
        this._fields = {};
        this._itemMap = {};
        this._relationsMap = {};
    }
    /**
     * 公开的 API 调用方法（供控件层主动发起请求：搜索、验证码等）
     * @param apiIdOrApi - API ID 字符串或 FormApi 对象
     * @param injects - 额外注入的上下文参数
     * @returns 经过 interptor 转换后的响应数据
     */
    async fetchApi(apiIdOrApi, injects) {
        let api;
        if (typeof apiIdOrApi === 'string') {
            api = (this.schema.apis || []).find(a => a.id === apiIdOrApi);
        }
        else {
            api = apiIdOrApi;
        }
        if (!api) {
            // 未注册的 API → 直接发射事件让消费者处理
            return this._emitAsync('fetchAPI', {
                id: typeof apiIdOrApi === 'string' ? apiIdOrApi : apiIdOrApi.id,
                scene: 'other',
                extraParams: injects || {},
                injects: { ...this._buildFormValues(), global: this._global, ...injects },
            });
        }
        return this._fetchAPI(api, injects);
    }
    flush() {
        while (this._queue.length > 0) {
            const task = this._queue.shift();
            if (task) {
                try {
                    task();
                }
                catch { /* ignore */ }
            }
        }
        this._isProcessing = false;
    }
    async flushAsync() {
        this.flush();
        // 等待所有异步联动完成（远端 API 调用）
        while (this._pendingAsyncTasks.length > 0) {
            const tasks = this._pendingAsyncTasks.splice(0);
            await Promise.all(tasks);
        }
    }
    /**
     * 搜集增量字段数据，转换为 interrupt item 格式。
     * 仅返回 _dirty=true 且值与原始 answer 不同的字段。
     *
     * @param interruptItems - AI 对话返回的原始 interrupt.data.items（作为模板和基线）
     * @returns 仅包含被修改字段的 InterruptItem[]（与入参格式一致）
     */
    collectDirtyData(interruptItems) {
        const results = [];
        for (const template of interruptItems) {
            const key = template.item_key;
            const field = this._fields[key];
            if (!field)
                continue;
            // 跳过未改动的字段
            if (!field._dirty)
                continue;
            // 跳过不可见字段（联动隐藏的不算）
            if (!field.visible)
                continue;
            // 跳过值没有实质变化的字段（double-check）
            const formatted = this._formatInterruptAnswer(key, field.value);
            if (formatted.answer === template.answer)
                continue;
            // 组装输出：复用模板字段 + 替换值
            const newItem = {
                ...template,
                answer: formatted.answer,
                answered: true,
            };
            // 如果原始 item 有 answer_items，产出时也带 answer_items
            if (template.answer_items !== undefined || formatted.answerItems !== undefined) {
                newItem.answer_items = formatted.answerItems || template.answer_items;
            }
            // 如果原始 item 有 answer_extra_json（地址），产出时也带
            if (template.answer_extra_json !== undefined || formatted.extraJson !== undefined) {
                newItem.answer_extra_json = formatted.extraJson || template.answer_extra_json;
            }
            results.push(newItem);
        }
        return results;
    }
    /**
     * 重置 dirty 标记。
     * 不带参数：重置所有字段
     * 带参数：重置指定字段
     */
    resetDirty(key) {
        if (key) {
            if (this._fields[key]) {
                delete this._fields[key]._dirty;
            }
        }
        else {
            for (const k of Object.keys(this._fields)) {
                delete this._fields[k]._dirty;
            }
        }
    }
    _trackAsync(promise) {
        this._pendingAsyncTasks.push(promise);
        promise.finally(() => {
            const idx = this._pendingAsyncTasks.indexOf(promise);
            if (idx >= 0)
                this._pendingAsyncTasks.splice(idx, 1);
        });
    }
    // ─── 内部方法 ────────────────────────────────────────────────
    _drainQueue() {
        if (this._isProcessing)
            return;
        this._isProcessing = true;
        while (this._queue.length > 0) {
            const task = this._queue.shift();
            if (task) {
                try {
                    task();
                }
                catch { /* ignore */ }
            }
        }
        this._isProcessing = false;
    }
    _computeShowValue(key, value, item) {
        const it = item || this._itemMap[key];
        if (it?.showValueTemplate && value != null && value !== '') {
            try {
                const injects = { ...this._buildFormValues(), value, global: this._global };
                this._fields[key].showValue = String(this._evalLogic(injects, it.showValueTemplate) || '');
            }
            catch { /* ignore */ }
        }
        else if (Array.isArray(value) && value.length > 0) {
            // 地址/级联数组：拼接 name + 设置 province/city/country
            this._fields[key].showValue = value.map((v) => v.name || v).join('');
            if (value[0]?.adcode) {
                this._fields[key].province = value[0].name;
                this._fields[key].province_code = value[0].adcode;
            }
            if (value[1]?.adcode) {
                this._fields[key].city = value[1].name;
                this._fields[key].city_code = value[1].adcode;
            }
            if (value[2]?.adcode) {
                this._fields[key].country = value[2].name;
                this._fields[key].country_code = value[2].adcode;
            }
            this._computeExtraJson(key);
        }
        else if (value != null && value !== '') {
            if (typeof value === 'object' && value.name) {
                this._fields[key].showValue = value.name;
            }
            else {
                this._fields[key].showValue = String(value);
            }
        }
        else {
            this._fields[key].showValue = '';
        }
    }
    _computeExtraJson(key) {
        const field = this._fields[key];
        if (!field)
            return;
        field.extraJson = JSON.stringify({
            province_code: field.province_code || '',
            province_name: field.province || '',
            city_code: field.city_code || '',
            city_name: field.city || '',
            district_code: field.country_code || '',
            district_name: field.country || '',
            rd_code: '',
            rd_name: '',
            location: '',
            town_code: '',
            town_name: '',
        });
    }
    async _applyRelations(sourceKey, value, localStateOnly = false) {
        const relations = this._relationsMap[sourceKey]?.filter(relation => !localStateOnly ||
            (relation.type === 'local' && (relation.effect === 'visible' || relation.effect === 'disabled')));
        if (!relations || relations.length === 0)
            return;
        // 【缺口 11】过滤 when 条件
        const whenActiveFlags = new Map();
        const activeRels = relations.filter((r) => {
            let active = true;
            if (!r.when)
                active = true;
            else if (typeof r.when === 'boolean')
                active = r.when;
            else if (typeof r.when === 'object' && 'logic' in r.when) {
                try {
                    active = !!this._evalLogic({ ...this._buildFormValues(), value }, r.when.logic);
                }
                catch {
                    active = false;
                }
            }
            whenActiveFlags.set(r, active);
            return active;
        });
        const localRels = activeRels.filter((r) => r.type === 'local');
        const remoteRels = activeRels.filter((r) => r.type === 'remote');
        // remote 联动
        let remoteData = {};
        for (const rel of remoteRels) {
            if (rel.api) {
                try {
                    const api = (this.schema.apis || []).find(a => a.id === rel.api);
                    if (api) {
                        const result = await this._fetchAPI(api, { sourceKey, value });
                        if (result)
                            remoteData = { ...remoteData, ...result };
                    }
                }
                catch { /* ignore */ }
            }
        }
        const snapshot = this._buildSnapshot();
        for (const k of Object.keys(remoteData)) {
            if (snapshot[k])
                snapshot[k].value = remoteData[k];
        }
        const effects = (0, relations_1.resolveRelations)({
            sourceKey, value, formSnapshot: snapshot, relations: localRels,
            expressionOptions: this._expressionOptions,
        });
        const applied = [];
        // 远端联动结果直接写入目标字段
        for (const rel of remoteRels) {
            const target = rel.target;
            if (!target || !this._fields[target])
                continue;
            const field = this._fields[target];
            switch (rel.effect) {
                case 'value': {
                    const oldValue = field.value;
                    const newVal = snapshot[target]?.value;
                    if (newVal !== undefined && newVal !== oldValue) {
                        if (this._dirtyTracking)
                            field._dirty = true; // 联动修改标记 dirty
                        field.value = newVal;
                        this._computeShowValue(target, newVal);
                        this._persistField(target);
                        this._emit('afterChange', { key: target, value: newVal });
                        applied.push({
                            target, effect: 'value', type: 'remote', oldValue, newValue: newVal, logic: rel.logic,
                        });
                    }
                    break;
                }
                case 'visible':
                    if (typeof snapshot[target]?.visible === 'boolean') {
                        const oldValue = field.visible;
                        const newValue = snapshot[target].visible;
                        field.visible = newValue;
                        if (oldValue !== newValue) {
                            applied.push({
                                target, effect: 'visible', type: 'remote', oldValue, newValue, logic: rel.logic,
                            });
                        }
                    }
                    break;
                case 'disabled':
                    if (typeof snapshot[target]?.disabled === 'boolean') {
                        const oldValue = field.disabled;
                        const newValue = snapshot[target].disabled;
                        field.disabled = newValue;
                        if (oldValue !== newValue) {
                            applied.push({
                                target, effect: 'disabled', type: 'remote', oldValue, newValue, logic: rel.logic,
                            });
                        }
                    }
                    break;
            }
        }
        // 本地联动 effect
        for (const effect of effects) {
            const field = this._fields[effect.target];
            if (!field)
                continue;
            const oldValue = effect.effect === 'value' ? field.value
                : effect.effect === 'visible' ? field.visible
                    : field.disabled;
            switch (effect.effect) {
                case 'value':
                    if (this._dirtyTracking)
                        field._dirty = true; // 联动修改标记 dirty
                    field.value = effect.newValue;
                    this._computeShowValue(effect.target, effect.newValue);
                    this._persistField(effect.target);
                    this._emit('afterChange', { key: effect.target, value: effect.newValue });
                    break;
                case 'visible':
                    field.visible = effect.newValue;
                    break;
                case 'disabled':
                    field.disabled = effect.newValue;
                    break;
            }
            if (oldValue !== effect.newValue) {
                const matched = localRels.find((r) => r.target === effect.target && r.effect === effect.effect);
                applied.push({
                    target: effect.target,
                    effect: effect.effect,
                    type: 'local',
                    oldValue,
                    newValue: effect.newValue,
                    logic: matched?.logic,
                });
            }
        }
        const trace = {
            sourceKey,
            sourceValue: value,
            at: Date.now(),
            evaluated: relations.map((r) => ({
                target: r.target,
                effect: r.effect,
                type: r.type,
                whenActive: whenActiveFlags.get(r) !== false,
                logic: r.logic,
            })),
            applied,
        };
        this._lastRelationTrace = trace;
        this._emit('relationTrace', (0, utils_1.cloneObj)(trace));
    }
    _persistField(key) {
        const item = this._itemMap[key];
        if (!item || item.persistable === false)
            return;
        if (!this.schema.storageKey)
            return;
        const stored = this._storage.get(this.schema.storageKey) || {};
        stored[key] = this._fields[key]?.value;
        this._storage.set(this.schema.storageKey, stored);
    }
    _buildSnapshot() {
        const s = {};
        for (const k of Object.keys(this._fields)) {
            const f = this._fields[k];
            s[k] = { value: f.value, visible: f.visible, disabled: f.disabled };
        }
        return s;
    }
    _buildFormValues() {
        const v = {};
        for (const k of Object.keys(this._fields))
            v[k] = this._fields[k].value;
        return v;
    }
    _buildFormValuesWithBusinessFields() {
        const values = this._buildFormValues();
        for (const key of Object.keys(this._fields)) {
            const businessField = this._itemMap[key]?.extra?.businessField;
            if (typeof businessField === 'string' && !(businessField in values)) {
                values[businessField] = this._fields[key].value;
            }
        }
        return values;
    }
    _validateListCollections(key, value, trigger, emitErrors) {
        const item = this._itemMap[key];
        const field = this._fields[key];
        if (!item || !field || item.type !== 'list')
            return false;
        const issues = (0, validate_1.validateCollectionRules)(item, key, value, trigger, this._buildFormValuesWithBusinessFields());
        const collectionErrors = {};
        for (const issue of issues) {
            collectionErrors[issue.path] = issue.message;
            if (emitErrors) {
                this._emit('checkFail', {
                    key: issue.path,
                    errMsg: issue.message,
                    popMsg: '',
                    value,
                });
            }
        }
        if (Object.keys(collectionErrors).length > 0) {
            field.collectionErrors = collectionErrors;
        }
        else {
            delete field.collectionErrors;
        }
        return issues.length > 0;
    }
    /**
     * 将当前字段值转换为 interrupt item 格式
     * select → "code: name" + answer_items
     * address → 拼接名 + answer_extra_json
     * input/text → String(value)
     */
    _formatInterruptAnswer(key, value) {
        const item = this._itemMap[key];
        const type = item?.type || 'input';
        const result = {
            answer: '',
        };
        // address 类型：构建结构化地址
        if (/^address/.test(type) && Array.isArray(value) && value.length > 0) {
            const names = value.map((v) => v.name || '').filter(Boolean);
            result.answer = names.join('');
            const extra = {
                province_code: value[0]?.adcode || '',
                province_name: value[0]?.name || '',
                city_code: value[1]?.adcode || '',
                city_name: value[1]?.name || '',
                district_code: value[2]?.adcode || '',
                district_name: value[2]?.name || '',
                rd_code: '',
                rd_name: '',
                location: '',
                town_code: '',
                town_name: '',
            };
            result.extraJson = JSON.stringify(extra);
            return result;
        }
        // select / cascader / search 单选：{code, name} → "code: name" + answer_items
        if ((type === 'select' || type === 'cascader' || type === 'search') &&
            value != null &&
            typeof value === 'object' &&
            !Array.isArray(value) &&
            value.code !== undefined) {
            result.answer = `${value.code}: ${value.name || ''}`;
            result.answerItems = [{ code: String(value.code), name: value.name || '' }];
            return result;
        }
        // select 多选：[{code, name}, ...]
        if ((type === 'select' || type === 'cascader') &&
            Array.isArray(value) &&
            value.length > 0 &&
            value[0]?.code !== undefined) {
            result.answer = value.map((v) => `${v.code}: ${v.name || ''}`).join(', ');
            result.answerItems = value.map((v) => ({ code: String(v.code), name: v.name || '' }));
            return result;
        }
        // 默认：字符串化
        if (value != null && value !== '') {
            if (typeof value === 'object' && value.name) {
                result.answer = String(value.name);
            }
            else {
                result.answer = String(value);
            }
        }
        return result;
    }
    /**
     * 【差异7】选择器默认值解析 — 对标 getDefaultValue
     */
    _resolveSelectDefault(item) {
        const extra = item.extra || {};
        // 1. defaultSelectCode
        if (extra.defaultSelectCode !== undefined || item.props?.defaultSelectCode !== undefined) {
            return this._normalSelectDefault(item);
        }
        // 2. defaultMultiStepCodes
        if (extra.defaultMultiStepCodes !== undefined || item.props?.defaultMultiStepCodes !== undefined) {
            return this._multiStepSelectDefault(item);
        }
        // 3. initOptions 存在 → []
        if (item.initOptions && item.initOptions.length > 0)
            return [];
        // 4. 否则
        return item.defaultValue;
    }
    _normalSelectDefault(item) {
        const code = String(item.extra?.defaultSelectCode ?? item.props?.defaultSelectCode ?? '');
        const codes = code.trim().split(',');
        const opts = item.initOptions || [];
        const isSingle = item.props?.isSingle !== false;
        if (!isSingle) {
            return opts.filter((o) => codes.includes(String(o.code)));
        }
        return opts.find((o) => o.code === code) || null;
    }
    _multiStepSelectDefault(item) {
        const code = String(item.extra?.defaultMultiStepCodes ?? item.props?.defaultMultiStepCodes ?? '');
        const codes = code.trim().split(',');
        if (codes.length < 2)
            return [];
        const opts = item.initOptions || [];
        const l1 = opts.find((o) => o.code === codes[0]);
        if (!l1 || !Array.isArray(l1.child))
            return [];
        const l2 = l1.child.find((c) => c.code === codes[1]);
        if (!l2)
            return [];
        return [{ code: l1.code, name: l1.name }, { code: l2.code, name: l2.name }];
    }
    /**
     * 对标原 legacy-form-core processRequest + parser-mixin doSpecificFetch：
     * 0. accessMode 校验（非前端直调 → 跳过）
     * 1. additionParams → 从 injects 计算额外请求参数
     * 2. api.params → 逐参数注入，emit addApiParam 让消费者处理，回退到 default
     * 3. 发射 fetchAPI 事件 → 消费者执行 HTTP 调用
     * 4. interptor → 转换响应数据
     * 5. extraLogic → 副作用（如弹窗提示）
     * 6. failback → 错误时兜底返回
     */
    async _fetchAPI(api, extraInjects) {
        const injects = {
            ...this._buildFormValues(),
            global: this._global,
            ...extraInjects,
        };
        // 注意：accessMode 校验是消费者层面的职责（对标 parser-mixin doSpecificFetch）
        // FormCore 核心不做 accessMode 过滤，由 fetchAPI handler 自行判断
        // 1. 计算 additionParams（模板字符串 → 拼接额外请求参数）
        let extraParams = {};
        if (api.additionParams) {
            try {
                const computed = this._evalLogic(injects, api.additionParams);
                if (computed && typeof computed === 'object') {
                    extraParams = computed;
                }
            }
            catch { /* ignore */ }
        }
        // 2. api.params 逐参数注入 — 对标 doSpecificFetch + onAddFormApiParams
        if (api.params && api.params.length > 0) {
            for (const param of api.params) {
                // 已经由 additionParams 设置了 → 跳过
                if (extraParams[param.name] !== undefined)
                    continue;
                // 发射 addApiParam → 消费者可注入业务参数（如 anti_fraud, openId 等）
                const injected = await this._emitAsync('addApiParam', {
                    api,
                    paramName: param.name,
                    defaultValue: param.default,
                    injects,
                });
                if (injected !== undefined) {
                    extraParams[param.name] = injected;
                }
                else if (param.default !== undefined) {
                    // 回退到 param.default
                    extraParams[param.name] = param.default;
                }
            }
        }
        // 3. 发射 fetchAPI → 消费者执行 HTTP
        let res;
        let fetchErr;
        try {
            res = await this._emitAsync('fetchAPI', {
                id: api.id,
                scene: api.scene,
                api,
                extraParams,
                injects,
            });
        }
        catch (err) {
            fetchErr = err;
        }
        // _emitAsync 内部吞 handler 错误，res 为 undefined 也表示失败
        if (fetchErr || res === undefined) {
            // 6. failback → 错误兜底
            if (api.failback) {
                try {
                    return this._evalLogic(injects, api.failback);
                }
                catch { /* ignore */ }
            }
            if (fetchErr)
                throw fetchErr;
            return undefined;
        }
        // 4. interptor → 转换响应
        let response = res;
        if (api.interptor) {
            try {
                const transformed = this._evalLogic({ ...injects, res }, api.interptor);
                if (transformed !== undefined) {
                    response = transformed;
                }
            }
            catch { /* ignore */ }
        }
        // 5. extraLogic → 副作用（不改变返回值）
        if (api.extraLogic) {
            try {
                this._evalLogic({ ...injects, response }, api.extraLogic);
            }
            catch { /* ignore */ }
        }
        return response;
    }
    _emit(event, ...args) {
        const list = this._listeners.get(event) || [];
        for (const h of list) {
            try {
                h(...args);
            }
            catch { /* ignore */ }
        }
    }
    async _emitAsync(event, ...args) {
        const list = this._listeners.get(event) || [];
        let result;
        for (const h of list) {
            try {
                const r = await h(...args);
                if (r !== undefined)
                    result = r;
            }
            catch { /* ignore */ }
        }
        return result;
    }
}
exports.FormCore = FormCore;

"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.INTAKE_VIEWS = void 0;
exports.normalizeIntakeView = normalizeIntakeView;
exports.getViewMeta = getViewMeta;
exports.INTAKE_VIEWS = [
    {
        id: 'flow',
        shortName: '填写',
        name: '聚焦填写',
        iconName: 'layers',
        tagline: '单焦点卡片零断点推进，拍图/说话/手填全顺手',
    },
    {
        id: 'prose',
        shortName: '言笺',
        name: '言笺核对',
        iconName: 'doc',
        tagline: '自然语言陈述总览，一眼查错、连跳微调与落款签发',
    },
    {
        id: 'classic',
        shortName: '清单',
        name: '极简清单',
        iconName: 'list',
        tagline: '适合 1～4 项微表与完整字段对照',
    },
];
function normalizeIntakeView(raw) {
    if (raw === 'prose')
        return 'prose';
    if (raw === 'classic')
        return 'classic';
    return 'flow';
}
function getViewMeta(id) {
    return exports.INTAKE_VIEWS.find((v) => v.id === id) || exports.INTAKE_VIEWS[0];
}

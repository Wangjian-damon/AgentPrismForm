"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.normalizeChinaAddress = normalizeChinaAddress;
exports.isDormitoryOrTenureOnlyAddress = isDormitoryOrTenureOnlyAddress;
exports.isGenericOrDescriptiveOrgName = isGenericOrDescriptiveOrgName;
exports.extractSpokenAddressMention = extractSpokenAddressMention;
exports.lookupChinaAdminDivision = lookupChinaAdminDivision;
exports.lookupChinaBankByBin = lookupChinaBankByBin;
exports.parseUnifiedSocialCreditCode = parseUnifiedSocialCreditCode;
exports.sanitizeEntityForEnrichment = sanitizeEntityForEnrichment;
exports.createDeterministicDerivationProvider = createDeterministicDerivationProvider;
exports.createSemanticCorrelationProvider = createSemanticCorrelationProvider;
exports.createLocalEntityEnrichmentProvider = createLocalEntityEnrichmentProvider;
exports.extractVerbatimWave0Facts = extractVerbatimWave0Facts;
exports.buildEnrichmentRequests = buildEnrichmentRequests;
exports.buildLandmarkAddressEnrichmentRequests = buildLandmarkAddressEnrichmentRequests;
const fastPath_1 = require("../fastPath");
const profileVault_1 = require("../profileVault");
const slicer_1 = require("../slicer");
const PII_IN_QUERY_RE = /(1[3-9]\d{9}|\d{15,18}[xX]?|[^\s@]+@[^\s@]+\.[^\s@]+)/;
/**
 * GB/T 2260 省级行政区划 2 位前缀码表（0 依赖、纯离线，适用于 Web / Mobile / 小程序 / Node）。
 */
const CN_PROVINCE_MAP = {
    '11': '北京市',
    '12': '天津市',
    '13': '河北省',
    '14': '山西省',
    '15': '内蒙古自治区',
    '21': '辽宁省',
    '22': '吉林省',
    '23': '黑龙江省',
    '31': '上海市',
    '32': '江苏省',
    '33': '浙江省',
    '34': '安徽省',
    '35': '福建省',
    '36': '江西省',
    '37': '山东省',
    '41': '河南省',
    '42': '湖北省',
    '43': '湖南省',
    '44': '广东省',
    '45': '广西壮族自治区',
    '46': '海南省',
    '50': '重庆市',
    '51': '四川省',
    '52': '贵州省',
    '53': '云南省',
    '54': '西藏自治区',
    '61': '陕西省',
    '62': '甘肃省',
    '63': '青海省',
    '64': '宁夏回族自治区',
    '65': '新疆维吾尔自治区',
    '71': '台湾省',
    '81': '香港特别行政区',
    '82': '澳门特别行政区',
};
/**
 * GB/T 2260 重点城市 4 位前缀码表（用于身份证前 6 位与统一社会信用代码第 3-8 位精准解析至省市）。
 */
const CN_CITY_PREFIX_MAP = {
    '1301': '河北省石家庄市',
    '1401': '山西省太原市',
    '1501': '内蒙古自治区呼和浩特市',
    '2101': '辽宁省沈阳市',
    '2102': '辽宁省大连市',
    '2201': '吉林省长春市',
    '2301': '黑龙江省哈尔滨市',
    '3201': '江苏省南京市',
    '3202': '江苏省无锡市',
    '3205': '江苏省苏州市',
    '3301': '浙江省杭州市',
    '3302': '浙江省宁波市',
    '3303': '浙江省温州市',
    '3401': '安徽省合肥市',
    '3501': '福建省福州市',
    '3502': '福建省厦门市',
    '3509': '福建省宁德市',
    '3601': '江西省南昌市',
    '3701': '山东省济南市',
    '3702': '山东省青岛市',
    '4101': '河南省郑州市',
    '4201': '湖北省武汉市',
    '4301': '湖南省长沙市',
    '4401': '广东省广州市',
    '4403': '广东省深圳市',
    '4404': '广东省珠海市',
    '4406': '广东省佛山市',
    '4419': '广东省东莞市',
    '4501': '广西壮族自治区南宁市',
    '4601': '海南省海口市',
    '5101': '四川省成都市',
    '5201': '贵州省贵阳市',
    '5301': '云南省昆明市',
    '6101': '陕西省西安市',
    '6201': '甘肃省兰州市',
    '6501': '新疆维吾尔自治区乌鲁木齐市',
};
/**
 * 常见中国银联卡 6 位 BIN 前缀 -> 发卡行名称（公开标准 BIN，0 密钥离线推导）。
 */
const CN_BANK_BIN_TABLE = [
    { prefixes: ['622202', '622208', '621226', '621721', '622200', '622203', '955880'], bankName: '中国工商银行' },
    { prefixes: ['622848', '622845', '622846', '622849', '621336', '622821'], bankName: '中国农业银行' },
    { prefixes: ['621661', '621660', '621785', '621786', '622752', '622760'], bankName: '中国银行' },
    { prefixes: ['621700', '622700', '622280', '621081', '621284', '436742'], bankName: '中国建设银行' },
    { prefixes: ['621483', '621485', '622588', '622580', '622575', '622576'], bankName: '招商银行' },
    { prefixes: ['622260', '622262', '621335', '622258', '622259'], bankName: '交通银行' },
    { prefixes: ['621799', '621798', '622188', '622150', '622151'], bankName: '中国邮政储蓄银行' },
    { prefixes: ['621771', '622690', '622691', '622696', '622698'], bankName: '中信银行' },
    { prefixes: ['621792', '622516', '622518', '622521', '622522'], bankName: '浦发银行' },
    { prefixes: ['621626', '622155', '622156', '622538', '622986'], bankName: '平安银行' },
    { prefixes: ['622908', '622909', '622901', '622902'], bankName: '兴业银行' },
    { prefixes: ['622622', '622615', '622617', '622620', '621691'], bankName: '中国民生银行' },
    { prefixes: ['622660', '622662', '622663', '622666', '622668'], bankName: '中国光大银行' },
    { prefixes: ['623633'], bankName: '微众银行' },
];
const CN_IDCARD_18_RE = /^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/;
const USCC_EXACT_RE = /^[159Y][1239]\d{6}[0-9A-HJ-NPQRTUWXY]{10}$/;
const USCC_INLINE_RE = /(?:^|[^0-9A-Za-z])([159Y][1239]\d{6}[0-9A-HJ-NPQRTUWXY]{10})(?:$|[^0-9A-Za-z])/i;
/**
 * 常用中国直辖市与地级市 -> 所属省份映射表（0 依赖纯离线，用于 0ms 地址省市反解析）。
 */
const CN_MUNICIPALITIES = new Set(['北京', '上海', '天津', '重庆']);
const CN_CITY_TO_PROVINCE = {
    广州: '广东省',
    深圳: '广东省',
    珠海: '广东省',
    佛山: '广东省',
    东莞: '广东省',
    中山: '广东省',
    惠州: '广东省',
    江门: '广东省',
    汕头: '广东省',
    湛江: '广东省',
    肇庆: '广东省',
    茂名: '广东省',
    杭州: '浙江省',
    宁波: '浙江省',
    温州: '浙江省',
    嘉兴: '浙江省',
    湖州: '浙江省',
    绍兴: '浙江省',
    金华: '浙江省',
    台州: '浙江省',
    南京: '江苏省',
    苏州: '江苏省',
    无锡: '江苏省',
    常州: '江苏省',
    南通: '江苏省',
    徐州: '江苏省',
    扬州: '江苏省',
    镇江: '江苏省',
    成都: '四川省',
    绵阳: '四川省',
    德阳: '四川省',
    宜宾: '四川省',
    武汉: '湖北省',
    宜昌: '湖北省',
    襄阳: '湖北省',
    长沙: '湖南省',
    株洲: '湖南省',
    湘潭: '湖南省',
    郑州: '河南省',
    洛阳: '河南省',
    西安: '陕西省',
    咸阳: '陕西省',
    济南: '山东省',
    青岛: '山东省',
    烟台: '山东省',
    潍坊: '山东省',
    威海: '山东省',
    福州: '福建省',
    厦门: '福建省',
    泉州: '福建省',
    宁德: '福建省',
    漳州: '福建省',
    合肥: '安徽省',
    芜湖: '安徽省',
    南昌: '江西省',
    赣州: '江西省',
    昆明: '云南省',
    大理: '云南省',
    贵阳: '贵州省',
    遵义: '贵州省',
    南宁: '广西壮族自治区',
    桂林: '广西壮族自治区',
    柳州: '广西壮族自治区',
    海口: '海南省',
    三亚: '海南省',
    沈阳: '辽宁省',
    大连: '辽宁省',
    长春: '吉林省',
    哈尔滨: '黑龙江省',
    石家庄: '河北省',
    唐山: '河北省',
    保定: '河北省',
    廊坊: '河北省',
    太原: '山西省',
    呼和浩特: '内蒙古自治区',
    包头: '内蒙古自治区',
    兰州: '甘肃省',
    银川: '宁夏回族自治区',
    西宁: '青海省',
    乌鲁木齐: '新疆维吾尔自治区',
    拉萨: '西藏自治区',
};
/** 高频主城区 -> 省市反查（用户只说“住在香洲区/南山区/西湖区”时也能 0ms 自动补全省市） */
const CN_DISTRICT_TO_PREFIX = {
    香洲区: { province: '广东省', city: '珠海市' },
    斗门区: { province: '广东省', city: '珠海市' },
    金湾区: { province: '广东省', city: '珠海市' },
    横琴新区: { province: '广东省', city: '珠海市' },
    南山区: { province: '广东省', city: '深圳市' },
    福田区: { province: '广东省', city: '深圳市' },
    罗湖区: { province: '广东省', city: '深圳市' },
    宝安区: { province: '广东省', city: '深圳市' },
    龙岗区: { province: '广东省', city: '深圳市' },
    龙华区: { province: '广东省', city: '深圳市' },
    天河区: { province: '广东省', city: '广州市' },
    越秀区: { province: '广东省', city: '广州市' },
    海珠区: { province: '广东省', city: '广州市' },
    番禺区: { province: '广东省', city: '广州市' },
    西湖区: { province: '浙江省', city: '杭州市' },
    余杭区: { province: '浙江省', city: '杭州市' },
    滨江区: { province: '浙江省', city: '杭州市' },
    拱墅区: { province: '浙江省', city: '杭州市' },
    上城区: { province: '浙江省', city: '杭州市' },
    朝阳区: { province: null, city: '北京市' },
    海淀区: { province: null, city: '北京市' },
    东城区: { province: null, city: '北京市' },
    西城区: { province: null, city: '北京市' },
    丰台区: { province: null, city: '北京市' },
    浦东新区: { province: null, city: '上海市' },
    徐汇区: { province: null, city: '上海市' },
    静安区: { province: null, city: '上海市' },
    黄浦区: { province: null, city: '上海市' },
    闵行区: { province: null, city: '上海市' },
    长宁区: { province: null, city: '上海市' },
};
const STREET_DETAIL_RE = /(?:路|街|大道|道|巷|弄|号|栋|幢|座|单元|室|层|楼|村|组|段|\d+号)/;
const LANDMARK_HINT_RE = /(?:小区|花园|新城|广场|大厦|中心|科技园|产业园|软件园|园区|公馆|家园|雅苑|华府|名城|新村|社区|村|大学|学院|医院|港|湾|岛|城|坊|里|苑|居)/;
/**
 * 0ms 离线中国地址省市区标准反解析与粒度判定：
 * - "珠海" -> { normalized: "广东省珠海市", granularity: "city_only", needsStreetDetail: true }
 * - "珠海香洲区" -> { normalized: "广东省珠海市香洲区", granularity: "district_only", needsStreetDetail: true }
 * - "珠海华发新城" -> { normalized: "广东省珠海市华发新城", granularity: "landmark", needsStreetDetail: false }
 * - "南山区高新南一道88号" -> { normalized: "广东省深圳市南山区高新南一道88号", granularity: "street_detail", needsStreetDetail: false }
 */
function normalizeChinaAddress(rawInput) {
    const raw = String(rawInput || '').trim().replace(/^[，,。\s]+|[，,。\s]+$/g, '');
    if (!raw) {
        return {
            raw: '',
            normalized: '',
            province: null,
            city: null,
            district: null,
            detail: '',
            granularity: 'unknown',
            needsStreetDetail: false,
            changed: false,
        };
    }
    let rest = raw;
    let province = null;
    let city = null;
    let district = null;
    // 1) 剥离已存在的省级前缀
    const provMatch = rest.match(/^(北京市?|天津市?|上海市?|重庆市?|[\u4e00-\u9fa5]{2,4}省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/);
    if (provMatch) {
        const p = provMatch[1];
        if (CN_MUNICIPALITIES.has(p.replace(/市$/, ''))) {
            city = p.endsWith('市') ? p : `${p}市`;
        }
        else {
            province = p;
        }
        rest = rest.slice(p.length).trim();
    }
    // 2) 匹配地级市（含省去“市”字的简称如“珠海”“深圳”）
    if (!city) {
        const cityKeys = Object.keys(CN_CITY_TO_PROVINCE).sort((a, b) => b.length - a.length);
        for (const ck of cityKeys) {
            if (rest.startsWith(`${ck}市`)) {
                city = `${ck}市`;
                if (!province)
                    province = CN_CITY_TO_PROVINCE[ck];
                rest = rest.slice(ck.length + 1).trim();
                break;
            }
            if (rest.startsWith(ck)) {
                city = `${ck}市`;
                if (!province)
                    province = CN_CITY_TO_PROVINCE[ck];
                rest = rest.slice(ck.length).trim();
                break;
            }
        }
    }
    // 3) 匹配直辖市简称（当未走第 1 步时）
    if (!city) {
        for (const m of CN_MUNICIPALITIES) {
            if (rest.startsWith(`${m}市`) || rest.startsWith(m)) {
                city = `${m}市`;
                rest = rest.slice(rest.startsWith(`${m}市`) ? m.length + 1 : m.length).trim();
                break;
            }
        }
    }
    // 4) 匹配区/县/新区（支持用户只说“香洲区/南山区/西湖区”反查省市）
    const distMatch = rest.match(/^([\u4e00-\u9fa5]{2,5}(?:区|县|新区|镇))/);
    if (distMatch) {
        district = distMatch[1];
        rest = rest.slice(district.length).trim();
        if (!city && CN_DISTRICT_TO_PREFIX[district]) {
            const hit = CN_DISTRICT_TO_PREFIX[district];
            province = province || hit.province;
            city = hit.city;
        }
    }
    else if (city === '广东省珠海市' || city === '珠海市') {
        const shortDist = rest.match(/^(香洲|斗门|金湾|横琴)/);
        if (shortDist) {
            district = shortDist[1] === '横琴' ? '横琴新区' : `${shortDist[1]}区`;
            rest = rest.slice(shortDist[1].length).trim();
        }
    }
    const detail = rest.replace(/^[的在]+/, '').trim();
    const prefix = `${province || ''}${city || ''}${district || ''}`;
    const normalized = prefix ? `${prefix}${detail}` : raw;
    let granularity = 'unknown';
    if (STREET_DETAIL_RE.test(detail) || (!prefix && STREET_DETAIL_RE.test(raw))) {
        granularity = 'street_detail';
    }
    else if (detail.length >= 2 && (LANDMARK_HINT_RE.test(detail) || prefix.length > 0)) {
        granularity = 'landmark';
    }
    else if (district) {
        granularity = 'district_only';
    }
    else if (city || province) {
        granularity = 'city_only';
    }
    return {
        raw,
        normalized,
        province,
        city,
        district,
        detail,
        granularity,
        needsStreetDetail: granularity === 'city_only' || granularity === 'district_only',
        changed: normalized !== raw,
    };
}
const DORMITORY_OR_TENURE_ONLY_RE = /(?:集体宿舍|员工宿舍|单位宿舍|公司宿舍|宿舍$)|^(?:亲戚家|父母家|自己家|家里|老家)$/;
const STREET_DETAIL_ADDRESS_RE = /(?:[\u4e00-\u9fa5]{1,8}(?:路|街|大道|大街|巷|弄|胡同|村|园区|广场|花园|小区|大厦)|\d+\s*(?:号|栋|幢|座|单元|楼|室))/;
function isDormitoryOrTenureOnlyAddress(raw) {
    const s = String(raw || '').trim();
    if (!s)
        return false;
    return DORMITORY_OR_TENURE_ONLY_RE.test(s) && !STREET_DETAIL_ADDRESS_RE.test(s);
}
const DESCRIPTIVE_OR_GENERIC_ORG_RE = /(?:个人独资|个体|合伙|自己)(?:开|办|创)的|^(?:省|市|县|当地|本地)(?:电力|水务|燃气|通信|电信|移动|联通|银行|医院|学校)(?:公司)?$|^(?:一家|某家)?(?:创业公司|外企|国企|私企|民企|个体户)$|^(?:finance|hr|human\s+resources|engineering|legal|sales|marketing|operations|ops|it|admin|accounting|procurement|财务部?|人事部?|研发部?|法务部?|行政部?|市场部?|运营部?)$/i;
function isGenericOrDescriptiveOrgName(raw) {
    const s = String(raw || '').trim();
    return Boolean(s && DESCRIPTIVE_OR_GENERIC_ORG_RE.test(s));
}
/**
 * 从自然口语中提取明确陈述的居住位置（例如“我住在珠海”“住在珠海华发新城”“目前在深圳市南山区高新南一道租房住”）。
 */
function extractSpokenAddressMention(rawText) {
    const txt = String(rawText || '').trim();
    if (!txt)
        return null;
    const m = txt.match(/(?:我?(?:目前|现在)?住在|现居(?:于)?|居住在|家住|常住(?:在|于)?|常住地址(?:是|为)?|住址(?:是|为)?)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|按揭|自有|买房|工作|上班|写代码|手机|电话|邮箱|附近住|住)|[，,。\s、；;]|$)/) ||
        txt.match(/(?:我?目前在|我现在在)([\u4e00-\u9fa5A-Za-z0-9\-－]{2,36}?)(?=(?:租房|租住|合租|整租|买房|住))/);
    const cand = m?.[1]?.trim() || '';
    if (cand.length < 2)
        return null;
    if (/^(?:家里|公司|单位|学校|宿舍|本地|外地|这里|那边|外面)$/.test(cand))
        return null;
    if (isDormitoryOrTenureOnlyAddress(cand))
        return null;
    return cand;
}
/**
 * 按 GB/T 2260 标准解析 6 位行政区划码为省/直辖市或省市名称（0ms 离线）。
 */
function lookupChinaAdminDivision(code6) {
    const clean = String(code6 || '').trim();
    if (!/^\d{6}$/.test(clean))
        return null;
    const p4 = clean.slice(0, 4);
    if (CN_CITY_PREFIX_MAP[p4])
        return CN_CITY_PREFIX_MAP[p4];
    const p2 = clean.slice(0, 2);
    return CN_PROVINCE_MAP[p2] || null;
}
/**
 * 按公开银联 6 位 BIN 前缀离线识别银行卡发卡行（不向外部发送卡号，零隐私外泄）。
 */
function lookupChinaBankByBin(cardNumber) {
    const digits = String(cardNumber || '').replace(/[\s-]+/g, '');
    if (!/^\d{16,19}$/.test(digits))
        return null;
    const bin6 = digits.slice(0, 6);
    for (const row of CN_BANK_BIN_TABLE) {
        if (row.prefixes.includes(bin6))
            return row.bankName;
    }
    return null;
}
/**
 * 按 GB 32100-2015 标准解析 18 位统一社会信用代码：
 * - 第 1-2 位：登记管理部门与机构类别（11 机关 / 12 事业单位 / 91 企业 / 92 个体工商户 / 51-53 社会组织）
 * - 第 3-8 位：登记管理机关行政区划码（GB/T 2260）
 */
function parseUnifiedSocialCreditCode(raw) {
    const code = String(raw || '').trim().toUpperCase();
    if (!USCC_EXACT_RE.test(code))
        return null;
    if (CN_IDCARD_18_RE.test(code))
        return null;
    const prefix2 = code.slice(0, 2);
    const regionCode = code.slice(2, 8);
    const region = lookupChinaAdminDivision(regionCode);
    if (!region)
        return null;
    if (prefix2 === '11') {
        return {
            code,
            regionCode,
            region,
            entityCategory: '机关',
            deterministicOrgType: true,
            orgTypeKeywords: ['机关/事业单位', '国家机关', '机关', '事业单位'],
        };
    }
    if (prefix2 === '12') {
        return {
            code,
            regionCode,
            region,
            entityCategory: '事业单位',
            deterministicOrgType: true,
            orgTypeKeywords: ['机关/事业单位', '事业单位'],
        };
    }
    if (prefix2 === '91') {
        return {
            code,
            regionCode,
            region,
            entityCategory: '企业',
            deterministicOrgType: false,
            orgTypeKeywords: ['民营/私营企业', '企业'],
        };
    }
    if (prefix2 === '92') {
        return {
            code,
            regionCode,
            region,
            entityCategory: '个体工商户',
            deterministicOrgType: true,
            orgTypeKeywords: ['自由职业/个体', '个体工商户', '个体'],
        };
    }
    if (prefix2 === '51' || prefix2 === '52' || prefix2 === '53') {
        return {
            code,
            regionCode,
            region,
            entityCategory: '社会组织',
            deterministicOrgType: true,
            orgTypeKeywords: ['社会组织', '机关/事业单位', '其他'],
        };
    }
    return {
        code,
        regionCode,
        region,
        entityCategory: '其他机构',
        deterministicOrgType: false,
        orgTypeKeywords: ['其他'],
    };
}
/**
 * PII Stripper（个人敏感信息脱敏闸门）：
 * 物理阻止手机号、身份证号、银行卡号或邮箱混入对外实体查询请求。
 */
function sanitizeEntityForEnrichment(raw) {
    const clean = String(raw || '').trim();
    if (clean.length < 2 || clean.length > 60)
        return null;
    if (PII_IN_QUERY_RE.test(clean))
        return null;
    return clean;
}
function normalizeMatch(s) {
    return String(s || '')
        .trim()
        .toLowerCase()
        .replace(/[\s（）()·/_\-—，,。]/g, '');
}
function matchOptionCode(item, keywords, ctx) {
    const opts = (0, slicer_1.resolveSliceFieldOptions)(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
    if (!opts || opts.length === 0)
        return null;
    for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (!nkw)
            continue;
        const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
        if (exact)
            return exact;
    }
    for (const kw of keywords) {
        const nkw = normalizeMatch(kw);
        if (nkw.length < 2)
            continue;
        const partial = opts.find((o) => {
            const no = normalizeMatch(o.name);
            return no.includes(nkw) || nkw.includes(no);
        });
        if (partial)
            return partial;
    }
    return null;
}
function isForbiddenInContext(item, ctx) {
    return ((0, slicer_1.classifyFieldPolicy)(item, new Set(), ctx.dictionaryBundle, {
        runtimeField: ctx.runtimeFields?.[item.key],
        policyResolver: ctx.policyResolver,
        schema: ctx.schema,
    }) === 'forbidden');
}
function findItemsBySlot(ctx, slot) {
    return (0, slicer_1.collectSchemaItems)(ctx.schema).filter((item) => {
        if (isForbiddenInContext(item, ctx))
            return false;
        return (0, profileVault_1.inferSemanticSlot)(item, { policyResolver: ctx.policyResolver }) === slot;
    });
}
function hasFactOrHypothesis(ctx, key) {
    return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
}
function getFactOrHypothesisValue(ctx, slot) {
    for (const item of findItemsBySlot(ctx, slot)) {
        const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
        if (claim && !(0, slicer_1.isEmptyFieldValue)(claim.value)) {
            return { key: item.key, value: String(claim.value), display: claim.displayValue || String(claim.value) };
        }
    }
    return null;
}
/**
 * Layer 1 · 确定性规则与“材料即数据”提供者（0ms、0 密钥、纯离线）：
 * 1) 上传图片/文件证据 -> 自动绑定至匹配的 imageUpload / fileUpload 槽位（零重复上传）；
 * 2) 合法 18 位中国身份证号 -> 确定性推导出生日期（YYYY-MM-DD / YYYY-MM）、性别与 GB/T 2260 籍贯/户籍地；
 * 3) 合法银联银行卡号 -> 离线 BIN 前缀确定性推导发卡银行（不外传卡号）；
 * 4) 合法 18 位统一社会信用代码（GB 32100）-> 离线推导登记行政区划与机构性质；
 * 5) 原文逐字明确的婚姻状态兜底。
 */
function createDeterministicDerivationProvider() {
    return {
        id: 'builtin:deterministic',
        layer: 'deterministic',
        derive(ctx) {
            const proposals = [];
            const proposedKeys = new Set();
            const pushProposal = (p) => {
                if (proposedKeys.has(p.key))
                    return;
                proposedKeys.add(p.key);
                proposals.push(p);
            };
            const items = (0, slicer_1.collectSchemaItems)(ctx.schema);
            // 1) 材料即数据（Artifact = Data）：图片/文件证据自动满足匹配的上传控件
            const latest = ctx.latestEvidence;
            if (latest && (latest.kind === 'image' || latest.kind === 'file') && latest.attachmentRef?.uri) {
                const uploadItems = items.filter((i) => (i.type === 'imageUpload' || i.type === 'fileUpload') && !ctx.facts.has(i.key));
                if (uploadItems.length > 0) {
                    const target = uploadItems[0];
                    pushProposal({
                        key: target.key,
                        value: [
                            {
                                name: latest.attachmentRef.fileName || latest.summary || 'uploaded-artifact',
                                url: latest.attachmentRef.uri,
                                mimeType: latest.attachmentRef.mimeType,
                            },
                        ],
                        tier: 'VERIFIED_FACT',
                        derivationKind: 'deterministic_rule',
                        sourceEvidenceIds: [latest.evidenceId],
                        sourceSummary: latest.summary || '上传材料',
                        reason: `材料即数据：已直接复用刚投递的「${latest.summary}」`,
                        confidenceBand: 'high',
                    });
                }
            }
            // 2) 合法 18 位身份证号 -> 确定性推导出生年月 / 性别 / GB/T 2260 籍贯户籍地
            for (const item of items) {
                const claim = ctx.facts.get(item.key);
                if (!claim)
                    continue;
                const str = String(claim.value || '').trim();
                if (!/^[1-9]\d{5}(19|20)\d{2}(0[1-9]|1[0-2])(0[1-9]|[12]\d|3[01])\d{3}[\dXx]$/.test(str))
                    continue;
                const yyyy = str.slice(6, 10);
                const mm = str.slice(10, 12);
                const dd = str.slice(12, 14);
                const genderBit = Number(str[16]) % 2 === 1 ? '男' : '女';
                const adminRegion = lookupChinaAdminDivision(str.slice(0, 6));
                for (const target of items) {
                    if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                        continue;
                    if (isForbiddenInContext(target, ctx))
                        continue;
                    const combined = `${target.key} ${target.label || ''}`;
                    if (/(birth|dob|出生日期|出生年月|生日)/i.test(combined) && !/(place|地)/i.test(combined)) {
                        const isMonthOnly = /month|年月/i.test(combined) || target.props?.mode === 'month';
                        pushProposal({
                            key: target.key,
                            value: isMonthOnly ? `${yyyy}-${mm}` : `${yyyy}-${mm}-${dd}`,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'deterministic_rule',
                            derivedFromKeys: [item.key],
                            sourceEvidenceIds: claim.sourceEvidenceIds,
                            sourceSummary: '证件号确定性推导',
                            reason: '由 18 位身份证号确定性计算出生日期',
                            confidenceBand: 'high',
                        });
                    }
                    else if (/(gender|sex|性别)/i.test(combined)) {
                        const opt = matchOptionCode(target, [genderBit, genderBit === '男' ? 'male' : 'female'], ctx);
                        pushProposal({
                            key: target.key,
                            value: opt ? opt.code : genderBit,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'deterministic_rule',
                            derivedFromKeys: [item.key],
                            sourceEvidenceIds: claim.sourceEvidenceIds,
                            sourceSummary: '证件号确定性推导',
                            reason: '由 18 位身份证号校验位确定性识别性别',
                            confidenceBand: 'high',
                        });
                    }
                    else if (adminRegion &&
                        /(hometown|native_?place|domicile|household_?reg|birth_?place|id_?region|户籍|籍贯|出生地)/i.test(combined)) {
                        const opt = matchOptionCode(target, [adminRegion, adminRegion.slice(0, 2)], ctx);
                        pushProposal({
                            key: target.key,
                            value: opt ? opt.code : adminRegion,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'deterministic_rule',
                            derivedFromKeys: [item.key],
                            sourceEvidenceIds: claim.sourceEvidenceIds,
                            sourceSummary: '证件号确定性推导',
                            reason: `由身份证前 6 位行政区划码（GB/T 2260）确定性识别：${adminRegion}`,
                            confidenceBand: 'high',
                        });
                    }
                }
            }
            // 3) 银行卡号 BIN 前缀 -> 离线确定性识别发卡银行（零联网、卡号不出本地；若原话已提供具体支行/分行名则礼让完整专名，绝不截断锁死）
            const rawTxtForBin = String(ctx.rawText || '').trim();
            const hasExplicitBranchInText = /(?:支行|分行|营业部)/.test(rawTxtForBin);
            for (const item of items) {
                const claim = ctx.facts.get(item.key);
                if (!claim)
                    continue;
                const isCardField = item.type === 'bankCard' || /(bank_?card|card_?no|debit_?card|银行卡|储蓄卡|借记卡)/i.test(`${item.key} ${item.label || ''}`);
                if (!isCardField)
                    continue;
                const bankName = lookupChinaBankByBin(String(claim.value || ''));
                if (!bankName)
                    continue;
                for (const target of items) {
                    if (target.key === item.key || hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                        continue;
                    if (isForbiddenInContext(target, ctx))
                        continue;
                    const combined = `${target.key} ${target.label || ''}`;
                    if (/(bank_?name|issuing_?bank|open_?bank|deposit_?bank|card_?bank|开户行|发卡行|所属银行|开户银行)/i.test(combined)) {
                        const opt = matchOptionCode(target, [bankName, bankName.replace(/^中国/, '')], ctx);
                        if (!opt && hasExplicitBranchInText) {
                            const shortBank = bankName.replace(/^中国/, '');
                            const escFull = bankName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            const escShort = shortBank.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
                            const branchMatch = rawTxtForBin.match(new RegExp(`((?:${escFull}|${escShort})[\\u4e00-\\u9fa5A-Za-z0-9]{1,18}(?:支行|分行|营业部))`));
                            if (branchMatch?.[1]) {
                                pushProposal({
                                    key: target.key,
                                    value: branchMatch[1],
                                    tier: 'VERIFIED_FACT',
                                    derivationKind: 'direct_input',
                                    derivedFromKeys: [item.key],
                                    sourceEvidenceIds: claim.sourceEvidenceIds,
                                    sourceSummary: '原话完整开户支行',
                                    reason: `原话明确提及完整开户支行「${branchMatch[1]}」（与银联 BIN 一致）`,
                                    confidenceBand: 'high',
                                });
                            }
                            else {
                                // 原话含支行/分行名但用了简称（如“农行”“工行”），不以总行简称提前锁死 VERIFIED_FACT，降级为假设让模型/人工补全支行
                                pushProposal({
                                    key: target.key,
                                    value: bankName,
                                    tier: 'DERIVED_HYPOTHESIS',
                                    derivationKind: 'deterministic_rule',
                                    derivedFromKeys: [item.key],
                                    sourceEvidenceIds: claim.sourceEvidenceIds,
                                    sourceSummary: '银联 BIN 离线识别',
                                    reason: `由银行卡 BIN 识别总行为「${bankName}」，原话含具体支行请确认完整支行名`,
                                    confidenceBand: 'medium',
                                });
                            }
                            continue;
                        }
                        pushProposal({
                            key: target.key,
                            value: opt ? opt.code : bankName,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'deterministic_rule',
                            derivedFromKeys: [item.key],
                            sourceEvidenceIds: claim.sourceEvidenceIds,
                            sourceSummary: '银联 BIN 离线识别',
                            reason: `由银行卡前 6 位 BIN 前缀离线确定性识别发卡行：${bankName}`,
                            confidenceBand: 'high',
                        });
                    }
                }
            }
            // 4) 18 位统一社会信用代码（GB 32100）-> 离线推导注册行政区划与机构类别
            const rawTxt = String(ctx.rawText || '').trim();
            let usccParsed = null;
            let usccSourceKey;
            let usccEvidenceIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
            for (const item of items) {
                if (item.type === 'idcard' || item.type === 'bankCard')
                    continue;
                const claim = ctx.facts.get(item.key);
                if (!claim)
                    continue;
                const parsed = parseUnifiedSocialCreditCode(String(claim.value || ''));
                if (parsed) {
                    usccParsed = parsed;
                    usccSourceKey = item.key;
                    usccEvidenceIds = claim.sourceEvidenceIds;
                    break;
                }
            }
            if (!usccParsed && rawTxt) {
                const inlineUscc = rawTxt.match(USCC_INLINE_RE);
                if (inlineUscc) {
                    usccParsed = parseUnifiedSocialCreditCode(inlineUscc[1]);
                }
            }
            if (usccParsed) {
                if (usccParsed.region) {
                    // 优先匹配显式注册地/登记地字段（确定性 VERIFIED_FACT）
                    let hitExplicitReg = false;
                    for (const target of items) {
                        if (hasFactOrHypothesis(ctx, target.key) || proposedKeys.has(target.key))
                            continue;
                        if ((0, slicer_1.classifyFieldPolicy)(target) === 'forbidden')
                            continue;
                        const combined = `${target.key} ${target.label || ''}`;
                        if (/(reg_?region|reg_?city|registered_?area|registered_?addr|注册地|登记地|注册城市)/i.test(combined)) {
                            const opt = matchOptionCode(target, [usccParsed.region, usccParsed.region.slice(0, 2)], ctx);
                            pushProposal({
                                key: target.key,
                                value: opt ? opt.code : usccParsed.region,
                                tier: 'VERIFIED_FACT',
                                derivationKind: 'deterministic_rule',
                                derivedFromKeys: usccSourceKey ? [usccSourceKey] : undefined,
                                sourceEvidenceIds: usccEvidenceIds,
                                sourceSummary: '统一社会信用代码解析',
                                reason: `由统一社会信用代码（GB 32100）第 3-8 位行政区划码确定性识别注册地：${usccParsed.region}`,
                                confidenceBand: 'high',
                            });
                            hitExplicitReg = true;
                        }
                    }
                    // 若无独立注册地字段且单位地址仍为空，提供 medium 置信度假设（注册地不等同于精确街道办公地址）
                    if (!hitExplicitReg) {
                        for (const addrItem of findItemsBySlot(ctx, 'org.address')) {
                            if (hasFactOrHypothesis(ctx, addrItem.key) || proposedKeys.has(addrItem.key))
                                continue;
                            pushProposal({
                                key: addrItem.key,
                                value: usccParsed.region,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'deterministic_rule',
                                derivedFromKeys: usccSourceKey ? [usccSourceKey] : undefined,
                                sourceEvidenceIds: usccEvidenceIds,
                                sourceSummary: '统一社会信用代码解析',
                                reason: `由统一社会信用代码登记机关区划码（${usccParsed.regionCode}）推导注册地，若实际办公地不同可修改`,
                                confidenceBand: 'medium',
                            });
                        }
                    }
                }
                for (const typeItem of findItemsBySlot(ctx, 'org.type')) {
                    if (hasFactOrHypothesis(ctx, typeItem.key) || proposedKeys.has(typeItem.key))
                        continue;
                    const opt = matchOptionCode(typeItem, usccParsed.orgTypeKeywords);
                    if (opt) {
                        pushProposal({
                            key: typeItem.key,
                            value: opt.code,
                            tier: usccParsed.deterministicOrgType ? 'VERIFIED_FACT' : 'DERIVED_HYPOTHESIS',
                            derivationKind: 'deterministic_rule',
                            derivedFromKeys: usccSourceKey ? [usccSourceKey] : undefined,
                            sourceEvidenceIds: usccEvidenceIds,
                            sourceSummary: '统一社会信用代码解析',
                            reason: usccParsed.deterministicOrgType
                                ? `由统一社会信用代码前缀确定性识别机构类别：${usccParsed.entityCategory}`
                                : `由统一社会信用代码前缀（91 企业）初步归类，若属国企/外企可切换`,
                            confidenceBand: usccParsed.deterministicOrgType ? 'high' : 'medium',
                        });
                    }
                }
            }
            // 5) 原文逐字明确的婚姻状态与在职单位兜底（防止端侧 4B 小模型漏抽字面直说项；仅在尚未被抽取时补位，绝不覆盖已有事实）
            const DET_SELF_CORRECTION_RE = /(?:不对|写错了|搞错了|看错了|念错了|换(?:成|我|回)?|改(?:成|为|回)|算了|不是|等等|一开始[\s\S]{0,20}现在|actually|wait\s+no|pushed\s+back|make\s+that|instead)/i;
            const detHasSelfCorrection = DET_SELF_CORRECTION_RE.test(rawTxt);
            if (rawTxt && !detHasSelfCorrection) {
                const explicitMarriage = rawTxt.match(/(?:^|[，,。\s、；;])(未婚|已婚|离异|丧偶)(?:$|[，,。\s、；;])/);
                if (explicitMarriage) {
                    const word = explicitMarriage[1];
                    for (const mItem of findItemsBySlot(ctx, 'person.marriage')) {
                        if (hasFactOrHypothesis(ctx, mItem.key) || proposedKeys.has(mItem.key))
                            continue;
                        const opt = matchOptionCode(mItem, [word]);
                        if (opt) {
                            pushProposal({
                                key: mItem.key,
                                value: opt.code,
                                tier: 'VERIFIED_FACT',
                                derivationKind: 'direct_input',
                                sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
                                sourceSummary: ctx.latestEvidence?.summary || '口述/文本',
                                reason: `原文明确提及「${word}」`,
                                confidenceBand: 'high',
                            });
                        }
                    }
                }
                // 通用中文在职单位原话抽取兜底（ES2015 兼容无后行断言；全局扫描、按分句隔离第三方主语，拦截发证/登记单位、纯行政区与泛称描述）
                const ISSUING_PREFIX_RE = /(?:发证|签发|办证|受理|主管|审批|监管|登记|核发)$/;
                const THIRD_PARTY_SUBJECT_RE = /(?:爱人|配偶|老婆|媳妇|老公|妻子|丈夫|爸爸|妈妈|父亲|母亲|我爸|我妈|儿子|女儿|朋友|同事|联系人|(?:^|[^其])他|她)/;
                const BAD_ORG_FRAGMENT_RE = /(?:就是|我俩|几个|自己|我们|他们|一家|平时|目前|现在|这边|那里|开的)|^(?:银行|公司|单位)?[\u4e00-\u9fa5]{1,3}部$/;
                const NON_ORG_PLACE_RE = /^(?:北京市?|上海市?|深圳市?|广州市?|杭州市?|成都市?|南京市?|武汉市?|苏州市?|西安市?|重庆市?|天津市?|国内|国外|海外|本地|外地|家里|公司|单位|企业|工厂|老家|线上|远程|外包)$/;
                const ADMIN_REGION_ONLY_RE = /[省市区县镇乡]$/;
                const EXPLICIT_ORG_KEYWORD_RE = /(?:公司|集团|银行|分行|支行|医院|学校|学院|大学|中学|小学|政府|局|委|厅|院|所|厂|店|行|社|中心|事务所|科技|网络|电子|软件|传媒|实业|工程|投资|控股|地产|能源|汽车|航空|铁路|邮政|电信|移动|联通|基地|园区|大厦)/;
                const isPureAdminRegion = (cand) => ADMIN_REGION_ONLY_RE.test(cand) && !EXPLICIT_ORG_KEYWORD_RE.test(cand);
                const getClauseBefore = (idx) => {
                    const rawBefore = rawTxt.slice(Math.max(0, idx - 18), idx);
                    const lastSep = Math.max(rawBefore.lastIndexOf('，'), rawBefore.lastIndexOf(','), rawBefore.lastIndexOf('。'), rawBefore.lastIndexOf('；'), rawBefore.lastIndexOf(';'), rawBefore.lastIndexOf('、'), rawBefore.lastIndexOf('\n'));
                    return lastSep >= 0 ? rawBefore.slice(lastSep + 1) : rawBefore;
                };
                let orgCandidate = '';
                const namedOrgMatches = [
                    ...rawTxt.matchAll(/(?:单位|公司)(?:全称|名称)?(?:是|为|叫)\s*([\u4e00-\u9fa5A-Za-z0-9（）()·]{2,30}?)(?=[，,。\s、；;]|$)/g),
                ];
                for (const m of namedOrgMatches) {
                    const cand = (m[1] || '').trim();
                    const namedIdx = m.index ?? 0;
                    const immediatePrefix = rawTxt.slice(Math.max(0, namedIdx - 4), namedIdx);
                    if (ISSUING_PREFIX_RE.test(immediatePrefix))
                        continue;
                    const clauseBefore = getClauseBefore(namedIdx);
                    if (cand.length >= 2 &&
                        !THIRD_PARTY_SUBJECT_RE.test(clauseBefore) &&
                        !BAD_ORG_FRAGMENT_RE.test(cand) &&
                        !isGenericOrDescriptiveOrgName(cand) &&
                        !NON_ORG_PLACE_RE.test(cand) &&
                        !isPureAdminRegion(cand)) {
                        orgCandidate = cand;
                        break;
                    }
                }
                if (!orgCandidate) {
                    const explicitOrgMatches = [
                        ...rawTxt.matchAll(/(?:在|就职于|任职于|供职于)([\u4e00-\u9fa5A-Za-z0-9（）()·]{2,24}?)(?:写代码|上班|工作|任职|就职|干活|实习|打工|做(?:研发|开发|设计|产品|运营|测试|市场|销售|财务|法务|人力|技术|工程|算法|管理|咨询)|当(?:工程师|程序员|设计师|老师|医生|顾问))/g),
                    ];
                    for (const m of explicitOrgMatches) {
                        const cand = (m[1] || '').trim();
                        const matchIdx = m.index ?? 0;
                        const clauseBefore = getClauseBefore(matchIdx);
                        if (cand.length >= 2 &&
                            !THIRD_PARTY_SUBJECT_RE.test(clauseBefore) &&
                            !BAD_ORG_FRAGMENT_RE.test(cand) &&
                            !isGenericOrDescriptiveOrgName(cand) &&
                            !NON_ORG_PLACE_RE.test(cand) &&
                            !isPureAdminRegion(cand)) {
                            orgCandidate = cand;
                            break;
                        }
                    }
                }
                if (orgCandidate.length >= 2 && sanitizeEntityForEnrichment(orgCandidate)) {
                    for (const orgItem of findItemsBySlot(ctx, 'org.name')) {
                        if (hasFactOrHypothesis(ctx, orgItem.key) || proposedKeys.has(orgItem.key))
                            continue;
                        pushProposal({
                            key: orgItem.key,
                            value: orgCandidate,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'direct_input',
                            sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
                            sourceSummary: ctx.latestEvidence?.summary || '口述/文本',
                            reason: `原话明确提及就职单位「${orgCandidate}」`,
                            confidenceBand: 'high',
                        });
                    }
                }
                // 通用中文入职年份原话抽取兜底（0ms，避免本地小模型为单一年份字段触发 Pass-2 二次推理）
                const workYearMatch = rawTxt.match(/((?:19|20)\d{2})\s*年\s*(?:入职|开始工作|加入|参加工作|工作)/) ||
                    rawTxt.match(/(?:入职|开始工作)(?:于|年份[是为]?)\s*((?:19|20)\d{2})/);
                if (workYearMatch) {
                    const yr = workYearMatch[1];
                    for (const yItem of findItemsBySlot(ctx, 'person.workStartYear')) {
                        if (hasFactOrHypothesis(ctx, yItem.key) || proposedKeys.has(yItem.key))
                            continue;
                        pushProposal({
                            key: yItem.key,
                            value: yr,
                            tier: 'VERIFIED_FACT',
                            derivationKind: 'direct_input',
                            sourceEvidenceIds: ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [],
                            sourceSummary: ctx.latestEvidence?.summary || '口述/文本',
                            reason: `原话明确提及 ${yr} 年入职`,
                            confidenceBand: 'high',
                        });
                    }
                }
            }
            return proposals;
        },
    };
}
/**
 * Layer 2 · 跨行业通用常识与语义强关联推演（产出 DERIVED_HYPOTHESIS）：
 * 全部按语义槽与动态枚举选项对齐，严禁写死任何垂类字段名。
 */
function createSemanticCorrelationProvider() {
    return {
        id: 'builtin:semantic_correlation',
        layer: 'semantic_correlation',
        derive(ctx) {
            const proposals = [];
            const text = String(ctx.rawText || '').trim();
            const allItems = (0, slicer_1.collectSchemaItems)(ctx.schema);
            const latestEvIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
            // A) 学历 <-> 学位强关联（口语“大学毕业”-> 本科 + 学士；已知本科 -> 学士；硕士 -> 硕士学位）
            const eduFact = getFactOrHypothesisValue(ctx, 'person.education');
            if (!eduFact && /(大学毕业|全日制本科|本科毕业|念完大学)/.test(text)) {
                for (const item of findItemsBySlot(ctx, 'person.education')) {
                    if (hasFactOrHypothesis(ctx, item.key))
                        continue;
                    const opt = matchOptionCode(item, ['大学本科', '本科', 'bachelor']);
                    if (opt) {
                        proposals.push({
                            key: item.key,
                            value: opt.code,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            sourceEvidenceIds: latestEvIds,
                            sourceSummary: '常识关联推演',
                            reason: '由「大学毕业」推测通常为大学本科学历',
                            confidenceBand: 'high',
                        });
                    }
                }
            }
            const eduSignal = eduFact?.display ||
                (proposals.find((p) => (0, profileVault_1.inferSemanticSlot)(allItems.find((i) => i.key === p.key), { policyResolver: ctx.policyResolver }) ===
                    'person.education')
                    ? '大学本科'
                    : '') ||
                text;
            for (const degItem of findItemsBySlot(ctx, 'person.degree')) {
                if (hasFactOrHypothesis(ctx, degItem.key))
                    continue;
                let targetDeg = null;
                let reason = '';
                if (/(博士)/.test(eduSignal)) {
                    targetDeg = ['博士', 'doctor', 'phd'];
                    reason = '由「博士」学历推测最高学位为博士';
                }
                else if (/(硕士|研究生)/.test(eduSignal)) {
                    targetDeg = ['硕士', 'master'];
                    reason = '由「研究生/硕士」推测最高学位为硕士';
                }
                else if (/(本科|大学毕业)/.test(eduSignal)) {
                    targetDeg = ['学士', 'bachelor'];
                    reason = '由「大学本科」推测通常对应学士学位';
                }
                else if (/(大专|专科|高中|中专|初中)/.test(eduSignal)) {
                    targetDeg = ['无学位', '无', 'none'];
                    reason = '由学历层次推测无学位';
                }
                if (targetDeg) {
                    const opt = matchOptionCode(degItem, targetDeg);
                    if (opt) {
                        proposals.push({
                            key: degItem.key,
                            value: opt.code,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            derivedFromKeys: eduFact ? [eduFact.key] : undefined,
                            sourceEvidenceIds: latestEvIds,
                            sourceSummary: '常识关联推演',
                            reason,
                            confidenceBand: 'medium',
                        });
                    }
                }
            }
            // B) 亲属口语 -> 婚姻状况 & 紧急联系人关系强关联
            const hasSpouseMention = /(我老婆|我媳妇|我老公|我爱人|我配偶|刚结婚|登记结婚|领证)/.test(text);
            const hasParentMention = /(我爸|我妈|我父亲|我母亲|老爸|老妈)/.test(text);
            if (hasSpouseMention) {
                for (const mItem of findItemsBySlot(ctx, 'person.marriage')) {
                    if (hasFactOrHypothesis(ctx, mItem.key))
                        continue;
                    const opt = matchOptionCode(mItem, ['已婚', 'married']);
                    if (opt) {
                        proposals.push({
                            key: mItem.key,
                            value: opt.code,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            sourceEvidenceIds: latestEvIds,
                            sourceSummary: '常识关联推演',
                            reason: '由口述中提及配偶/结婚推测婚姻状况为已婚',
                            confidenceBand: 'high',
                        });
                    }
                }
                const emgRelItems = findItemsBySlot(ctx, 'emergency.relation');
                if (emgRelItems.length === 1) {
                    const rItem = emgRelItems[0];
                    if (!hasFactOrHypothesis(ctx, rItem.key)) {
                        const opt = matchOptionCode(rItem, ['夫妻', '配偶', 'spouse']);
                        if (opt) {
                            proposals.push({
                                key: rItem.key,
                                value: opt.code,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'semantic_inference',
                                sourceEvidenceIds: latestEvIds,
                                sourceSummary: '常识关联推演',
                                reason: '由提及爱人/配偶推测紧急联系人关系为夫妻',
                                confidenceBand: 'high',
                            });
                        }
                    }
                }
            }
            else if (hasParentMention) {
                const emgRelItems = findItemsBySlot(ctx, 'emergency.relation');
                if (emgRelItems.length === 1) {
                    const rItem = emgRelItems[0];
                    if (!hasFactOrHypothesis(ctx, rItem.key)) {
                        const opt = matchOptionCode(rItem, ['父母', 'parent']);
                        if (opt) {
                            proposals.push({
                                key: rItem.key,
                                value: opt.code,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'semantic_inference',
                                sourceEvidenceIds: latestEvIds,
                                sourceSummary: '常识关联推演',
                                reason: '由口述「我爸/我妈」推测紧急联系人关系为父母',
                                confidenceBand: 'high',
                            });
                        }
                    }
                }
            }
            // C) 职业口语 -> 就业状况 / 角色推演（会通过影子 BFS 自动解锁单位子项！）
            if (/(写代码|程序员|开发工程师|软件工程|研发|算法|工程师|架构师|后端|前端)/.test(text)) {
                for (const wItem of findItemsBySlot(ctx, 'person.workStatus')) {
                    if (hasFactOrHypothesis(ctx, wItem.key))
                        continue;
                    const opt = matchOptionCode(wItem, ['专业技术人员', '在职员工', '企业职员']);
                    if (opt) {
                        proposals.push({
                            key: wItem.key,
                            value: opt.code,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            sourceEvidenceIds: latestEvIds,
                            sourceSummary: '常识关联推演',
                            reason: '由「写代码/研发工程师」推测就业状况为专业技术人员',
                            confidenceBand: 'medium',
                        });
                    }
                }
            }
            else if (/(自由职业|自己开店|个体户|创业单干)/.test(text)) {
                for (const wItem of findItemsBySlot(ctx, 'person.workStatus')) {
                    if (hasFactOrHypothesis(ctx, wItem.key))
                        continue;
                    const opt = matchOptionCode(wItem, ['自由职业/个体', '自由职业', '个体']);
                    if (opt) {
                        proposals.push({
                            key: wItem.key,
                            value: opt.code,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            sourceEvidenceIds: latestEvIds,
                            sourceSummary: '常识关联推演',
                            reason: '由口述推测就业状况为自由职业/个体',
                            confidenceBand: 'medium',
                        });
                    }
                }
            }
            // D) 开票意图 + 公司名（来自当前事实或本机档案）-> 推演 need_invoice + invoice_title
            const wantsInvoice = /(开票|开发票|公司报销|公司抬头)/.test(text);
            if (wantsInvoice) {
                const needInvItem = allItems.find((i) => /need_?invoice|是否.*发票/i.test(`${i.key} ${i.label || ''}`));
                if (needInvItem && !hasFactOrHypothesis(ctx, needInvItem.key)) {
                    proposals.push({
                        key: needInvItem.key,
                        value: needInvItem.type === 'switch' ? true : 'true',
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'semantic_inference',
                        sourceEvidenceIds: latestEvIds,
                        sourceSummary: '意图关联推演',
                        reason: '您提到需要开票/公司报销，已为您开启电子发票',
                        confidenceBand: 'high',
                    });
                }
                const titleItem = allItems.find((i) => /invoice_?title|发票抬头/i.test(`${i.key} ${i.label || ''}`));
                const orgName = getFactOrHypothesisValue(ctx, 'org.name')?.display ||
                    String(ctx.profileVault?.snapshot().slots['org.name']?.displayLabel || ctx.profileVault?.snapshot().slots['org.name']?.value || '');
                if (titleItem && orgName && !hasFactOrHypothesis(ctx, titleItem.key)) {
                    proposals.push({
                        key: titleItem.key,
                        value: orgName,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'semantic_inference',
                        sourceEvidenceIds: latestEvIds,
                        sourceSummary: '档案关联推演',
                        reason: `已用档案/上文中的公司名「${orgName}」预填发票抬头`,
                        confidenceBand: 'medium',
                    });
                }
            }
            // E) 单位所在地 -> 弱关联推测常住城市/地址（LOW 置信度，默认不预选，1-tap 可选建议！）
            const orgAddr = getFactOrHypothesisValue(ctx, 'org.address');
            if (orgAddr) {
                const cityMatch = orgAddr.display.match(/(北京市|上海市|深圳市|广州市|杭州市|成都市|南京市|武汉市|苏州市|西安市|重庆市|天津市|深圳|北京|上海|广州|杭州|成都|南京|武汉|苏州|西安)/);
                if (cityMatch) {
                    const cityName = cityMatch[1].endsWith('市') ? cityMatch[1] : `${cityMatch[1]}市`;
                    for (const cityItem of findItemsBySlot(ctx, 'person.city')) {
                        if (hasFactOrHypothesis(ctx, cityItem.key))
                            continue;
                        proposals.push({
                            key: cityItem.key,
                            value: cityName,
                            tier: 'DERIVED_HYPOTHESIS',
                            derivationKind: 'semantic_inference',
                            derivedFromKeys: [orgAddr.key],
                            sourceSummary: '弱关联建议',
                            reason: `根据工作单位所在地（${orgAddr.display}）弱推测，跨城居住可忽略`,
                            confidenceBand: 'low',
                        });
                    }
                    // 若没有独立 city 字段，仅在单常住地址槽且原文未另述居住地时给一条 low 建议前缀（不强填！）
                    const personAddrSlots = findItemsBySlot(ctx, 'person.address');
                    const hasExplicitHomeCue = /(?:住在|租在|合租|现居|家住|居住地|居住地址)/.test(text);
                    if (findItemsBySlot(ctx, 'person.city').length === 0 && personAddrSlots.length === 1 && !hasExplicitHomeCue) {
                        for (const addrItem of personAddrSlots) {
                            if (hasFactOrHypothesis(ctx, addrItem.key))
                                continue;
                            proposals.push({
                                key: addrItem.key,
                                value: orgAddr.display,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'semantic_inference',
                                derivedFromKeys: [orgAddr.key],
                                sourceSummary: '弱关联建议',
                                reason: '由工作单位所在地推测同城居住（若住在不同区请直接手填）',
                                confidenceBand: 'low',
                            });
                        }
                    }
                }
            }
            return proposals;
        },
    };
}
const DEFAULT_ENTITY_KNOWLEDGE = [
    {
        aliases: ['腾讯', '腾讯科技', '深圳市腾讯计算机系统有限公司', 'tencent'],
        canonicalName: '深圳市腾讯计算机系统有限公司',
        address: '广东省深圳市南山区科技园',
        orgTypeKeywords: ['民营/私营企业', '私营企业', '民营'],
        sourceTag: '企业信息库检索',
    },
    {
        aliases: ['华为', '华为技术', '华为技术有限公司', 'huawei'],
        canonicalName: '华为技术有限公司',
        address: '广东省深圳市龙岗区坂田华为基地',
        orgTypeKeywords: ['民营/私营企业', '私营企业', '民营'],
        sourceTag: '企业信息库检索',
    },
    {
        aliases: ['阿里巴巴', '阿里', 'alibaba'],
        canonicalName: '阿里巴巴（中国）有限公司',
        address: '浙江省杭州市余杭区文一西路',
        orgTypeKeywords: ['民营/私营企业', '私营企业', '民营'],
        sourceTag: '企业信息库检索',
    },
    {
        aliases: ['字节跳动', '字节', 'bytedance'],
        canonicalName: '北京字节跳动科技有限公司',
        address: '北京市海淀区知春路',
        orgTypeKeywords: ['民营/私营企业', '私营企业', '民营'],
        sourceTag: '企业信息库检索',
    },
    {
        aliases: ['星河科技', '星河科技有限公司', '星河创新实验室'],
        canonicalName: '星河科技有限公司',
        address: '广东省深圳市南山区科技园南区',
        orgTypeKeywords: ['民营/私营企业', '私营企业', '民营'],
        sourceTag: '企业信息库检索',
    },
];
/**
 * Layer 3 · 可插拔离线实体知识发散提供者（示例内置 + 可注入企业私域或高德/百度/企查查 MCP 适配器）：
 * 严格经过 PII Stripper 脱敏闸门，仅用非敏感企业名发散推导单位地址与单位性质。
 */
function createLocalEntityEnrichmentProvider(entries = DEFAULT_ENTITY_KNOWLEDGE) {
    return {
        id: 'builtin:local_entity_enrichment',
        layer: 'entity_enrichment',
        timeoutMs: 3000,
        derive(ctx) {
            const proposals = [];
            const org = getFactOrHypothesisValue(ctx, 'org.name');
            if (!org)
                return proposals;
            const safeQuery = sanitizeEntityForEnrichment(org.display);
            if (!safeQuery)
                return proposals;
            const normQ = normalizeMatch(safeQuery);
            const hit = entries.find((e) => e.aliases.some((a) => {
                const na = normalizeMatch(a);
                return na === normQ || normQ.includes(na) || na.includes(normQ);
            }));
            if (!hit)
                return proposals;
            const hasExplicitOfficeLandmark = /(?:科学园|产业园|软件园|写字楼|办公|大厦|广场|大街|路\d)/.test(String(ctx.rawText || ''));
            if (!hasExplicitOfficeLandmark) {
                for (const addrItem of findItemsBySlot(ctx, 'org.address')) {
                    if (hasFactOrHypothesis(ctx, addrItem.key))
                        continue;
                    proposals.push({
                        key: addrItem.key,
                        value: hit.address,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'entity_enrichment',
                        derivedFromKeys: [org.key],
                        sourceSummary: hit.sourceTag,
                        reason: `根据单位「${org.display}」匹配到办公所在地`,
                        confidenceBand: 'medium',
                    });
                }
            }
            for (const typeItem of findItemsBySlot(ctx, 'org.type')) {
                if (hasFactOrHypothesis(ctx, typeItem.key))
                    continue;
                const opt = matchOptionCode(typeItem, hit.orgTypeKeywords);
                if (opt) {
                    proposals.push({
                        key: typeItem.key,
                        value: opt.code,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'entity_enrichment',
                        derivedFromKeys: [org.key],
                        sourceSummary: hit.sourceTag,
                        reason: `根据单位「${org.display}」主体属性推测单位性质`,
                        confidenceBand: 'medium',
                    });
                }
            }
            return proposals;
        },
    };
}
/**
 * Wave 0 极速原话提取器（0–5ms，纯确定性、零模型等待）：
 * 专用于流式交互首帧瞬时渲染——仅抽取原文中高度明确、逐字存在的显式字段
 * （姓名、本人/紧急联系人手机、紧急联系人姓名、邮箱、身份证、银行卡、明确居住选项、明确票种/人数/评分），
 * 剩余复杂自然语言交由 Wave 1 窄切片本地小模型继续流式补全。
 */
function extractVerbatimWave0Facts(ctx) {
    const rawTxt = String(ctx.rawText || '').trim();
    if (!rawTxt)
        return [];
    const items = (0, slicer_1.collectSchemaItems)(ctx.schema);
    const proposals = [];
    const seen = new Set();
    const evIds = ctx.latestEvidence ? [ctx.latestEvidence.evidenceId] : [];
    const srcSummary = ctx.latestEvidence?.summary || '口述/文本';
    const SELF_CORRECTION_RE = /(?:不对|写错了|搞错了|看错了|念错了|换(?:成|我|回)?|改(?:成|为|回)|算了|不是|等等|一开始[\s\S]{0,20}现在|actually|wait\s+no|pushed\s+back|make\s+that|instead)/i;
    const hasSelfCorrection = SELF_CORRECTION_RE.test(rawTxt);
    const push = (key, value, reason) => {
        if (seen.has(key) || hasFactOrHypothesis(ctx, key))
            return;
        seen.add(key);
        proposals.push({
            key,
            value,
            tier: 'VERIFIED_FACT',
            derivationKind: 'direct_input',
            sourceEvidenceIds: evIds,
            sourceSummary: srcSummary,
            reason,
            confidenceBand: 'high',
        });
    };
    // 1) 本人姓名（存在自纠或多同槽位字段时跳过 Wave 0，交由大模型精确定位；拦截“代签/签上我的名字”红线语境）
    const nameTargets = findItemsBySlot(ctx, 'person.name');
    if (!hasSelfCorrection && nameTargets.length === 1) {
        const nameMatch = rawTxt.match(/(?:我叫|本人叫|姓名(?:是|为)?|名字(?:叫|是)?)([\u4e00-\u9fa5·]{2,4})(?=[，,。\s、；;]|$)/);
        if (nameMatch?.[1]) {
            const mIdx = nameMatch.index ?? 0;
            const clauseStart = Math.max(rawTxt.lastIndexOf('，', mIdx), rawTxt.lastIndexOf(',', mIdx), rawTxt.lastIndexOf('。', mIdx), rawTxt.lastIndexOf('；', mIdx), rawTxt.lastIndexOf(';', mIdx), rawTxt.lastIndexOf('\n', mIdx));
            const clausePrefix = rawTxt.slice(clauseStart + 1, mIdx + nameMatch[0].length);
            const isDelegatedSignClause = /(?:签上(?:我的)?名(?:字)?|帮我签|替我签|代签|代为签)/.test(clausePrefix);
            if (!isDelegatedSignClause) {
                push(nameTargets[0].key, nameMatch[1], `原话：“${nameMatch[0]}”`);
            }
        }
    }
    // 2) 邮箱（自纠语句取最后一个邮箱；单槽位且存在多个邮箱而无自纠标记时交由大模型）
    const emailTargets = findItemsBySlot(ctx, 'contact.email');
    if (emailTargets.length === 1) {
        const emailMatches = [...rawTxt.matchAll(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/g)];
        if (emailMatches.length === 1 || (emailMatches.length > 1 && hasSelfCorrection)) {
            const picked = emailMatches[emailMatches.length - 1][1];
            push(emailTargets[0].key, picked, `原话：“${picked}”`);
        }
    }
    // 3) 手机号（ES2015 无后行断言；存在自纠或多同槽位字段时禁止广播；支持国际 E.164 带 + 号完整保留）
    if (!hasSelfCorrection) {
        const mobileMatches = [...rawTxt.matchAll(/(?:^|[^+\d])(\+[1-9]\d{7,14}|1[3-9]\d{9})(?!\d)/g)];
        let selfMobile = null;
        let emgMobile = null;
        const EMG_CTX_RE = /(?:她|他|老婆|媳妇|老公|配偶|爱人|我妈|我爸|母亲|父亲|紧急|联系人)/;
        for (const m of mobileMatches) {
            const matchedPhone = m[1];
            if (!matchedPhone)
                continue;
            const matchOffset = (m.index ?? 0) + m[0].indexOf(matchedPhone);
            const rawBefore = rawTxt.slice(Math.max(0, matchOffset - 18), matchOffset);
            const lastSep = Math.max(rawBefore.lastIndexOf('，'), rawBefore.lastIndexOf(','), rawBefore.lastIndexOf('。'), rawBefore.lastIndexOf('；'), rawBefore.lastIndexOf(';'), rawBefore.lastIndexOf('、'), rawBefore.lastIndexOf('\n'));
            const clauseBefore = lastSep >= 0 ? rawBefore.slice(lastSep + 1) : rawBefore;
            const SELF_PHONE_CUE_RE = /(?:本人|我的|我自己|我手机|我电话|my\s+(?:phone|mobile))/i;
            const BARE_PHONE_LABEL_RE = /^\s*(?:手机号?|电话号码?|联系电话|手机号码|号码|tel|phone|mobile)?\s*[：:是为]?\s*$/i;
            const isEmergencyPhoneCtx = !SELF_PHONE_CUE_RE.test(clauseBefore) &&
                (EMG_CTX_RE.test(clauseBefore) || (EMG_CTX_RE.test(rawBefore) && BARE_PHONE_LABEL_RE.test(clauseBefore)));
            if (isEmergencyPhoneCtx && !emgMobile) {
                emgMobile = matchedPhone;
            }
            else if (!selfMobile) {
                selfMobile = matchedPhone;
            }
            else if (!emgMobile) {
                emgMobile = matchedPhone;
            }
        }
        const phoneTargets = findItemsBySlot(ctx, 'contact.phone');
        if (selfMobile && phoneTargets.length === 1) {
            push(phoneTargets[0].key, selfMobile, `原话：“${selfMobile}”`);
        }
        const emgPhoneTargets = findItemsBySlot(ctx, 'emergency.phone');
        if (emgMobile && emgPhoneTargets.length === 1) {
            push(emgPhoneTargets[0].key, emgMobile, `原话：“${emgMobile}”`);
        }
        // 4) 紧急联系人姓名（修复亲属前缀后动词边界 + 单槽位防护，防止吞入“叫/是/为/填/找/留/写”及事件动词与多槽位广播）
        const emgNameTargets = findItemsBySlot(ctx, 'emergency.name');
        if (emgNameTargets.length === 1) {
            const emgNameMatch = rawTxt.match(/(?:我老婆|我媳妇|我老公|我爱人|我配偶|我妈|我爸|我母亲|我父亲|紧急联系人|联系人)(?:可以)?(?:填|写|留|找|是|叫|为|：|:)?\s*([\u4e00-\u9fa5]{2,3}?)(?=(?:领证|登记|结婚|手机|电话|号码|的)|[，,。\s、；;]|$)/);
            const NOT_PERSON_NAME_RE = /(?:领证|结婚|登记|毕业|手机|电话|工作|上班|出差|生病|住院|在家|住在|租房|买房|没有|不填|一起|刚刚|刚才|正在|已经|还在|马上|都是|也是)|[他她它我你您吧呢啊呀哦哪这那的]/;
            if (emgNameMatch?.[1] && !NOT_PERSON_NAME_RE.test(emgNameMatch[1])) {
                push(emgNameTargets[0].key, emgNameMatch[1], `原话：“${emgNameMatch[0]}”`);
            }
        }
    }
    // 5) 18 位身份证号 & 银联卡号（ES2015 兼容无后行断言）
    const idMatch = rawTxt.match(/(?:^|\D)([1-9]\d{5}(?:19|20)\d{2}(?:0[1-9]|1[0-2])(?:0[1-9]|[12]\d|3[01])\d{3}[\dXx])(?![\dXx])/);
    if (idMatch?.[1]) {
        for (const it of items) {
            if (it.type === 'idcard' || /(id_?card|cert_?no|身份证)/i.test(`${it.key} ${it.label || ''}`)) {
                push(it.key, idMatch[1].toUpperCase(), `原话：“${idMatch[1]}”`);
            }
        }
    }
    const cardMatch = rawTxt.match(/(?:^|\D)(62\d{14,17})(?!\d)/);
    if (cardMatch?.[1]) {
        for (const it of items) {
            if (it.type === 'bankCard' || /(bank_?card|银行卡)/i.test(`${it.key} ${it.label || ''}`)) {
                push(it.key, cardMatch[1], `原话：“${cardMatch[1]}”`);
            }
        }
    }
    // 6) 居住状况明确原话词（自纠句不锁死初值）
    if (!hasSelfCorrection) {
        for (const hItem of findItemsBySlot(ctx, 'person.housing')) {
            const opts = (0, slicer_1.resolveSliceFieldOptions)(hItem, ctx.dictionaryBundle, ctx.runtimeFields?.[hItem.key]) || [];
            for (const o of opts) {
                const kws = [o.name, ...o.name.split(/[/／、]+/).filter((s) => s.length >= 2)];
                const hitKw = kws.find((kw) => rawTxt.includes(kw));
                if (hitKw) {
                    push(hItem.key, o.code, `原话：“${hitKw}”`);
                    break;
                }
            }
        }
        // 6.5) 明确居住地点：仅在单 person.address 槽位时由 Wave 0 离线补全，避免与公司地址/详细地址双槽位互抢
        const spokenAddr = extractSpokenAddressMention(rawTxt);
        if (spokenAddr) {
            const norm = normalizeChinaAddress(spokenAddr);
            const cityTargets = findItemsBySlot(ctx, 'person.city');
            if (norm.city && cityTargets.length === 1) {
                push(cityTargets[0].key, norm.city, `原话：“${spokenAddr}”`);
            }
            const addrTargets = findItemsBySlot(ctx, 'person.address');
            if (addrTargets.length === 1) {
                const aItem = addrTargets[0];
                const addrPolicy = (0, slicer_1.classifyFieldPolicy)(aItem, new Set(), ctx.dictionaryBundle, {
                    runtimeField: ctx.runtimeFields?.[aItem.key],
                    policyResolver: ctx.policyResolver,
                    schema: ctx.schema,
                });
                if (norm.granularity === 'street_detail') {
                    if (addrPolicy === 'mention_only' && norm.changed) {
                        if (!seen.has(aItem.key) && !hasFactOrHypothesis(ctx, aItem.key)) {
                            seen.add(aItem.key);
                            proposals.push({
                                key: aItem.key,
                                value: norm.normalized,
                                tier: 'DERIVED_HYPOTHESIS',
                                derivationKind: 'deterministic_rule',
                                sourceEvidenceIds: evIds,
                                sourceSummary: '省市区地址解析',
                                reason: `原话：“${spokenAddr}” · 已推演补全标准省市前缀，请确认地址选择器`,
                                confidenceBand: 'medium',
                            });
                        }
                    }
                    else {
                        push(aItem.key, norm.normalized, norm.changed ? `原话：“${spokenAddr}” · 已自动补全标准省市` : `原话：“${spokenAddr}”`);
                    }
                }
                else if (norm.granularity === 'landmark' && !seen.has(aItem.key) && !hasFactOrHypothesis(ctx, aItem.key)) {
                    seen.add(aItem.key);
                    proposals.push({
                        key: aItem.key,
                        value: norm.normalized,
                        tier: 'DERIVED_HYPOTHESIS',
                        derivationKind: 'deterministic_rule',
                        sourceEvidenceIds: evIds,
                        sourceSummary: '省市区地址解析',
                        reason: norm.district
                            ? `已按「${spokenAddr}」补全标准省市区，请确认或补充楼栋门牌`
                            : `已按「${spokenAddr}」补全省市前缀，正在检索所属区县…`,
                        confidenceBand: norm.district ? 'high' : 'medium',
                    });
                }
            }
        }
        // 7) 轻量场景显式字面项（票种 / 张数人数 / 评分 / 电子发票开关）
        for (const it of items) {
            const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, new Set(), ctx.dictionaryBundle, {
                runtimeField: ctx.runtimeFields?.[it.key],
                policyResolver: ctx.policyResolver,
                schema: ctx.schema,
            });
            if (itPolicy === 'forbidden' || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
                continue;
            const combined = `${it.key} ${it.label || ''}`;
            if (/(ticket|票种)/i.test(combined)) {
                const kw = /(VIP|贵宾)/i.test(rawTxt)
                    ? ['VIP', '贵宾']
                    : /学生票/.test(rawTxt)
                        ? ['学生票', '学生']
                        : /标准票/.test(rawTxt)
                            ? ['标准票', '标准']
                            : null;
                if (kw) {
                    const opt = matchOptionCode(it, kw);
                    if (opt)
                        push(it.key, opt.code, `原话提及「${kw[0]}」`);
                }
            }
            else if (/(score|nps|rating|评分|打分)/i.test(combined) && (it.type === 'stepper' || it.type === 'slider' || it.type === 'rate' || it.type === 'number')) {
                const m = rawTxt.match(/(?:给|打|评)\s*(\d{1,2})\s*分/);
                if (m?.[1]) {
                    const num = Number(m[1]);
                    if (Number.isFinite(num))
                        push(it.key, num, `原话：“${m[0]}”`);
                }
            }
        }
        // 7.2) 单一明确人数/张数（仅当无累加线索、单次数量匹配、按量词对齐且目标栏位唯一时落位，防止跨多栏位广播）
        const hasAdditiveCue = /(?:带\s*[一二两俩三四五六七八九十\d]+\s*(?:个|位|名)|另外|还有|加上|一起)/.test(rawTxt);
        const allCountMatches = [...rawTxt.matchAll(/(?:买|要|订)?\s*([一二两俩三四五六七八九十\d]+)\s*(张|位|名|个人|人)/g)];
        if (!hasAdditiveCue && allCountMatches.length === 1 && allCountMatches[0]?.[1]) {
            const num = (0, fastPath_1.parseSimpleNumber)(allCountMatches[0][1]);
            const unit = allCountMatches[0][2] || '';
            if (num !== null) {
                const isTicketUnit = unit === '张';
                const singleCountTargets = items.filter((it) => {
                    if (it.type !== 'stepper' && it.type !== 'number')
                        return false;
                    const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, new Set(), ctx.dictionaryBundle, {
                        runtimeField: ctx.runtimeFields?.[it.key],
                        policyResolver: ctx.policyResolver,
                        schema: ctx.schema,
                    });
                    if (itPolicy === 'forbidden' || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
                        return false;
                    const combined = `${it.key} ${it.label || ''}`;
                    if (isTicketUnit) {
                        return /(?:ticket|sheet|pass|张数|票)/i.test(combined);
                    }
                    return ((/(?:attendee|traveler|traveller|guest|people|person|seat|team_?size|人数|同行|参会)/i.test(combined) ||
                        /(?:count|quantity|数量)/i.test(combined)) &&
                        !/(?:room|night|day|item|room_?count|房间|间数|天数)/i.test(combined));
                });
                if (singleCountTargets.length === 1) {
                    push(singleCountTargets[0].key, num, `原话：“${allCountMatches[0][0].trim()}”`);
                }
            }
        }
    }
    // 7.5) 显式最终总计人数/张数（取最后一个总计词；按量词对齐字段并要求单目标唯一，防止跨栏位广播）
    const totalCountMatches = [
        ...rawTxt.matchAll(/(?:一共|总共|合计|共)\s*(?:算|有)?\s*([一二两俩三四五六七八九十\d]+)\s*(张|位|名|个人|人)/g),
    ];
    if (totalCountMatches.length > 0) {
        const lastTotal = totalCountMatches[totalCountMatches.length - 1];
        const totalNum = lastTotal?.[1] ? (0, fastPath_1.parseSimpleNumber)(lastTotal[1]) : null;
        const totalUnit = lastTotal?.[2] || '';
        if (totalNum !== null) {
            const isTicketUnit = totalUnit === '张';
            const candidateTargets = items.filter((it) => {
                if (it.type !== 'stepper' && it.type !== 'number')
                    return false;
                const itPolicy = (0, slicer_1.classifyFieldPolicy)(it, new Set(), ctx.dictionaryBundle, {
                    runtimeField: ctx.runtimeFields?.[it.key],
                    policyResolver: ctx.policyResolver,
                    schema: ctx.schema,
                });
                if (itPolicy === 'forbidden' || seen.has(it.key) || hasFactOrHypothesis(ctx, it.key))
                    return false;
                const combined = `${it.key} ${it.label || ''}`;
                if (isTicketUnit) {
                    return /(?:ticket|sheet|pass|张数|票)/i.test(combined);
                }
                return (/(?:attendee|traveler|traveller|guest|people|person|seat|team_?size|人数|同行|参会)/i.test(combined) &&
                    !/(?:room|night|day|房间|间数|天数)/i.test(combined));
            });
            if (candidateTargets.length === 1) {
                push(candidateTargets[0].key, totalNum, `原话：“${lastTotal[0].trim()}”`);
            }
        }
    }
    return proposals;
}
/**
 * 为宿主 AI Agent 生成经 PII 脱敏闸门审查的外部 MCP 发散查询建议（EnrichmentRequest），
 * 宿主可直接调已装的高德地图 / 百度地图 / 企查查 / 天眼查 / Tavily+Fetch MCP，再将结果回传。
 */
function buildEnrichmentRequests(ctx) {
    const requests = [];
    const org = getFactOrHypothesisValue(ctx, 'org.name');
    if (!org)
        return requests;
    const safeEntity = sanitizeEntityForEnrichment(org.display);
    if (!safeEntity)
        return requests;
    const missingGeoTargets = findItemsBySlot(ctx, 'org.address')
        .filter((i) => !hasFactOrHypothesis(ctx, i.key))
        .map((i) => i.key);
    const missingRegTargets = findItemsBySlot(ctx, 'org.type')
        .filter((i) => !hasFactOrHypothesis(ctx, i.key))
        .map((i) => i.key);
    if (missingGeoTargets.length > 0) {
        requests.push({
            requestId: `enr_geo_${org.key}`,
            capability: 'geo_poi',
            queryEntity: safeEntity,
            derivedFromKey: org.key,
            targetKeys: missingGeoTargets,
            privacyRedacted: true,
        });
    }
    if (missingRegTargets.length > 0) {
        requests.push({
            requestId: `enr_reg_${org.key}`,
            capability: 'company_registry',
            queryEntity: safeEntity,
            derivedFromKey: org.key,
            targetKeys: missingRegTargets,
            privacyRedacted: true,
        });
    }
    return requests;
}
/**
 * 检测个人居住地标（如“珠海华发新城”）是否需要 Wave 2 POI 反解析补齐所属区县与标准省市区地址。
 */
function buildLandmarkAddressEnrichmentRequests(ctx) {
    const requests = [];
    for (const addrItem of findItemsBySlot(ctx, 'person.address')) {
        if (ctx.facts.has(addrItem.key))
            continue;
        const hyp = ctx.activeHypotheses.get(addrItem.key);
        if (!hyp || hyp.confidenceBand === 'low')
            continue;
        const norm = normalizeChinaAddress(String(hyp.value || ''));
        if (norm.granularity === 'landmark' && !norm.district) {
            const safeLandmark = sanitizeEntityForEnrichment(norm.normalized);
            if (safeLandmark) {
                requests.push({
                    requestId: `enr_addr_${addrItem.key}`,
                    capability: 'geo_poi',
                    queryEntity: safeLandmark,
                    derivedFromKey: addrItem.key,
                    targetKeys: [addrItem.key],
                    privacyRedacted: true,
                });
            }
        }
    }
    return requests;
}

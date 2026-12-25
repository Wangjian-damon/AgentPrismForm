// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/slicer.ts
var FORBIDDEN_TYPES = /* @__PURE__ */ new Set([
  "signature",
  "agreement",
  "imageUpload",
  "upload",
  "verifyCode",
  "task",
  "divider",
  "section",
  "html"
]);
var MENTION_ONLY_TYPES = /* @__PURE__ */ new Set(["address", "search"]);
function isEmptyFieldValue(value) {
  if (value === null || value === void 0 || value === "") return true;
  if (Array.isArray(value)) return value.length === 0;
  return false;
}
function extractStaticOptions(item) {
  const raw = item.initOptions || item.options || item.props?.options;
  if (!Array.isArray(raw) || raw.length === 0) return void 0;
  const out = [];
  for (const opt of raw) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? opt.value ?? "").trim();
    const name = String(opt.name ?? opt.label ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function extractRuntimeOptions(runtimeField) {
  const raw = runtimeField?.options;
  if (!Array.isArray(raw) || raw.length === 0) return void 0;
  const out = [];
  for (const opt of raw) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? opt.value ?? "").trim();
    const name = String(opt.name ?? opt.label ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function resolveSliceFieldOptions(item, dictionaryBundle, runtimeField) {
  const runtimeOpts = extractRuntimeOptions(runtimeField);
  if (runtimeOpts && runtimeOpts.length > 0) return runtimeOpts;
  const staticOpts = extractStaticOptions(item);
  if (staticOpts && staticOpts.length > 0) return staticOpts;
  const dictOpts = dictionaryBundle?.dictionaries?.[item.key]?.options;
  if (!Array.isArray(dictOpts) || dictOpts.length === 0) return void 0;
  const out = [];
  for (const opt of dictOpts) {
    if (!opt || typeof opt !== "object") continue;
    const code = String(opt.code ?? "").trim();
    const name = String(opt.name ?? code).trim();
    if (code) out.push({ code, name });
  }
  return out.length > 0 ? out : void 0;
}
function classifyFieldPolicy(item, dictionaryFields = /* @__PURE__ */ new Set(), dictionaryBundle, options) {
  if (item.extractable === false) return "forbidden";
  const resolvedOptions = resolveSliceFieldOptions(item, dictionaryBundle, options?.runtimeField);
  if (options?.policyResolver) {
    const ctx = {
      schema: options.schema,
      runtimeField: options.runtimeField,
      dictionaryBundle,
      resolvedOptions
    };
    const custom = options.policyResolver(item, ctx);
    if (custom === "extractable" || custom === "mention_only" || custom === "forbidden") {
      return custom;
    }
  }
  if (FORBIDDEN_TYPES.has(item.type)) return "forbidden";
  if (item.valueType === "no" && !String(item.label || "").trim() && !String(item.placeholder || "").trim()) {
    return "forbidden";
  }
  if (item.type === "slider") {
    const labelStr = String(item.label || "").trim();
    if (!labelStr || /(auth|captcha|verify)/i.test(item.key)) return "forbidden";
  }
  if (dictionaryFields.has(item.key)) return "mention_only";
  if (MENTION_ONLY_TYPES.has(item.type)) return "mention_only";
  if ((item.type === "select" || item.type === "radioGroup" || item.type === "checkboxGroup" || item.type === "cascader") && !resolvedOptions) {
    return "mention_only";
  }
  if (item.type === "list") return "forbidden";
  return "extractable";
}
function collectSchemaItems(schema) {
  const out = [];
  for (const g of schema.groups || []) {
    for (const item of g.items || []) {
      out.push(item);
    }
  }
  return out;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/profileVault.ts
var HIGH_SENSITIVITY_RE = /(id_?card|identity_?no|cert_?no|passport|bank_?card|card_?no|account_?no|password|passwd|cvv|pin_?code|身份证|证件号|护照|银行卡|卡号|密码)/i;
var TRANSACTION_SPECIFIC_RE = /(sms_?code|verify_?code|captcha|otp|nps|score|rating|feedback|comment|remark|note|reason|symptom|complaint|ticket_?tier|attendee|quantity|count|team_?mode|team_?size|need_?invoice|invoice_?title|visit_?date|appointment|check_?in|check_?out|budget|amount|price|验证码|评分|打分|反馈|建议|备注|说明|症状|票种|人数|参赛方式|是否开票|预约时间|日期|金额)/i;
var EMERGENCY_HINT_RE = /(emergency|urgent|contact_?person|contact_?type|contact_?name|contact_?mobile|contact_?phone|紧急|联系人|亲属)/i;
var SPOUSE_HINT_RE = /(spouse|partner|wife|husband|配偶|伴侣|爱人)/i;
var ORG_HINT_RE = /(company|employer|enterprise|merchant|vendor|org|unit|work_?unit|firm|公司|单位|企业|商户|机构)/i;
function inferSemanticSlot(item, options = {}) {
  const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), null, { policyResolver: options.policyResolver });
  if (policy === "forbidden") return null;
  if (item.type === "switch" || item.type === "slider" || item.type === "checkboxGroup" || item.type === "dateRange") {
    return null;
  }
  const key = String(item.key || "").trim();
  const label = String(item.label || "").trim();
  const combined = `${key} ${label}`;
  if (!options.allowHighSensitivity && HIGH_SENSITIVITY_RE.test(combined)) return null;
  if (TRANSACTION_SPECIFIC_RE.test(combined)) return null;
  if (Array.isArray(options.slotResolvers)) {
    for (const resolver of options.slotResolvers) {
      const custom = resolver(item);
      if (typeof custom === "string" && /^[a-z0-9_-]+\.[a-z0-9_.-]+$/i.test(custom.trim())) {
        return custom.trim();
      }
    }
  }
  if (SPOUSE_HINT_RE.test(combined)) return null;
  const isEmergency = EMERGENCY_HINT_RE.test(combined);
  const isOrg = ORG_HINT_RE.test(combined);
  if (isEmergency) {
    if (item.type === "phone" || /(phone|mobile|tel|电话|手机)/i.test(combined)) return "emergency.phone";
    if (/(relation|type|关系)/i.test(combined)) return "emergency.relation";
    if (/(name|姓名)/i.test(combined)) return "emergency.name";
  }
  if (isOrg) {
    if (/(addr|address|loc|area|地址|所在地)/i.test(combined)) return "org.address";
    if (item.type === "phone" || /(tel|phone|电话|座机)/i.test(combined)) return "org.phone";
    if (/(type|nature|性质|类型)/i.test(combined)) return "org.type";
    if (/(name|title|名称|全称|所在单位|工作单位|所属单位|所属公司|所在公司|当前单位|^company$|^org$|^employer$|_org$|_company$)/i.test(combined)) {
      return "org.name";
    }
  }
  if (item.type === "phone" || /(phone|mobile|tel|手机|联系电话)/i.test(combined)) return "contact.phone";
  if (/(email|e_?mail|邮箱)/i.test(combined)) return "contact.email";
  if (/(wechat|weixin|wx_?id|微信)/i.test(combined)) return "contact.wechat";
  if (/^(full_?name|user_?name|real_?name|applicant_?name|patient_?name|candidate_?name|member_?name|visitor_?name|name)$/i.test(
    key
  ) || /^(姓名|真实姓名|您的姓名|申请人姓名|就诊人姓名|应聘人姓名|候选人姓名|参会人姓名)$/.test(label)) {
    return "person.name";
  }
  if (/(addr|address|residence|居住地址|常住地址|家庭地址|联系地址|收货地址)/i.test(combined)) return "person.address";
  if (/(^city$|_city$|所在城市|居住城市|城市)/i.test(combined)) return "person.city";
  if (/(^edu$|education|highest_?edu|学历)/i.test(combined)) return "person.education";
  if (/(degree|edct|学位)/i.test(combined)) return "person.degree";
  if (/(marriage|marital|婚姻)/i.test(combined)) return "person.marriage";
  if (/(house_?status|housing|居住状况|居住情况|住房)/i.test(combined)) return "person.housing";
  if (/(work_?status|employment|就业状况|工作状态)/i.test(combined)) return "person.workStatus";
  if (/(work_?start|start_?year|入职年份|工作起始)/i.test(combined)) return "person.workStartYear";
  if (/(job_?title|position|duty|role|职业|职务|岗位|职位|职称|角色)/i.test(combined)) return "person.jobTitle";
  return null;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/derivations.ts
var PII_IN_QUERY_RE = /(1[3-9]\d{9}|\d{15,18}[xX]?|[^\s@]+@[^\s@]+\.[^\s@]+)/;
var CN_MUNICIPALITIES = /* @__PURE__ */ new Set(["\u5317\u4EAC", "\u4E0A\u6D77", "\u5929\u6D25", "\u91CD\u5E86"]);
var CN_CITY_TO_PROVINCE = {
  \u5E7F\u5DDE: "\u5E7F\u4E1C\u7701",
  \u6DF1\u5733: "\u5E7F\u4E1C\u7701",
  \u73E0\u6D77: "\u5E7F\u4E1C\u7701",
  \u4F5B\u5C71: "\u5E7F\u4E1C\u7701",
  \u4E1C\u839E: "\u5E7F\u4E1C\u7701",
  \u4E2D\u5C71: "\u5E7F\u4E1C\u7701",
  \u60E0\u5DDE: "\u5E7F\u4E1C\u7701",
  \u6C5F\u95E8: "\u5E7F\u4E1C\u7701",
  \u6C55\u5934: "\u5E7F\u4E1C\u7701",
  \u6E5B\u6C5F: "\u5E7F\u4E1C\u7701",
  \u8087\u5E86: "\u5E7F\u4E1C\u7701",
  \u8302\u540D: "\u5E7F\u4E1C\u7701",
  \u676D\u5DDE: "\u6D59\u6C5F\u7701",
  \u5B81\u6CE2: "\u6D59\u6C5F\u7701",
  \u6E29\u5DDE: "\u6D59\u6C5F\u7701",
  \u5609\u5174: "\u6D59\u6C5F\u7701",
  \u6E56\u5DDE: "\u6D59\u6C5F\u7701",
  \u7ECD\u5174: "\u6D59\u6C5F\u7701",
  \u91D1\u534E: "\u6D59\u6C5F\u7701",
  \u53F0\u5DDE: "\u6D59\u6C5F\u7701",
  \u5357\u4EAC: "\u6C5F\u82CF\u7701",
  \u82CF\u5DDE: "\u6C5F\u82CF\u7701",
  \u65E0\u9521: "\u6C5F\u82CF\u7701",
  \u5E38\u5DDE: "\u6C5F\u82CF\u7701",
  \u5357\u901A: "\u6C5F\u82CF\u7701",
  \u5F90\u5DDE: "\u6C5F\u82CF\u7701",
  \u626C\u5DDE: "\u6C5F\u82CF\u7701",
  \u9547\u6C5F: "\u6C5F\u82CF\u7701",
  \u6210\u90FD: "\u56DB\u5DDD\u7701",
  \u7EF5\u9633: "\u56DB\u5DDD\u7701",
  \u5FB7\u9633: "\u56DB\u5DDD\u7701",
  \u5B9C\u5BBE: "\u56DB\u5DDD\u7701",
  \u6B66\u6C49: "\u6E56\u5317\u7701",
  \u5B9C\u660C: "\u6E56\u5317\u7701",
  \u8944\u9633: "\u6E56\u5317\u7701",
  \u957F\u6C99: "\u6E56\u5357\u7701",
  \u682A\u6D32: "\u6E56\u5357\u7701",
  \u6E58\u6F6D: "\u6E56\u5357\u7701",
  \u90D1\u5DDE: "\u6CB3\u5357\u7701",
  \u6D1B\u9633: "\u6CB3\u5357\u7701",
  \u897F\u5B89: "\u9655\u897F\u7701",
  \u54B8\u9633: "\u9655\u897F\u7701",
  \u6D4E\u5357: "\u5C71\u4E1C\u7701",
  \u9752\u5C9B: "\u5C71\u4E1C\u7701",
  \u70DF\u53F0: "\u5C71\u4E1C\u7701",
  \u6F4D\u574A: "\u5C71\u4E1C\u7701",
  \u5A01\u6D77: "\u5C71\u4E1C\u7701",
  \u798F\u5DDE: "\u798F\u5EFA\u7701",
  \u53A6\u95E8: "\u798F\u5EFA\u7701",
  \u6CC9\u5DDE: "\u798F\u5EFA\u7701",
  \u5B81\u5FB7: "\u798F\u5EFA\u7701",
  \u6F33\u5DDE: "\u798F\u5EFA\u7701",
  \u5408\u80A5: "\u5B89\u5FBD\u7701",
  \u829C\u6E56: "\u5B89\u5FBD\u7701",
  \u5357\u660C: "\u6C5F\u897F\u7701",
  \u8D63\u5DDE: "\u6C5F\u897F\u7701",
  \u6606\u660E: "\u4E91\u5357\u7701",
  \u5927\u7406: "\u4E91\u5357\u7701",
  \u8D35\u9633: "\u8D35\u5DDE\u7701",
  \u9075\u4E49: "\u8D35\u5DDE\u7701",
  \u5357\u5B81: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u6842\u6797: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u67F3\u5DDE: "\u5E7F\u897F\u58EE\u65CF\u81EA\u6CBB\u533A",
  \u6D77\u53E3: "\u6D77\u5357\u7701",
  \u4E09\u4E9A: "\u6D77\u5357\u7701",
  \u6C88\u9633: "\u8FBD\u5B81\u7701",
  \u5927\u8FDE: "\u8FBD\u5B81\u7701",
  \u957F\u6625: "\u5409\u6797\u7701",
  \u54C8\u5C14\u6EE8: "\u9ED1\u9F99\u6C5F\u7701",
  \u77F3\u5BB6\u5E84: "\u6CB3\u5317\u7701",
  \u5510\u5C71: "\u6CB3\u5317\u7701",
  \u4FDD\u5B9A: "\u6CB3\u5317\u7701",
  \u5ECA\u574A: "\u6CB3\u5317\u7701",
  \u592A\u539F: "\u5C71\u897F\u7701",
  \u547C\u548C\u6D69\u7279: "\u5185\u8499\u53E4\u81EA\u6CBB\u533A",
  \u5305\u5934: "\u5185\u8499\u53E4\u81EA\u6CBB\u533A",
  \u5170\u5DDE: "\u7518\u8083\u7701",
  \u94F6\u5DDD: "\u5B81\u590F\u56DE\u65CF\u81EA\u6CBB\u533A",
  \u897F\u5B81: "\u9752\u6D77\u7701",
  \u4E4C\u9C81\u6728\u9F50: "\u65B0\u7586\u7EF4\u543E\u5C14\u81EA\u6CBB\u533A",
  \u62C9\u8428: "\u897F\u85CF\u81EA\u6CBB\u533A"
};
var CN_DISTRICT_TO_PREFIX = {
  \u9999\u6D32\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u6597\u95E8\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u91D1\u6E7E\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u6A2A\u7434\u65B0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u73E0\u6D77\u5E02" },
  \u5357\u5C71\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u798F\u7530\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u7F57\u6E56\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u5B9D\u5B89\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u9F99\u5C97\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u9F99\u534E\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u6DF1\u5733\u5E02" },
  \u5929\u6CB3\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u8D8A\u79C0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u6D77\u73E0\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u756A\u79BA\u533A: { province: "\u5E7F\u4E1C\u7701", city: "\u5E7F\u5DDE\u5E02" },
  \u897F\u6E56\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u4F59\u676D\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u6EE8\u6C5F\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u62F1\u5885\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u4E0A\u57CE\u533A: { province: "\u6D59\u6C5F\u7701", city: "\u676D\u5DDE\u5E02" },
  \u671D\u9633\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u6D77\u6DC0\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u4E1C\u57CE\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u897F\u57CE\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u4E30\u53F0\u533A: { province: null, city: "\u5317\u4EAC\u5E02" },
  \u6D66\u4E1C\u65B0\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u5F90\u6C47\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u9759\u5B89\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u9EC4\u6D66\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u95F5\u884C\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" },
  \u957F\u5B81\u533A: { province: null, city: "\u4E0A\u6D77\u5E02" }
};
var STREET_DETAIL_RE = /(?:路|街|大道|道|巷|弄|号|栋|幢|座|单元|室|层|楼|村|组|段|\d+号)/;
var LANDMARK_HINT_RE = /(?:小区|花园|新城|广场|大厦|中心|科技园|产业园|软件园|园区|公馆|家园|雅苑|华府|名城|新村|社区|村|大学|学院|医院|港|湾|岛|城|坊|里|苑|居)/;
function normalizeChinaAddress(rawInput) {
  const raw = String(rawInput || "").trim().replace(/^[，,。\s]+|[，,。\s]+$/g, "");
  if (!raw) {
    return {
      raw: "",
      normalized: "",
      province: null,
      city: null,
      district: null,
      detail: "",
      granularity: "unknown",
      needsStreetDetail: false,
      changed: false
    };
  }
  let rest = raw;
  let province = null;
  let city = null;
  let district = null;
  const provMatch = rest.match(
    /^(北京市?|天津市?|上海市?|重庆市?|[\u4e00-\u9fa5]{2,4}省|内蒙古自治区|广西壮族自治区|西藏自治区|宁夏回族自治区|新疆维吾尔自治区|香港特别行政区|澳门特别行政区)/
  );
  if (provMatch) {
    const p = provMatch[1];
    if (CN_MUNICIPALITIES.has(p.replace(/市$/, ""))) {
      city = p.endsWith("\u5E02") ? p : `${p}\u5E02`;
    } else {
      province = p;
    }
    rest = rest.slice(p.length).trim();
  }
  if (!city) {
    const cityKeys = Object.keys(CN_CITY_TO_PROVINCE).sort((a, b) => b.length - a.length);
    for (const ck of cityKeys) {
      if (rest.startsWith(`${ck}\u5E02`)) {
        city = `${ck}\u5E02`;
        if (!province) province = CN_CITY_TO_PROVINCE[ck];
        rest = rest.slice(ck.length + 1).trim();
        break;
      }
      if (rest.startsWith(ck)) {
        city = `${ck}\u5E02`;
        if (!province) province = CN_CITY_TO_PROVINCE[ck];
        rest = rest.slice(ck.length).trim();
        break;
      }
    }
  }
  if (!city) {
    for (const m of CN_MUNICIPALITIES) {
      if (rest.startsWith(`${m}\u5E02`) || rest.startsWith(m)) {
        city = `${m}\u5E02`;
        rest = rest.slice(rest.startsWith(`${m}\u5E02`) ? m.length + 1 : m.length).trim();
        break;
      }
    }
  }
  const distMatch = rest.match(/^([\u4e00-\u9fa5]{2,5}(?:区|县|新区|镇))/);
  if (distMatch) {
    district = distMatch[1];
    rest = rest.slice(district.length).trim();
    if (!city && CN_DISTRICT_TO_PREFIX[district]) {
      const hit = CN_DISTRICT_TO_PREFIX[district];
      province = province || hit.province;
      city = hit.city;
    }
  } else if (city === "\u5E7F\u4E1C\u7701\u73E0\u6D77\u5E02" || city === "\u73E0\u6D77\u5E02") {
    const shortDist = rest.match(/^(香洲|斗门|金湾|横琴)/);
    if (shortDist) {
      district = shortDist[1] === "\u6A2A\u7434" ? "\u6A2A\u7434\u65B0\u533A" : `${shortDist[1]}\u533A`;
      rest = rest.slice(shortDist[1].length).trim();
    }
  }
  const detail = rest.replace(/^[的在]+/, "").trim();
  const prefix = `${province || ""}${city || ""}${district || ""}`;
  const normalized = prefix ? `${prefix}${detail}` : raw;
  let granularity = "unknown";
  if (STREET_DETAIL_RE.test(detail) || !prefix && STREET_DETAIL_RE.test(raw)) {
    granularity = "street_detail";
  } else if (detail.length >= 2 && (LANDMARK_HINT_RE.test(detail) || prefix.length > 0)) {
    granularity = "landmark";
  } else if (district) {
    granularity = "district_only";
  } else if (city || province) {
    granularity = "city_only";
  }
  return {
    raw,
    normalized,
    province,
    city,
    district,
    detail,
    granularity,
    needsStreetDetail: granularity === "city_only" || granularity === "district_only",
    changed: normalized !== raw
  };
}
function sanitizeEntityForEnrichment(raw) {
  const clean = String(raw || "").trim();
  if (clean.length < 2 || clean.length > 60) return null;
  if (PII_IN_QUERY_RE.test(clean)) return null;
  return clean;
}
function isForbiddenInContext(item, ctx) {
  return classifyFieldPolicy(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
    runtimeField: ctx.runtimeFields?.[item.key],
    policyResolver: ctx.policyResolver,
    schema: ctx.schema
  }) === "forbidden";
}
function findItemsBySlot(ctx, slot) {
  return collectSchemaItems(ctx.schema).filter((item) => {
    if (isForbiddenInContext(item, ctx)) return false;
    return inferSemanticSlot(item, { policyResolver: ctx.policyResolver }) === slot;
  });
}
function buildLandmarkAddressEnrichmentRequests(ctx) {
  const requests = [];
  for (const addrItem of findItemsBySlot(ctx, "person.address")) {
    if (ctx.facts.has(addrItem.key)) continue;
    const hyp = ctx.activeHypotheses.get(addrItem.key);
    if (!hyp || hyp.confidenceBand === "low") continue;
    const norm = normalizeChinaAddress(String(hyp.value || ""));
    if (norm.granularity === "landmark" && !norm.district) {
      const safeLandmark = sanitizeEntityForEnrichment(norm.normalized);
      if (safeLandmark) {
        requests.push({
          requestId: `enr_addr_${addrItem.key}`,
          capability: "geo_poi",
          queryEntity: safeLandmark,
          derivedFromKey: addrItem.key,
          targetKeys: [addrItem.key],
          privacyRedacted: true
        });
      }
    }
  }
  return requests;
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/cognitive/enrichment.ts
function normalizeMatch(s) {
  return String(s || "").trim().toLowerCase().replace(/[\s（）()·/_\-—，,。]/g, "");
}
function matchOptionCode(item, keywords, ctx) {
  const opts = resolveSliceFieldOptions(item, ctx?.dictionaryBundle, ctx?.runtimeFields?.[item.key]);
  if (!opts || opts.length === 0) return null;
  for (const kw of keywords) {
    const nkw = normalizeMatch(kw);
    if (!nkw) continue;
    const exact = opts.find((o) => normalizeMatch(o.name) === nkw || o.code === kw);
    if (exact) return exact;
  }
  for (const kw of keywords) {
    const nkw = normalizeMatch(kw);
    if (nkw.length < 2) continue;
    const partial = opts.find((o) => {
      const no = normalizeMatch(o.name);
      return no.includes(nkw) || nkw.includes(no);
    });
    if (partial) return partial;
  }
  return null;
}
function stripHtmlFootnotes(raw) {
  return String(raw || "").replace(/<sup\b[^>]*>[\s\S]*?<\/sup>/gi, "").replace(/<a\b[^>]*class=["'][^"']*sup[^"']*["'][^>]*>[\s\S]*?<\/a>/gi, "").replace(/<[^>]+>/g, "").replace(/\[\d+(?:[-–]\d+)?\]/g, "").replace(/\s+/g, " ").trim();
}
function classifyOrgTypeKeywords(rawTypeText) {
  const txt = stripHtmlFootnotes(rawTypeText);
  if (!txt) return [];
  if (/(机关|政府|委员会|管理局|公安局|法院|检察院|事业单位|公立医院|大学|学院|研究院所|科研院所)/.test(txt)) {
    return ["\u673A\u5173/\u4E8B\u4E1A\u5355\u4F4D", "\u4E8B\u4E1A\u5355\u4F4D", "\u56FD\u5BB6\u673A\u5173"];
  }
  if (/(中央企业|央企|国有独资|国有控股|国有企业|国企|全民所有制|中国银行|国家电网|中国石油|中国石化|中国移动)/.test(txt)) {
    return ["\u56FD\u6709\u4F01\u4E1A", "\u56FD\u4F01"];
  }
  if (/(外商独资|外资企业|外国法人独资|中外合资|外商投资|台港澳)/.test(txt)) {
    return ["\u5916\u8D44\u4F01\u4E1A", "\u5916\u8D44"];
  }
  if (/(民营|私营|自然人投资|自然人控股|股份有限公司|有限责任公司|互联网|科技公司|电子商务|新能源|上市企业|个体工商户)/.test(txt)) {
    return ["\u6C11\u8425/\u79C1\u8425\u4F01\u4E1A", "\u79C1\u8425\u4F01\u4E1A", "\u6C11\u8425"];
  }
  return [];
}
function findItemsBySlot2(ctx, slot) {
  return collectSchemaItems(ctx.schema).filter((item) => {
    const policy = classifyFieldPolicy(item, /* @__PURE__ */ new Set(), ctx.dictionaryBundle, {
      runtimeField: ctx.runtimeFields?.[item.key],
      policyResolver: ctx.policyResolver,
      schema: ctx.schema
    });
    if (policy === "forbidden") return false;
    return inferSemanticSlot(item, { policyResolver: ctx.policyResolver }) === slot;
  });
}
function hasFactOrHypothesis(ctx, key) {
  return ctx.facts.has(key) || ctx.activeHypotheses.has(key);
}
function getOrgEntityClaim(ctx) {
  for (const item of findItemsBySlot2(ctx, "org.name")) {
    const claim = ctx.facts.get(item.key) || ctx.activeHypotheses.get(item.key);
    if (claim && !isEmptyFieldValue(claim.value)) {
      return { key: item.key, display: claim.displayValue || String(claim.value) };
    }
  }
  return null;
}
function createExternalEnrichmentProvider(options) {
  const timeoutMs = options.timeoutMs ?? 2800;
  const cacheTtlMs = options.cacheTtlMs ?? 10 * 60 * 1e3;
  const cache = /* @__PURE__ */ new Map();
  return {
    id: options.id || "external:enrichment",
    layer: "entity_enrichment",
    timeoutMs,
    async derive(ctx) {
      const proposals = [];
      const lookupCached = async (safeEntity) => {
        const cacheKey = normalizeMatch(safeEntity);
        const now = Date.now();
        const cached = cache.get(cacheKey);
        if (cached && cached.expiresAt > now) return cached.result;
        const ac = typeof AbortController !== "undefined" ? new AbortController() : null;
        let timerId;
        let result = null;
        try {
          const timeoutPromise = new Promise((resolve) => {
            timerId = setTimeout(() => {
              try {
                ac?.abort();
              } catch {
              }
              resolve(null);
            }, timeoutMs);
            if (timerId && typeof timerId.unref === "function") timerId.unref();
          });
          result = await Promise.race([
            Promise.resolve(options.lookup(safeEntity, ac?.signal)).catch(() => null),
            timeoutPromise
          ]);
        } finally {
          if (timerId !== void 0) clearTimeout(timerId);
        }
        if (result && (result.address || result.orgTypeKeywords && result.orgTypeKeywords.length > 0 || result.rawTypeText)) {
          cache.set(cacheKey, { expiresAt: now + cacheTtlMs, result });
        }
        return result;
      };
      const org = getOrgEntityClaim(ctx);
      if (org) {
        const needAddr = findItemsBySlot2(ctx, "org.address").filter((i) => !hasFactOrHypothesis(ctx, i.key));
        const needType = findItemsBySlot2(ctx, "org.type").filter((i) => !hasFactOrHypothesis(ctx, i.key));
        const safeEntity = sanitizeEntityForEnrichment(org.display);
        if (safeEntity && (needAddr.length > 0 || needType.length > 0)) {
          const result = await lookupCached(safeEntity);
          if (result) {
            const sourceLabel = result.sourceLabel || "\u4F01\u4E1A\u4FE1\u606F\u68C0\u7D22";
            const cleanAddress = result.address ? stripHtmlFootnotes(result.address) : "";
            const typeKeywords = result.orgTypeKeywords && result.orgTypeKeywords.length > 0 ? result.orgTypeKeywords : result.rawTypeText ? classifyOrgTypeKeywords(result.rawTypeText) : [];
            if (cleanAddress) {
              for (const addrItem of needAddr) {
                proposals.push({
                  key: addrItem.key,
                  value: cleanAddress,
                  tier: "DERIVED_HYPOTHESIS",
                  derivationKind: "entity_enrichment",
                  derivedFromKeys: [org.key],
                  sourceSummary: sourceLabel,
                  reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u8054\u7F51\u68C0\u7D22\u5230\u529E\u516C/\u603B\u90E8\u6240\u5728\u5730`,
                  confidenceBand: "medium"
                });
              }
            }
            if (typeKeywords.length > 0) {
              for (const typeItem of needType) {
                const opt = matchOptionCode(typeItem, typeKeywords, ctx);
                if (opt) {
                  proposals.push({
                    key: typeItem.key,
                    value: opt.code,
                    tier: "DERIVED_HYPOTHESIS",
                    derivationKind: "entity_enrichment",
                    derivedFromKeys: [org.key],
                    sourceSummary: sourceLabel,
                    reason: `\u6839\u636E\u5355\u4F4D\u300C${org.display}\u300D\u516C\u5F00\u4E3B\u4F53\u4FE1\u606F\u63A8\u6D4B\u5355\u4F4D\u6027\u8D28`,
                    confidenceBand: "medium"
                  });
                }
              }
            }
          }
        }
      }
      const landmarkReqs = buildLandmarkAddressEnrichmentRequests(ctx);
      for (const req of landmarkReqs) {
        const res = await lookupCached(req.queryEntity);
        const rawResolved = res?.address ? stripHtmlFootnotes(res.address) : "";
        if (!rawResolved) continue;
        const origNorm = normalizeChinaAddress(req.queryEntity);
        const normResolved = normalizeChinaAddress(rawResolved);
        if (origNorm.city && normResolved.city && origNorm.city !== normResolved.city) continue;
        if (!normResolved.district && normResolved.normalized === req.queryEntity) continue;
        const finalAddr = origNorm.detail && !normResolved.normalized.includes(origNorm.detail) ? `${normResolved.normalized}${origNorm.detail}` : normResolved.normalized;
        for (const targetKey of req.targetKeys) {
          proposals.push({
            key: targetKey,
            value: finalAddr,
            tier: "DERIVED_HYPOTHESIS",
            derivationKind: "entity_enrichment",
            sourceSummary: res?.sourceLabel || "\u5730\u70B9\u53CD\u89E3\u6790",
            reason: `\u5DF2\u6309\u300C${origNorm.detail || req.queryEntity}\u300D\u53CD\u89E3\u6790\u6807\u51C6\u7701\u5E02\u533A\uFF0C\u8BF7\u786E\u8BA4\u6216\u8865\u5145\u697C\u680B\u95E8\u724C`,
            confidenceBand: "high"
          });
        }
      }
      return proposals;
    }
  };
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/providers/adapters.ts
var BROWSER_VAULT_STORAGE_KEY = "apf_cip_local_vault_v1";
function getSafeStorage() {
  try {
    const g = typeof globalThis !== "undefined" ? globalThis : null;
    if (g && g.localStorage && typeof g.localStorage.getItem === "function") return g.localStorage;
  } catch {
  }
  return null;
}
function createBrowserLocalVaultProvider(storageKey = BROWSER_VAULT_STORAGE_KEY) {
  return {
    id: "vault:browser-local",
    getSnapshot() {
      const ls = getSafeStorage();
      if (!ls) return null;
      try {
        const raw = ls.getItem(storageKey);
        if (!raw) return null;
        const parsed = JSON.parse(raw);
        if (!parsed || !parsed.entries || Object.keys(parsed.entries).length === 0) return null;
        if (parsed.isDemoSeed === true || parsed.sourceKind === "demo_seed") return null;
        return {
          ownerLabel: String(parsed.ownerLabel || "\u6211\u7684\u672C\u673A\u8D44\u6599\u888B"),
          sourceKind: "local_storage",
          entries: parsed.entries,
          updatedAt: String(parsed.updatedAt || (/* @__PURE__ */ new Date()).toISOString())
        };
      } catch {
        return null;
      }
    },
    saveRecords(entries, ownerLabel) {
      const ls = getSafeStorage();
      if (!ls) return 0;
      const existing = this.getSnapshot();
      const merged = { ...existing?.entries || {}, ...entries };
      const keys = Object.keys(entries);
      if (keys.length === 0) return 0;
      const resolvedOwner = ownerLabel || merged.full_name?.displayValue ? `${ownerLabel || merged.full_name?.displayValue}\u7684\u8D44\u6599\u888B` : existing?.ownerLabel || "\u6211\u7684\u672C\u673A\u8D44\u6599\u888B";
      const payload = {
        version: 1,
        ownerLabel: resolvedOwner,
        sourceKind: "local_storage",
        isDemoSeed: false,
        entries: merged,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      try {
        ls.setItem(storageKey, JSON.stringify(payload));
        return keys.length;
      } catch {
        return 0;
      }
    },
    clear() {
      const ls = getSafeStorage();
      if (!ls) return;
      try {
        ls.removeItem(storageKey);
      } catch {
      }
    }
  };
}
function createHostProfileVaultProvider(hostProfile) {
  const now = (/* @__PURE__ */ new Date()).toISOString();
  const entries = {};
  for (const [k, v] of Object.entries(hostProfile.entries || {})) {
    if (!v || !String(v.value ?? "").trim()) continue;
    const val = String(v.value).trim();
    entries[k] = {
      canonicalKey: k,
      label: v.label || k,
      value: val,
      displayValue: v.displayValue || val,
      isPii: v.isPii,
      updatedAt: now
    };
  }
  return {
    id: "vault:host-account",
    getSnapshot() {
      if (Object.keys(entries).length === 0) return null;
      return {
        ownerLabel: hostProfile.ownerLabel || "\u5F53\u524D\u767B\u5F55\u8D26\u53F7\u8D44\u6599",
        sourceKind: "host_account",
        entries,
        updatedAt: now
      };
    }
  };
}
function createEnrichmentProviderFromSpis(options) {
  return createExternalEnrichmentProvider({
    id: "external:spi-enrichment",
    timeoutMs: options.timeoutMs,
    cacheTtlMs: options.cacheTtlMs,
    async lookup(query, signal) {
      const looksLikeAddress = /(市|区|县|省|路|街|道|号|新城|小区|大厦|园区|广场)/.test(query);
      if (looksLikeAddress && options.address) {
        const addr = await options.address.resolve(query, { signal });
        if (addr && addr.fullAddress) {
          return {
            canonicalName: addr.fullAddress,
            address: addr.fullAddress,
            sourceLabel: addr.providerName || options.address.displayName
          };
        }
      }
      if (options.company) {
        const comp = await options.company.lookup(query, signal);
        if (comp) {
          return {
            canonicalName: comp.officialName,
            address: comp.registeredAddress,
            orgTypeKeywords: comp.companyTypeKeywords,
            rawTypeText: comp.rawTypeText,
            sourceLabel: comp.providerName || options.company.displayName
          };
        }
      }
      if (!looksLikeAddress && options.address) {
        const addr = await options.address.resolve(query, { signal });
        if (addr && addr.fullAddress) {
          return {
            canonicalName: addr.fullAddress,
            address: addr.fullAddress,
            sourceLabel: addr.providerName || options.address.displayName
          };
        }
      }
      return null;
    }
  });
}

// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/providers/prism.ts
var PrismGatewayError = class extends Error {
  constructor(message, opts) {
    super(message);
    this.name = "PrismGatewayError";
    this.status = opts.status;
    this.code = opts.code;
    this.reqId = opts.reqId;
    this.retryAfterSec = opts.retryAfterSec;
    this.retryable = Boolean(opts.retryable);
  }
};
function inferAudioMimeType(audioBase64, explicitMimeType) {
  const direct = String(explicitMimeType || "").trim();
  if (direct) return direct;
  const match = String(audioBase64 || "").trim().match(/^data:([^;,]+)[;,]/i);
  return match ? match[1].trim().toLowerCase() : "audio/webm";
}
function readHeader(headers, name) {
  if (!headers) return void 0;
  const target = name.toLowerCase();
  if (typeof headers.get === "function") {
    const val = headers.get(name) ?? headers.get(target);
    return val === null || val === void 0 ? void 0 : String(val);
  }
  for (const [k, v] of Object.entries(headers)) {
    if (k.toLowerCase() === target && v !== void 0) {
      return Array.isArray(v) ? String(v[0] ?? "") : String(v);
    }
  }
  return void 0;
}
function parseRetryAfterSec(raw) {
  if (!raw) return void 0;
  const trimmed = String(raw).trim();
  if (!trimmed) return void 0;
  const num = Number(trimmed);
  if (Number.isFinite(num) && num >= 0) {
    return Math.min(10, Math.max(0, num));
  }
  const ts = Date.parse(trimmed);
  if (Number.isFinite(ts)) {
    return Math.min(10, Math.max(0, (ts - Date.now()) / 1e3));
  }
  return void 0;
}
function sleepWithSignal(ms, signal) {
  if (ms <= 0) return Promise.resolve();
  if (signal?.aborted) {
    return Promise.reject(new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
  }
  return new Promise((resolve, reject) => {
    const onAbort = () => {
      clearTimeout(timer);
      reject(new Error("\u8BF7\u6C42\u5DF2\u53D6\u6D88"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener?.("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener?.("abort", onAbort, { once: true });
  });
}
function createWxHeaderWrapper(rawHeader) {
  const normalized = {};
  if (rawHeader && typeof rawHeader === "object") {
    for (const [k, v] of Object.entries(rawHeader)) {
      if (v !== void 0 && v !== null) normalized[k.toLowerCase()] = String(v);
    }
  }
  return {
    get(name) {
      return normalized[String(name || "").toLowerCase()] ?? null;
    }
  };
}
function extractPrismHotwordsFromSchema(schema, extraHotwords = [], maxWords = 64) {
  const words = [];
  const seen = /* @__PURE__ */ new Set();
  const addWord = (raw) => {
    const cleaned = String(raw || "").replace(/[（(][^）)]*[）)]/g, "").replace(/[：:？?！!。，,、*]/g, " ").trim();
    if (!cleaned) return;
    for (const part of cleaned.split(/[/|｜\s]+/)) {
      const w = part.trim();
      if (w.length < 2 || w.length > 16) continue;
      if (/^(其他|无|否|是|选填|必填|请输入|请选择)$/.test(w)) continue;
      if (seen.has(w)) continue;
      seen.add(w);
      words.push(w);
    }
  };
  for (const hw of Array.isArray(extraHotwords) ? extraHotwords : []) {
    addWord(hw);
  }
  const groups = Array.isArray(schema?.groups) ? schema.groups : [];
  for (const grp of groups) {
    const items = Array.isArray(grp?.items) ? grp.items : [];
    for (const item of items) {
      if (!item || item.type === "agreement" || item.type === "signature") continue;
      const opts = item.initOptions || item.options || item.props?.options || [];
      if (Array.isArray(opts)) {
        for (const o of opts) {
          addWord(typeof o === "string" ? o : o?.name || o?.label);
        }
      }
      if (typeof item.label === "string" && item.label.length >= 2 && item.label.length <= 8) {
        addWord(item.label);
      }
    }
  }
  return words.slice(0, Math.max(1, maxWords));
}
function resolveDefaultFetch() {
  if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
    return (url, init) => globalThis.fetch(url, init);
  }
  const wxObj = typeof globalThis !== "undefined" ? globalThis.wx : null;
  if (wxObj && typeof wxObj.request === "function") {
    return (url, init) => new Promise((resolve, reject) => {
      const task = wxObj.request({
        url,
        method: init?.method || "POST",
        header: init?.headers || {},
        data: typeof init?.body === "string" ? JSON.parse(init.body) : init?.body,
        dataType: "json",
        success(res) {
          const status = Number(res?.statusCode) || 200;
          resolve({
            ok: status >= 200 && status < 300,
            status,
            headers: createWxHeaderWrapper(res?.header),
            async json() {
              return res?.data ?? {};
            }
          });
        },
        fail(err) {
          reject(new Error(err?.errMsg || "\u5FAE\u4FE1\u5C0F\u7A0B\u5E8F\u7F51\u7EDC\u8BF7\u6C42\u5931\u8D25"));
        }
      });
      if (init?.signal && task && typeof task.abort === "function") {
        init.signal.addEventListener?.("abort", () => task.abort(), { once: true });
      }
    });
  }
  throw new Error("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u7F3A\u5C11 fetch \u6216 wx.request\uFF0C\u8BF7\u901A\u8FC7 fetchImpl \u4F20\u5165 HTTP \u5BA2\u6237\u7AEF");
}
async function fetchPrismJsonWithRetry(opts) {
  const maxRetries = Math.max(0, Math.floor(opts.maxRetries));
  const baseDelayMs = Math.max(0, opts.retryDelayMs);
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const res = await opts.doFetch(opts.url, { ...opts.init, signal: opts.signal });
    const data = await res.json().catch(() => ({}));
    const retryAfterSec = parseRetryAfterSec(readHeader(res.headers, "retry-after"));
    const isBusyStatus = res.status === 429 || res.status === 503;
    if (opts.partialDegradeOnBusy && isBusyStatus) {
      return { ok: true, text: "", isFinal: false, busy: true };
    }
    if (res.ok && data?.ok !== false) {
      return data && typeof data === "object" ? data : {};
    }
    const code = typeof data?.code === "string" ? data.code : void 0;
    const reqId = typeof data?.reqId === "string" ? data.reqId : void 0;
    const retryable = isBusyStatus;
    if (retryable && attempt < maxRetries) {
      const delayMs = retryAfterSec !== void 0 ? Math.min(1e4, Math.round(retryAfterSec * 1e3)) : Math.min(1e4, baseDelayMs * Math.pow(2, attempt));
      await sleepWithSignal(delayMs, opts.signal);
      continue;
    }
    const baseMsg = data?.error || data?.message || `${opts.serviceLabel} (${res.status})`;
    const suffixParts = [code ? `code=${code}` : "", reqId ? `reqId=${reqId}` : ""].filter(Boolean);
    const fullMsg = suffixParts.length > 0 ? `${baseMsg} [${suffixParts.join(", ")}]` : String(baseMsg);
    throw new PrismGatewayError(fullMsg, {
      status: res.status,
      code,
      reqId,
      retryAfterSec,
      retryable
    });
  }
  throw new PrismGatewayError(`${opts.serviceLabel} (503)`, { status: 503, retryable: true });
}
function createPrismSpeechProvider(options) {
  const endpoint = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!endpoint) throw new Error("createPrismSpeechProvider requires `baseUrl`.");
  const apiKey = String(options.apiKey || "").trim();
  const doFetch = options.fetchImpl || resolveDefaultFetch();
  const maxRetries = typeof options.maxRetries === "number" ? options.maxRetries : 2;
  const retryDelayMs = typeof options.retryDelayMs === "number" ? options.retryDelayMs : 500;
  let activeHotwords = extractPrismHotwordsFromSchema(options.schema, options.hotwords || []);
  const buildHeaders = () => {
    const headers = { "Content-Type": "application/json" };
    if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
    return headers;
  };
  return {
    id: "prism-inference:speech",
    displayName: "Prism \u79C1\u6709\u9AD8\u7CBE\u5EA6\u8BED\u97F3\uFF08\u8868\u5355\u70ED\u8BCD\u589E\u5F3A\uFF09",
    setFormSchema(nextSchema, extraHotwords = []) {
      activeHotwords = extractPrismHotwordsFromSchema(nextSchema, extraHotwords);
      return activeHotwords.slice();
    },
    getHotwords() {
      return activeHotwords.slice();
    },
    async checkReady(signal) {
      const headers = {};
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const res = await doFetch(`${endpoint}/v1/ready`, {
        method: "GET",
        headers,
        signal
      });
      const detail = await res.json().catch(() => void 0);
      return {
        ready: res.ok && detail?.ok !== false,
        status: res.status,
        ...detail && typeof detail === "object" ? { detail } : {}
      };
    },
    async fetchHotwordsFromSchema(schema, extraHotwords = [], signal) {
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/hotwords/from-schema`,
        init: {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify({
            schema: schema || { groups: [] },
            extraHotwords: Array.isArray(extraHotwords) ? extraHotwords : []
          })
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism \u70ED\u8BCD\u63D0\u70BC\u670D\u52A1\u8C03\u7528\u5931\u8D25"
      });
      const next = Array.isArray(data.hotwords) ? data.hotwords.map((w) => String(w || "").trim()).filter(Boolean) : extractPrismHotwordsFromSchema(schema, extraHotwords);
      activeHotwords = next.slice(0, 64);
      return activeHotwords.slice();
    },
    async transcribe(input, signal) {
      const isPartial = Boolean(input.partial);
      const hotwords = Array.isArray(input.hotwords) ? input.hotwords : activeHotwords;
      const payload = {
        audioBase64: input.audioBase64,
        mimeType: inferAudioMimeType(input.audioBase64, input.mimeType),
        partial: isPartial,
        language: input.language || "zh",
        hotwords
      };
      if (input.schema) payload.schema = input.schema;
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/asr/transcribe`,
        init: {
          method: "POST",
          headers: buildHeaders(),
          body: JSON.stringify(payload)
        },
        maxRetries: isPartial ? 0 : maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism \u8BED\u97F3\u670D\u52A1\u8C03\u7528\u5931\u8D25",
        partialDegradeOnBusy: isPartial
      });
      return {
        text: String(data.text || ""),
        isFinal: data.isFinal !== false,
        ...data.busy ? { busy: true } : {},
        elapsedMs: typeof data.elapsedMs === "number" ? data.elapsedMs : void 0,
        durationSec: typeof data.durationSec === "number" ? data.durationSec : void 0,
        ...typeof data.reqId === "string" ? { reqId: data.reqId } : {},
        ...typeof data.rawText === "string" ? { rawText: data.rawText } : {},
        ...Array.isArray(data.corrections) ? { corrections: data.corrections } : {},
        ...typeof data.backend === "string" ? { backend: data.backend } : {},
        ...typeof data.hotwordsApplied === "number" ? { hotwordsApplied: data.hotwordsApplied } : {}
      };
    }
  };
}
function createPrismOcrProvider(options) {
  const endpoint = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!endpoint) throw new Error("createPrismOcrProvider requires `baseUrl`.");
  const apiKey = String(options.apiKey || "").trim();
  const doFetch = options.fetchImpl || resolveDefaultFetch();
  const maxRetries = typeof options.maxRetries === "number" ? options.maxRetries : 1;
  const retryDelayMs = typeof options.retryDelayMs === "number" ? options.retryDelayMs : 500;
  return {
    id: "prism-inference:ocr",
    displayName: "Prism \u79C1\u6709\u8BC1\u4EF6\u8BC6\u522B",
    async recognize(input, signal) {
      const headers = { "Content-Type": "application/json" };
      if (apiKey) headers.Authorization = `Bearer ${apiKey}`;
      const data = await fetchPrismJsonWithRetry({
        doFetch,
        url: `${endpoint}/v1/ocr/recognize`,
        init: {
          method: "POST",
          headers,
          body: JSON.stringify(input)
        },
        maxRetries,
        retryDelayMs,
        signal,
        serviceLabel: "Prism OCR \u670D\u52A1\u8C03\u7528\u5931\u8D25"
      });
      return data;
    }
  };
}
export {
  BROWSER_VAULT_STORAGE_KEY,
  PrismGatewayError,
  createBrowserLocalVaultProvider,
  createEnrichmentProviderFromSpis,
  createHostProfileVaultProvider,
  createPrismOcrProvider,
  createPrismSpeechProvider,
  extractPrismHotwordsFromSchema
};

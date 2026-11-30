// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/icons.ts
function getRightIcon(type) {
  switch (type) {
    case "select":
    case "cascader":
      return "arrow";
    case "address":
    case "address5":
    case "addressPinyin":
      return "location";
    case "search":
      return "search";
    default:
      return null;
  }
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/helpers.ts
function shouldHideLabel(item) {
  return item.type === "task" || item.type === "agreement" || !item.label;
}
function filterVisibleItems(items, fields) {
  return items.filter((item) => {
    const field = fields[item.key];
    return !field || field.visible;
  });
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/resolve.ts
import { isKnownTaskType } from "@agentprismform/render-task";
var AI_CARD_EXCLUDE_KEYS = [/contract/i];
function shouldExclude(item) {
  if (item.type === "agreement") return true;
  if (isKnownTaskType(item.key)) return true;
  if (AI_CARD_EXCLUDE_KEYS.some((p) => p.test(item.key))) return true;
  return false;
}
function resolveItemConfig(item, fieldState) {
  return {
    key: item.key,
    type: item.type,
    label: item.label || item.key,
    required: item.required === true,
    placeholder: item.placeholder || "",
    disabled: fieldState?.disabled === true,
    visible: fieldState?.visible !== false,
    rightIcon: getRightIcon(item.type),
    hideLabel: shouldHideLabel(item),
    raw: item
  };
}
function resolveSchema(schema, fieldStates, options) {
  const filter = options?.excludeTaskAndAgreement !== false;
  return schema.groups.map((group) => ({
    key: group.key,
    title: group.title,
    items: group.items.filter((item) => !filter || !shouldExclude(item)).map((item) => resolveItemConfig(item, fieldStates?.[item.key]))
  }));
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/composable.ts
function createFormRenderState(schema, fieldStates, options) {
  const state = {
    groups: resolveSchema(schema, fieldStates, options)
  };
  let lastResolvedFields = fieldStates;
  return {
    ...state,
    update(fs) {
      if (fs && lastResolvedFields) {
        const prevKeys = Object.keys(lastResolvedFields);
        const nextKeys = Object.keys(fs);
        if (prevKeys.length === nextKeys.length) {
          let hasLayoutChange = false;
          for (const key of nextKeys) {
            const prev = lastResolvedFields[key];
            const next = fs[key];
            if (prev?.visible !== next?.visible || prev?.disabled !== next?.disabled) {
              hasLayoutChange = true;
              break;
            }
          }
          if (!hasLayoutChange) {
            return;
          }
        }
      }
      lastResolvedFields = fs;
      state.groups = resolveSchema(schema, fs, options);
    }
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/adapter.ts
function questionsToInitData(items, schema) {
  const itemMap = /* @__PURE__ */ new Map();
  for (const group of schema.groups) {
    for (const item of group.items) {
      itemMap.set(item.key, {
        initOptions: item.initOptions,
        type: item.type
      });
    }
  }
  const initData = {};
  const extraJsonMap = {};
  for (const q of items) {
    if (!q.answered || q.answer === void 0 || q.answer === null || q.answer === "") {
      continue;
    }
    const schemaItem = itemMap.get(q.item_key);
    const answer = q.answer;
    if (q.answer_extra_json) {
      try {
        extraJsonMap[q.item_key] = JSON.parse(q.answer_extra_json);
      } catch {
      }
    }
    if (schemaItem && /^address/.test(schemaItem.type) && q.answer_extra_json) {
      try {
        const extra = JSON.parse(q.answer_extra_json);
        const result = [];
        if (extra.province_code && extra.province_name) {
          result.push({ adcode: extra.province_code, name: extra.province_name });
        }
        if (extra.city_code && extra.city_name) {
          result.push({ adcode: extra.city_code, name: extra.city_name });
        }
        if (extra.district_code && extra.district_name) {
          result.push({ adcode: extra.district_code, name: extra.district_name });
        }
        initData[q.item_key] = result.length > 0 ? result : answer;
      } catch {
        initData[q.item_key] = answer;
      }
    } else if (schemaItem?.initOptions && (schemaItem.type === "select" || schemaItem.type === "cascader")) {
      initData[q.item_key] = resolveSelectValue(answer, schemaItem.initOptions, q.options);
    } else {
      initData[q.item_key] = answer;
    }
  }
  return { initData, extraJsonMap };
}
function resolveSelectValue(answer, initOptions, rawOptionsJson) {
  if (typeof answer === "string") {
    try {
      const parsed = JSON.parse(answer);
      if (parsed && typeof parsed === "object" && parsed.code) {
        return parsed;
      }
    } catch {
    }
    let options = initOptions;
    if (rawOptionsJson) {
      try {
        options = JSON.parse(rawOptionsJson);
      } catch {
      }
    }
    const found = options.find((o) => o.code === answer);
    if (found) return found;
  }
  if (typeof answer === "object" && answer !== null && answer.code) {
    return answer;
  }
  return answer;
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/constants.ts
var FORM_MAX_WIDTH = 375;
var LABEL_WIDTH = 88;
var ITEM_GAP = 8;
var ITEM_PADDING_Y = 8;
var ITEM_PADDING_X = 20;
var ITEM_MIN_HEIGHT = 38;
var GROUP_MARGIN_Y = 8;
var GROUP_MARGIN_X = 12;
var GROUP_RADIUS = 12;
var FONT_SIZE_TITLE = 15;
var FONT_SIZE_GROUP = 13;
var FONT_SIZE_LABEL = 13;
var FONT_SIZE_VALUE = 13;
var FONT_SIZE_ICON = 14;
var FONT_SIZE_ERROR = 12;
var LINE_HEIGHT = 20;
var COLOR_BG_START = "#E8F4FD";
var COLOR_BG_END = "#F5FAFF";
var COLOR_CARD_BG = "#fff";
var COLOR_LABEL = "#333";
var COLOR_VALUE = "#333";
var COLOR_PLACEHOLDER = "#bfbfbf";
var COLOR_ERROR = "#e74c3c";
var COLOR_DIVIDER = "#EEEEEE";
var COLOR_ICON = "#bbb";
var COLOR_PRIMARY = "#1890ff";
var COLOR_GROUP_TITLE = "#666";

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/theme.ts
var defaultFormTheme = {
  container: {
    maxWidth: FORM_MAX_WIDTH,
    background: `linear-gradient(180deg, ${COLOR_BG_START} 0%, ${COLOR_BG_END} 100%)`
  },
  group: {
    marginY: GROUP_MARGIN_Y,
    marginX: GROUP_MARGIN_X,
    radius: GROUP_RADIUS,
    title: {
      fontSize: FONT_SIZE_GROUP,
      color: COLOR_GROUP_TITLE
    }
  },
  label: {
    position: "left",
    width: LABEL_WIDTH,
    fontSize: FONT_SIZE_LABEL,
    color: COLOR_LABEL,
    requiredColor: COLOR_ERROR
  },
  control: {
    height: 32,
    radius: 4,
    borderColor: "#d9d9d9",
    fontSize: FONT_SIZE_VALUE,
    color: COLOR_VALUE,
    placeholderColor: COLOR_PLACEHOLDER,
    disabledBg: "#f5f5f5",
    disabledColor: "#999"
  },
  spacing: {
    itemGap: ITEM_GAP,
    itemPaddingY: ITEM_PADDING_Y,
    itemPaddingX: ITEM_PADDING_X,
    itemMinHeight: ITEM_MIN_HEIGHT
  },
  colors: {
    primary: COLOR_PRIMARY,
    error: COLOR_ERROR,
    errorBg: "#FFF2F0",
    success: "#52c41a",
    containerBg: "#f5f5f5",
    cardBg: COLOR_CARD_BG,
    divider: COLOR_DIVIDER,
    icon: COLOR_ICON
  }
};
var tdesignMobileTheme = {
  container: {
    maxWidth: FORM_MAX_WIDTH,
    background: "#F3F3F3"
  },
  group: {
    marginY: 8,
    marginX: 12,
    radius: 9,
    title: {
      fontSize: 14,
      color: "rgba(0, 0, 0, 0.6)"
    }
  },
  label: {
    position: "left",
    width: 96,
    fontSize: 16,
    color: "rgba(0, 0, 0, 0.9)",
    requiredColor: "#D54941"
  },
  control: {
    height: 24,
    radius: 6,
    borderColor: "#E7E7E7",
    fontSize: 16,
    color: "rgba(0, 0, 0, 0.9)",
    placeholderColor: "rgba(0, 0, 0, 0.4)",
    disabledBg: "transparent",
    disabledColor: "rgba(0, 0, 0, 0.26)"
  },
  spacing: {
    itemGap: 8,
    itemPaddingY: 16,
    itemPaddingX: 16,
    itemMinHeight: 56
  },
  colors: {
    primary: "#0052D9",
    error: "#D54941",
    errorBg: "transparent",
    success: "#2BA471",
    containerBg: "#F3F3F3",
    cardBg: "#FFFFFF",
    divider: "#E7E7E7",
    icon: "rgba(0, 0, 0, 0.4)"
  }
};
var bankRedTheme = {
  ...tdesignMobileTheme,
  colors: {
    ...tdesignMobileTheme.colors,
    primary: "#C41E3A",
    error: "#D54941"
  },
  label: {
    ...tdesignMobileTheme.label,
    requiredColor: "#D54941"
  }
};
var govDarkTheme = {
  ...tdesignMobileTheme,
  colors: {
    ...tdesignMobileTheme.colors,
    primary: "#1A365D",
    error: "#C53030"
  },
  label: {
    ...tdesignMobileTheme.label,
    requiredColor: "#C53030"
  }
};
function parseHexRgb(color) {
  const m = color.trim().match(/^#([0-9a-f]{3}|[0-9a-f]{6})$/i);
  if (!m) return null;
  const hex = m[1].length === 3 ? m[1].split("").map((c) => c + c).join("") : m[1];
  return [
    parseInt(hex.slice(0, 2), 16),
    parseInt(hex.slice(2, 4), 16),
    parseInt(hex.slice(4, 6), 16)
  ];
}
function mixRgb(a, b, weightB) {
  const wA = 1 - weightB;
  const toHex = (n) => Math.round(n).toString(16).padStart(2, "0");
  return `#${toHex(a[0] * wA + b[0] * weightB)}${toHex(a[1] * wA + b[1] * weightB)}${toHex(a[2] * wA + b[2] * weightB)}`;
}
function deriveBrandScale(primary) {
  const rgb = parseHexRgb(primary);
  if (!rgb) {
    return {
      light: `color-mix(in srgb, ${primary} 10%, #ffffff)`,
      active: `color-mix(in srgb, ${primary} 80%, #000000)`,
      disabled: `color-mix(in srgb, ${primary} 35%, #ffffff)`
    };
  }
  return {
    light: mixRgb(rgb, [255, 255, 255], 0.9),
    active: mixRgb(rgb, [0, 0, 0], 0.2),
    disabled: mixRgb(rgb, [255, 255, 255], 0.65)
  };
}
function themeToCssVars(theme) {
  const px = (v) => `${v}px`;
  const brand = deriveBrandScale(theme.colors.primary);
  return {
    "--fs-container-max-width": px(theme.container.maxWidth),
    "--fs-container-bg": theme.container.background,
    "--fs-group-margin-y": px(theme.group.marginY),
    "--fs-group-margin-x": px(theme.group.marginX),
    "--fs-group-radius": px(theme.group.radius),
    "--fs-group-title-font-size": px(theme.group.title.fontSize),
    "--fs-group-title-color": theme.group.title.color,
    "--fs-label-position": theme.label.position,
    "--fs-label-width": px(theme.label.width),
    "--fs-label-font-size": px(theme.label.fontSize),
    "--fs-label-color": theme.label.color,
    "--fs-label-required-color": theme.label.requiredColor,
    "--fs-control-height": px(theme.control.height),
    "--fs-control-radius": px(theme.control.radius),
    "--fs-control-border-color": theme.control.borderColor,
    "--fs-control-font-size": px(theme.control.fontSize),
    "--fs-control-color": theme.control.color,
    "--fs-control-placeholder-color": theme.control.placeholderColor,
    "--fs-control-disabled-bg": theme.control.disabledBg,
    "--fs-control-disabled-color": theme.control.disabledColor,
    "--fs-spacing-item-gap": px(theme.spacing.itemGap),
    "--fs-spacing-item-padding-y": px(theme.spacing.itemPaddingY),
    "--fs-spacing-item-padding-x": px(theme.spacing.itemPaddingX),
    "--fs-spacing-item-min-height": px(theme.spacing.itemMinHeight),
    "--fs-color-primary": theme.colors.primary,
    "--fs-color-error": theme.colors.error,
    "--fs-color-error-bg": theme.colors.errorBg,
    "--fs-color-success": theme.colors.success,
    "--fs-color-container-bg": theme.colors.containerBg,
    "--fs-color-card-bg": theme.colors.cardBg,
    "--fs-color-divider": theme.colors.divider,
    "--fs-color-icon": theme.colors.icon,
    "--td-brand-color": theme.colors.primary,
    "--td-brand-color-light": brand.light,
    "--td-brand-color-active": brand.active,
    "--td-brand-color-disabled": brand.disabled,
    "--td-error-color": theme.colors.error,
    "--td-warning-color": "#ED7B2F",
    "--td-success-color": theme.colors.success,
    "--td-text-color-primary": theme.control.color,
    "--td-text-color-secondary": "rgba(0, 0, 0, 0.6)",
    "--td-text-color-placeholder": theme.control.placeholderColor,
    "--td-text-color-disabled": theme.control.disabledColor,
    "--td-bg-color-page": theme.colors.containerBg,
    "--td-bg-color-container": theme.colors.cardBg,
    "--td-component-stroke": theme.colors.divider,
    "--td-font-size-body-large": "16px",
    "--td-font-size-body-small": "12px",
    "--td-radius-default": px(theme.control.radius),
    "--td-radius-large": px(theme.group.radius)
  };
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/layout.ts
function resolveLabelPosition(itemPosition, themePosition) {
  if (itemPosition === "top" || itemPosition === "left") return itemPosition;
  if (themePosition === "top" || themePosition === "left") return themePosition;
  return "left";
}
var LAYOUT_DENSITY = {
  compact: {
    itemPaddingY: 4,
    itemPaddingX: 16,
    itemMinHeight: 32,
    itemGap: 4,
    controlHeight: 28
  },
  comfortable: {
    itemPaddingY: 14,
    itemPaddingX: 20,
    itemMinHeight: 52,
    itemGap: 12,
    controlHeight: 40
  }
};
function withLayoutDensity(theme, density) {
  const d = LAYOUT_DENSITY[density];
  return {
    ...theme,
    spacing: {
      ...theme.spacing,
      itemGap: d.itemGap,
      itemPaddingY: d.itemPaddingY,
      itemPaddingX: d.itemPaddingX,
      itemMinHeight: d.itemMinHeight
    },
    control: {
      ...theme.control,
      height: d.controlHeight
    }
  };
}
function inferLayoutDensity(theme) {
  const y = theme.spacing?.itemPaddingY;
  if (y === LAYOUT_DENSITY.compact.itemPaddingY) return "compact";
  if (y === LAYOUT_DENSITY.comfortable.itemPaddingY) return "comfortable";
  return "custom";
}

// output/oss-release/agentprismform-2.0.0-stage/packages/render/src/fetchHostHandlers.ts
function appendQuery(baseUrl, params) {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== void 0 && v !== null && String(v) !== ""
  );
  if (!entries.length) return baseUrl;
  const sep = baseUrl.includes("?") ? "&" : "?";
  return baseUrl + sep + entries.map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(String(v))}`).join("&");
}
async function resolveHeaders(headers) {
  if (!headers) return {};
  if (typeof headers === "function") return await headers() || {};
  return { ...headers };
}
function normalizeOptionsList(raw) {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.items) ? raw.items : Array.isArray(raw?.options) ? raw.options : [];
  return list.map((entry) => {
    if (typeof entry === "string" || typeof entry === "number") {
      return { code: entry, name: String(entry) };
    }
    if (!entry || typeof entry !== "object") return null;
    const code = entry.code ?? entry.value ?? entry.id ?? entry.key;
    const name = entry.name ?? entry.label ?? entry.title ?? (code !== void 0 ? String(code) : "");
    if (code === void 0 && !name) return null;
    return { code: code ?? name, name: String(name || code) };
  }).filter(Boolean);
}
function normalizeAddressList(raw) {
  const list = Array.isArray(raw) ? raw : Array.isArray(raw?.data) ? raw.data : Array.isArray(raw?.items) ? raw.items : [];
  return list.map((entry) => {
    if (!entry || typeof entry !== "object") return null;
    const value = String(entry.value ?? entry.adcode ?? entry.code ?? entry.id ?? "");
    const label = String(entry.label ?? entry.name ?? entry.title ?? value);
    if (!value && !label) return null;
    const children = entry.children === true || entry.hasChildren === true ? true : Array.isArray(entry.children) ? normalizeAddressList(entry.children) : void 0;
    return { label, value, ...children !== void 0 ? { children } : {} };
  }).filter(Boolean);
}
function createFetchHostHandlers(options = {}) {
  const getFetch = () => {
    const fn = options.fetchImpl || (typeof globalThis.fetch === "function" ? globalThis.fetch : void 0);
    if (!fn) throw new Error("fetch is not available in this environment; pass options.fetchImpl");
    return fn;
  };
  const handlers = {};
  if (options.smsUrl) {
    const smsUrl = options.smsUrl;
    handlers.sendVerifyCode = async ({ item, mobile }) => {
      const hdrs = await resolveHeaders(options.headers);
      const res = await getFetch()(smsUrl, {
        method: "POST",
        credentials: options.credentials,
        headers: { "Content-Type": "application/json", ...hdrs },
        body: JSON.stringify({ mobile: mobile || "", fieldKey: item?.key || "" })
      });
      if (!res.ok) throw new Error(`SMS request failed (HTTP ${res.status})`);
    };
  }
  if (options.uploadUrl) {
    const uploadUrl = options.uploadUrl;
    const fieldName = options.uploadFieldName || "file";
    handlers.uploadFile = async (file, { item }) => {
      const hdrs = await resolveHeaders(options.headers);
      const FormDataCtor = globalThis.FormData;
      const BlobCtor = globalThis.Blob;
      const formData = new FormDataCtor();
      if (BlobCtor && file?.raw instanceof BlobCtor) {
        formData.append(fieldName, file.raw, file.name || "upload");
      } else if (file?.raw !== void 0) {
        formData.append(fieldName, file.raw);
      }
      if (item?.key) formData.append("fieldKey", String(item.key));
      const res = await getFetch()(uploadUrl, {
        method: "POST",
        credentials: options.credentials,
        headers: hdrs,
        body: formData
      });
      if (!res.ok) throw new Error(`Upload failed (HTTP ${res.status})`);
      const json = await res.json();
      if (options.parseUploadResponse) {
        return options.parseUploadResponse(json, file);
      }
      const url = json?.url || json?.data?.url;
      const name = json?.name || json?.data?.name || file?.name;
      if (!url) throw new Error('Upload response missing "url"');
      return { url: String(url), ...name ? { name: String(name) } : {} };
    };
  }
  if (options.searchUrl) {
    const searchUrl = options.searchUrl;
    handlers.searchSuggest = async (query, { item }) => {
      const hdrs = await resolveHeaders(options.headers);
      const url = appendQuery(searchUrl, { q: query, key: item?.key });
      const res = await getFetch()(url, {
        method: "GET",
        credentials: options.credentials,
        headers: hdrs
      });
      if (!res.ok) throw new Error(`Search failed (HTTP ${res.status})`);
      return normalizeOptionsList(await res.json());
    };
  }
  if (options.addressUrl) {
    const addressUrl = options.addressUrl;
    handlers.loadAddressChildren = async (parent, ctx) => {
      const hdrs = await resolveHeaders(options.headers);
      const url = appendQuery(ctx?.url || addressUrl, {
        parent: parent?.value !== void 0 ? String(parent.value) : "",
        level: ctx?.level ?? 0,
        key: ctx?.item?.key
      });
      const res = await getFetch()(url, {
        method: "GET",
        credentials: options.credentials,
        headers: hdrs
      });
      if (!res.ok) throw new Error(`Address load failed (HTTP ${res.status})`);
      return normalizeAddressList(await res.json());
    };
  }
  if (options.selectOptionsUrl) {
    const selectOptionsUrl = options.selectOptionsUrl;
    handlers.loadSelectOptions = async ({ item }) => {
      const hdrs = await resolveHeaders(options.headers);
      const url = appendQuery(selectOptionsUrl, { key: item?.key });
      const res = await getFetch()(url, {
        method: "GET",
        credentials: options.credentials,
        headers: hdrs
      });
      if (!res.ok) throw new Error(`Options load failed (HTTP ${res.status})`);
      return normalizeOptionsList(await res.json());
    };
  }
  if (options.launchTask) {
    handlers.launchTask = options.launchTask;
  }
  return handlers;
}
export {
  COLOR_BG_END,
  COLOR_BG_START,
  COLOR_CARD_BG,
  COLOR_DIVIDER,
  COLOR_ERROR,
  COLOR_GROUP_TITLE,
  COLOR_ICON,
  COLOR_LABEL,
  COLOR_PLACEHOLDER,
  COLOR_PRIMARY,
  COLOR_VALUE,
  FONT_SIZE_ERROR,
  FONT_SIZE_GROUP,
  FONT_SIZE_ICON,
  FONT_SIZE_LABEL,
  FONT_SIZE_TITLE,
  FONT_SIZE_VALUE,
  FORM_MAX_WIDTH,
  GROUP_MARGIN_X,
  GROUP_MARGIN_Y,
  GROUP_RADIUS,
  ITEM_GAP,
  ITEM_MIN_HEIGHT,
  ITEM_PADDING_X,
  ITEM_PADDING_Y,
  LABEL_WIDTH,
  LAYOUT_DENSITY,
  LINE_HEIGHT,
  bankRedTheme,
  createFetchHostHandlers,
  createFormRenderState,
  defaultFormTheme,
  filterVisibleItems,
  getRightIcon,
  govDarkTheme,
  inferLayoutDensity,
  questionsToInitData,
  resolveItemConfig,
  resolveLabelPosition,
  resolveSchema,
  shouldHideLabel,
  tdesignMobileTheme,
  themeToCssVars,
  withLayoutDensity
};

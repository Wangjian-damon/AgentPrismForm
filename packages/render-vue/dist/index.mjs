import { defineComponent as L, ref as D, watch as G, computed as C, openBlock as s, createElementBlock as r, createCommentVNode as I, createElementVNode as l, normalizeClass as R, toDisplayString as A, createVNode as X, Transition as Q, withCtx as Z, withModifiers as W, Fragment as B, renderList as U, createBlock as J, Teleport as re, normalizeStyle as oe, createTextVNode as Y, withDirectives as ce, vModelText as ue, useCssVars as de, nextTick as ve, resolveDynamicComponent as ee, inject as q, onBeforeUnmount as fe, unref as te, provide as z, renderSlot as me, reactive as pe, getCurrentInstance as he, onUnmounted as ge } from "vue";
import { FORM_UI_HOST_HANDLERS_KEY as ae } from "@agentprismform/render-ui";
import { resolveLabelPosition as ye, createFormRenderState as ke } from "@agentprismform/render";
import { completeTask as K, getTaskHandlers as be, classifyTask as Ce, resolveTaskByKey as se } from "@agentprismform/render-task";
import { setTaskHandlers as ba } from "@agentprismform/render-task";
const _e = { class: "ctrl-input-wrapper" }, $e = ["value", "placeholder", "disabled", "maxlength"], Te = ["type", "value", "placeholder", "disabled", "maxlength"], we = /* @__PURE__ */ L({
  __name: "InputControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var g;
    const e = t, y = n, u = D(((g = e.field) == null ? void 0 : g.value) || "");
    G(() => {
      var a;
      return (a = e.field) == null ? void 0 : a.value;
    }, (a) => {
      u.value = a || "";
    });
    const m = C(() => e.item.type === "textarea");
    function p(a) {
      const o = a.target;
      u.value = o.value;
    }
    function f(a) {
      var h;
      const i = ((h = a.target.value) == null ? void 0 : h.trim()) || "";
      u.value = i, y("change", { value: i, eventType: "inputBlur" });
    }
    return (a, o) => {
      var i, h, V, v, b;
      return s(), r("div", _e, [
        m.value ? (s(), r("textarea", {
          key: 0,
          class: "ctrl-input ctrl-textarea",
          value: u.value,
          placeholder: t.item.placeholder || "请输入",
          disabled: (i = t.field) == null ? void 0 : i.disabled,
          maxlength: (h = t.item.props) == null ? void 0 : h.maxlength,
          rows: "3",
          onInput: p,
          onBlur: f
        }, null, 40, $e)) : (s(), r("input", {
          key: 1,
          class: "ctrl-input",
          type: t.item.type === "number" ? "number" : t.item.type === "phone" ? "tel" : "text",
          value: u.value,
          placeholder: t.item.placeholder || "请输入",
          disabled: (V = t.field) == null ? void 0 : V.disabled,
          maxlength: (v = t.item.props) == null ? void 0 : v.maxlength,
          onInput: p,
          onBlur: f
        }, null, 40, Te)),
        (b = t.item.props) != null && b.guideText ? (s(), r("span", {
          key: 2,
          class: "ctrl-guide",
          onClick: o[0] || (o[0] = (w) => y("change", { eventType: "guideClick" }))
        }, "查看示例")) : I("v-if", !0)
      ]);
    };
  }
}), N = (t, n) => {
  const e = t.__vccOpts || t;
  for (const [y, u] of n)
    e[y] = u;
  return e;
}, xe = /* @__PURE__ */ N(we, [["__scopeId", "data-v-c8af62aa"]]), Se = { class: "ctrl-select" }, Ie = { class: "panel-header" }, Ae = { class: "panel-title" }, Ve = {
  class: "panel-body",
  role: "listbox"
}, Fe = ["aria-selected", "onClick"], De = { class: "option-text" }, Me = /* @__PURE__ */ L({
  __name: "SelectControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = D(!1), m = C(() => {
      var V, v;
      const i = ((V = e.item) == null ? void 0 : V.initOptions) || [], h = (v = e.field) == null ? void 0 : v.value;
      return h ? i.map((b) => {
        var w;
        return {
          ...b,
          _selected: ((w = e.item.props) == null ? void 0 : w.isSingle) !== !1 ? (h == null ? void 0 : h.code) === b.code : Array.isArray(h) ? h.some((P) => P.code === b.code) : h === b.code
        };
      }) : i;
    }), p = C(() => {
      var h, V;
      const i = (h = e.field) == null ? void 0 : h.value;
      return i ? typeof i == "object" && i.name ? i.name : (V = e.field) != null && V.showValue ? e.field.showValue : String(i) : "";
    }), f = C(() => {
      var i;
      return ((i = e.item.props) == null ? void 0 : i.dialogTitle) || "请选择";
    });
    function g() {
      var i;
      (i = e.field) != null && i.disabled || (u.value = !0);
    }
    function a() {
      u.value = !1;
    }
    function o(i) {
      var V;
      ((V = e.item.props) == null ? void 0 : V.isSingle) !== !1 && (y("change", { value: { code: i.code, name: i.name }, eventType: "pickChange" }), u.value = !1);
    }
    return (i, h) => {
      var V;
      return s(), r("div", Se, [
        I(" 触发器 "),
        l(
          "div",
          {
            class: R(["select-trigger", { disabled: (V = t.field) == null ? void 0 : V.disabled, placeholder: !p.value }]),
            onClick: g
          },
          [
            l(
              "span",
              null,
              A(p.value || t.item.placeholder || "请选择"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        I(" 遮罩 + 底部弹窗 "),
        X(Q, { name: "panel" }, {
          default: Z(() => [
            u.value ? (s(), r("div", {
              key: 0,
              class: "select-overlay",
              onClick: a
            }, [
              l("div", {
                class: "select-panel",
                role: "dialog",
                "aria-label": "选择选项",
                onClick: h[0] || (h[0] = W(() => {
                }, ["stop"]))
              }, [
                I(" 头部 "),
                l("div", Ie, [
                  l(
                    "span",
                    Ae,
                    A(f.value),
                    1
                    /* TEXT */
                  ),
                  l("button", {
                    class: "panel-close",
                    onClick: a,
                    "aria-label": "关闭"
                  }, "×")
                ]),
                I(" 选项列表 "),
                l("div", Ve, [
                  (s(!0), r(
                    B,
                    null,
                    U(m.value, (v) => (s(), r("div", {
                      key: v.code,
                      class: R(["option-card", { "option-selected": v._selected }]),
                      role: "option",
                      "aria-selected": v._selected,
                      onClick: (b) => o(v)
                    }, [
                      l(
                        "span",
                        De,
                        A(v.name),
                        1
                        /* TEXT */
                      ),
                      l(
                        "span",
                        {
                          class: R(["option-btn", { "option-btn-selected": v._selected }])
                        },
                        A(v._selected ? "✓ 已选" : "选择"),
                        3
                        /* TEXT, CLASS */
                      )
                    ], 10, Fe))),
                    128
                    /* KEYED_FRAGMENT */
                  ))
                ]),
                I(" iOS 安全区占位 "),
                h[1] || (h[1] = l(
                  "div",
                  { class: "safe-area-bottom" },
                  null,
                  -1
                  /* CACHED */
                ))
              ])
            ])) : I("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), Pe = /* @__PURE__ */ N(Me, [["__scopeId", "data-v-352c2c2f"]]), Oe = { class: "ctrl-cascader" }, je = ["aria-label"], Re = { class: "panel-header" }, Le = { class: "panel-title" }, Ne = {
  key: 0,
  class: "panel-path"
}, Be = {
  class: "panel-body",
  role: "listbox"
}, Ee = ["onClick"], Ue = { class: "option-text" }, He = {
  key: 0,
  class: "option-arrow"
}, Ke = {
  key: 0,
  class: "option-empty"
}, Ge = /* @__PURE__ */ L({
  __name: "CascaderControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = D(!1), m = D([]), p = C(() => {
      var v;
      return ((v = e.item) == null ? void 0 : v.initOptions) || [];
    }), f = C(() => {
      var v;
      return m.value.length === 0 ? p.value : ((v = m.value[m.value.length - 1]) == null ? void 0 : v.child) || [];
    }), g = C(() => {
      var b, w;
      const v = (b = e.field) == null ? void 0 : b.value;
      if (!v) return "";
      if (typeof v == "object" && v !== null) {
        if (Array.isArray(v.pathNames)) return v.pathNames.join(" / ");
        if (v.name) return String(v.name);
        if (v.showValue) return String(v.showValue);
      }
      return (w = e.field) != null && w.showValue ? String(e.field.showValue) : String(v);
    }), a = C(() => {
      var v;
      return ((v = e.item.props) == null ? void 0 : v.dialogTitle) || e.item.label || "请选择";
    });
    function o() {
      var v;
      (v = e.field) != null && v.disabled || (m.value = [], u.value = !0);
    }
    function i() {
      u.value = !1;
    }
    function h(v) {
      const b = [...m.value, v];
      if (v.child && v.child.length > 0) {
        m.value = b;
        return;
      }
      y("change", {
        value: {
          code: v.code,
          name: v.name,
          pathCodes: b.map((w) => w.code),
          pathNames: b.map((w) => w.name)
        },
        eventType: "pickChange"
      }), u.value = !1;
    }
    function V() {
      m.value = m.value.slice(0, -1);
    }
    return (v, b) => {
      var w;
      return s(), r("div", Oe, [
        l(
          "div",
          {
            class: R(["cascader-trigger", { disabled: (w = t.field) == null ? void 0 : w.disabled, placeholder: !g.value }]),
            onClick: o
          },
          [
            l(
              "span",
              null,
              A(g.value || t.item.placeholder || "请选择"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        X(Q, { name: "panel" }, {
          default: Z(() => [
            u.value ? (s(), r("div", {
              key: 0,
              class: "cascader-overlay",
              onClick: i
            }, [
              l("div", {
                class: "cascader-panel",
                role: "dialog",
                "aria-label": a.value,
                onClick: b[0] || (b[0] = W(() => {
                }, ["stop"]))
              }, [
                l("div", Re, [
                  m.value.length ? (s(), r("button", {
                    key: 0,
                    type: "button",
                    class: "panel-back",
                    "aria-label": "返回上一级",
                    onClick: V
                  }, " ‹ ")) : I("v-if", !0),
                  l(
                    "span",
                    Le,
                    A(a.value),
                    1
                    /* TEXT */
                  ),
                  l("button", {
                    type: "button",
                    class: "panel-close",
                    "aria-label": "关闭",
                    onClick: i
                  }, "×")
                ]),
                m.value.length ? (s(), r(
                  "div",
                  Ne,
                  A(m.value.map((P) => P.name).join(" / ")),
                  1
                  /* TEXT */
                )) : I("v-if", !0),
                l("div", Be, [
                  (s(!0), r(
                    B,
                    null,
                    U(f.value, (P) => {
                      var O;
                      return s(), r("div", {
                        key: P.code,
                        class: "option-card",
                        role: "option",
                        onClick: (c) => h(P)
                      }, [
                        l(
                          "span",
                          Ue,
                          A(P.name),
                          1
                          /* TEXT */
                        ),
                        (O = P.child) != null && O.length ? (s(), r("span", He, "›")) : I("v-if", !0)
                      ], 8, Ee);
                    }),
                    128
                    /* KEYED_FRAGMENT */
                  )),
                  f.value.length ? I("v-if", !0) : (s(), r("div", Ke, "暂无选项"))
                ]),
                b[1] || (b[1] = l(
                  "div",
                  { class: "safe-area-bottom" },
                  null,
                  -1
                  /* CACHED */
                ))
              ], 8, je)
            ])) : I("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), ze = /* @__PURE__ */ N(Ge, [["__scopeId", "data-v-a66f7439"]]), Ye = { class: "ctrl-search" }, qe = ["value", "placeholder", "disabled"], We = {
  key: 0,
  class: "search-icon loading"
}, Je = ["onClick"], Xe = { class: "result-name" }, Qe = {
  key: 0,
  class: "result-code"
}, Ze = {
  key: 0,
  class: "search-hint"
}, et = /* @__PURE__ */ L({
  __name: "SearchControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = D(""), m = D([]), p = D(!1), f = D(!1), g = D(!1), a = C(() => {
      var c;
      return ((c = e.item.props) == null ? void 0 : c.searchApi) || "";
    }), o = D(null), i = D({});
    G(() => {
      var c;
      return (c = e.field) == null ? void 0 : c.value;
    }, (c) => {
      g.value || (c && typeof c == "object" && c.name ? u.value = c.name : typeof c == "string" && c ? u.value = c : u.value = "");
    }, { immediate: !0 }), C(() => {
      var k, M;
      const c = (k = e.field) == null ? void 0 : k.value;
      return c ? typeof c == "object" && c.name ? c.name : (M = e.field) != null && M.showValue ? e.field.showValue : String(c) : "";
    });
    function h() {
      if (!o.value) return;
      const c = o.value.getBoundingClientRect();
      i.value = {
        position: "fixed",
        top: `${c.bottom + 2}px`,
        left: `${c.left}px`,
        width: `${c.width}px`
      };
    }
    let V = null;
    function v(c) {
      const k = c.target;
      u.value = k.value, g.value = !0, V && clearTimeout(V), V = setTimeout(() => {
        u.value.trim() ? b(u.value.trim()) : (m.value = [], p.value = !1);
      }, 200);
    }
    async function b(c) {
      if (a.value) {
        f.value = !0;
        try {
          const k = await e.formCore.fetchApi(a.value, { keywords: c }), M = Array.isArray(k) ? k : (k == null ? void 0 : k.data) || (k == null ? void 0 : k.list) || [];
          m.value = M, M.length > 0 && (h(), p.value = !0);
        } catch {
          m.value = [], p.value = !1;
        } finally {
          f.value = !1;
        }
      }
    }
    function w(c) {
      y("change", { value: c.name, eventType: "searchChange" }), u.value = c.name, g.value = !1, p.value = !1;
    }
    function P() {
      m.value.length > 0 && u.value && (h(), p.value = !0);
    }
    function O() {
      p.value = !1, m.value = [], g.value && y("change", { value: u.value.trim(), eventType: "inputBlur" }), g.value = !1;
    }
    return (c, k) => {
      var M;
      return s(), r("div", Ye, [
        l(
          "div",
          {
            ref_key: "wrapRef",
            ref: o,
            class: "search-input-wrap"
          },
          [
            l("input", {
              class: "search-input",
              type: "text",
              value: u.value,
              placeholder: t.item.placeholder || "请输入关键词搜索",
              disabled: (M = t.field) == null ? void 0 : M.disabled,
              onInput: v,
              onFocus: P,
              onBlur: O
            }, null, 40, qe),
            f.value ? (s(), r("span", We, "⏳")) : I("v-if", !0)
          ],
          512
          /* NEED_PATCH */
        ),
        I(" 下拉结果列表 — Teleport 到 body，fixed 定位避免被父容器裁剪 "),
        (s(), J(re, { to: "body" }, [
          p.value && m.value.length > 0 ? (s(), r(
            "div",
            {
              key: 0,
              class: "search-dropdown",
              style: oe(i.value)
            },
            [
              (s(!0), r(
                B,
                null,
                U(m.value, (d) => (s(), r("div", {
                  key: d.code,
                  class: "search-result-item",
                  onMousedown: k[0] || (k[0] = W(() => {
                  }, ["prevent"])),
                  onClick: (T) => w(d)
                }, [
                  l(
                    "span",
                    Xe,
                    A(d.name),
                    1
                    /* TEXT */
                  ),
                  d.code ? (s(), r(
                    "span",
                    Qe,
                    A(d.code),
                    1
                    /* TEXT */
                  )) : I("v-if", !0)
                ], 40, Je))),
                128
                /* KEYED_FRAGMENT */
              ))
            ],
            4
            /* STYLE */
          )) : I("v-if", !0)
        ])),
        a.value ? I("v-if", !0) : (s(), r("div", Ze, " ⚠ 未配置 searchApi "))
      ]);
    };
  }
}), tt = /* @__PURE__ */ N(et, [["__scopeId", "data-v-1e915735"]]), lt = { class: "ctrl-address" }, at = { class: "addr-hd" }, nt = { class: "addr-crumbs" }, ot = ["onClick"], st = { class: "addr-body" }, it = {
  key: 0,
  class: "addr-loading"
}, rt = ["onClick"], ct = {
  key: 0,
  class: "addr-check"
}, ut = {
  key: 1,
  class: "addr-empty"
}, dt = /* @__PURE__ */ L({
  __name: "AddressControl",
  props: {
    item: {},
    field: {},
    formCore: {},
    onFetchLinkage: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = C(() => {
      var d, T;
      return ((T = (d = e.item) == null ? void 0 : d.props) == null ? void 0 : T.linkageUrl) || "service/geo_code";
    }), m = C(() => {
      var d, T;
      return ((T = (d = e.item) == null ? void 0 : d.props) == null ? void 0 : T.mapLevel) || 3;
    }), p = D(!1), f = D(0), g = D(!1), a = D(!1), o = D([]), i = D([{ adcode: "", name: "请选择" }]), h = /* @__PURE__ */ new Map(), V = C(() => {
      var T, S, $;
      const d = (T = e.field) == null ? void 0 : T.value;
      if (Array.isArray(d) && d.length) return d.map((F) => F.name).join("");
      if ((S = e.field) != null && S.showValue) return e.field.showValue;
      if (d && typeof d == "object") {
        const F = [d.province, d.city, d.country].filter(Boolean);
        if (F.length) return F.join("");
      }
      return ($ = e.field) != null && $.province ? [e.field.province, e.field.city, e.field.country].filter(Boolean).join("") : typeof d == "string" && d ? d : "";
    }), v = C(() => i.value.slice(0, m.value));
    function b() {
      var d;
      return e.onFetchLinkage ? e.onFetchLinkage : (d = e.formCore) != null && d._linkageFetcher ? e.formCore._linkageFetcher : async () => ({ data: [] });
    }
    async function w(d) {
      var F, x, _;
      g.value = !0;
      const T = b(), S = i.value.filter((j) => j.adcode), $ = {
        province_code: ((F = S[0]) == null ? void 0 : F.adcode) || "",
        city_code: ((x = S[1]) == null ? void 0 : x.adcode) || "",
        district_code: ((_ = S[2]) == null ? void 0 : _.adcode) || ""
      };
      try {
        const j = await T($, u.value);
        if (j.data === null) {
          i.value = i.value.filter((H) => H.adcode), a.value = !0, g.value = !1, M();
          return;
        }
        o.value = j.data || [];
        const E = d || $.district_code || $.city_code || $.province_code || "root";
        o.value.length > 0 && h.set(E, o.value);
      } catch {
      } finally {
        g.value = !1;
      }
    }
    function P() {
      var S, $;
      if ((S = e.field) != null && S.disabled) return;
      f.value = 0;
      const d = ($ = e.field) == null ? void 0 : $.value;
      Array.isArray(d) && d.length && d[0].code ? (i.value = d.map((F) => ({ adcode: F.code, name: F.name })), a.value = i.value.length >= 2) : (i.value = [{ adcode: "", name: "请选择" }], a.value = !1), p.value = !0;
      const T = h.get("root");
      T ? o.value = T : w("root");
    }
    function O() {
      p.value = !1;
    }
    function c(d) {
      if (g.value || !d.adcode) return;
      const T = { 71e4: 1, 81e4: 2, 82e4: 2 }, S = [...i.value];
      d.brother = o.value, S[f.value] = d;
      const $ = T[d.adcode];
      if ($ !== void 0) {
        S.splice($, S.length - $), i.value = S.filter((_) => _.adcode), a.value = !0, M();
        return;
      }
      if (f.value < m.value - 1 && (S[f.value + 1] = { adcode: "", name: "" }, S.splice(f.value + 2)), f.value += 1, i.value = S.slice(0, m.value), S.filter((_) => _.adcode).length >= m.value) {
        a.value = !0, M();
        return;
      }
      const x = h.get(d.adcode);
      x ? o.value = x : w(d.adcode);
    }
    function k(d) {
      var $;
      f.value = d, a.value = !1;
      const T = i.value.slice(0, d + 1);
      T[d].adcode || (T[d] = { adcode: "", name: "请选择" }), i.value = T;
      const S = i.value[d];
      if (S.adcode && S.brother)
        o.value = S.brother;
      else {
        const F = d > 0 ? ($ = i.value[d - 1]) == null ? void 0 : $.adcode : "root", x = h.get(F);
        x ? o.value = x : w(F);
      }
    }
    function M() {
      const d = i.value.filter(($) => $.adcode);
      if (d.length === 0) return;
      const T = d.map(($) => ({ code: $.adcode, name: $.name })), S = { showValue: "" };
      T.forEach(($, F) => {
        S.showValue += $.name, F === 0 && (S.province_code = $.code, S.province = $.name), F === 1 && (S.city_code = $.code, S.city = $.name), F === 2 && (S.country_code = $.code, S.country = $.name);
      }), y("change", { value: T, eventType: "pickChange", ...S }), p.value = !1;
    }
    return G(() => {
      var d;
      return (d = e.field) == null ? void 0 : d.value;
    }, (d) => {
      !p.value && Array.isArray(d) && d.length && (i.value = d.map((T) => ({ adcode: T.code, name: T.name })));
    }), (d, T) => {
      var S;
      return s(), r("div", lt, [
        l(
          "div",
          {
            class: R(["address-trigger", { disabled: (S = t.field) == null ? void 0 : S.disabled, placeholder: !V.value }]),
            onClick: P
          },
          [
            l(
              "span",
              null,
              A(V.value || t.item.placeholder || "请选择省市区"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        X(Q, { name: "addr-fade" }, {
          default: Z(() => [
            p.value ? (s(), r("div", {
              key: 0,
              class: "addr-mask",
              onClick: O
            }, [
              X(Q, { name: "addr-slide" }, {
                default: Z(() => [
                  p.value ? (s(), r("div", {
                    key: 0,
                    class: "addr-panel",
                    onClick: T[1] || (T[1] = W(() => {
                    }, ["stop"]))
                  }, [
                    l("div", at, [
                      l("span", {
                        class: "addr-hd-cancel",
                        onClick: O
                      }, "取消"),
                      T[2] || (T[2] = l(
                        "span",
                        { class: "addr-hd-title" },
                        "选择地址",
                        -1
                        /* CACHED */
                      )),
                      l(
                        "span",
                        {
                          class: R(["addr-hd-ok", { on: a.value }]),
                          onClick: T[0] || (T[0] = ($) => a.value ? M() : null)
                        },
                        "确定",
                        2
                        /* CLASS */
                      )
                    ]),
                    l("div", nt, [
                      (s(!0), r(
                        B,
                        null,
                        U(v.value, ($, F) => (s(), r(
                          B,
                          { key: F },
                          [
                            l(
                              "span",
                              {
                                class: R(["addr-dot", { cur: F === f.value, done: !!$.adcode && F < f.value }])
                              },
                              null,
                              2
                              /* CLASS */
                            ),
                            l("span", {
                              class: R(["addr-label", { cur: F === f.value, done: !!$.adcode }]),
                              onClick: (x) => $.adcode ? k(F) : null
                            }, A($.adcode ? $.name : "请选择"), 11, ot),
                            F < v.value.length - 1 ? (s(), r(
                              "span",
                              {
                                key: 0,
                                class: R(["addr-line", { done: !!$.adcode && F < f.value }])
                              },
                              null,
                              2
                              /* CLASS */
                            )) : I("v-if", !0)
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        ))),
                        128
                        /* KEYED_FRAGMENT */
                      ))
                    ]),
                    l("div", st, [
                      g.value ? (s(), r("div", it, [...T[3] || (T[3] = [
                        l(
                          "span",
                          { class: "addr-spinner" },
                          null,
                          -1
                          /* CACHED */
                        ),
                        Y(
                          "加载中...",
                          -1
                          /* CACHED */
                        )
                      ])])) : I("v-if", !0),
                      (s(!0), r(
                        B,
                        null,
                        U(o.value, ($) => {
                          var F, x;
                          return s(), r("div", {
                            key: $.adcode,
                            class: R(["addr-item", { sel: ((F = i.value[f.value]) == null ? void 0 : F.adcode) === $.adcode }]),
                            onClick: (_) => c($)
                          }, [
                            l(
                              "span",
                              null,
                              A($.name),
                              1
                              /* TEXT */
                            ),
                            ((x = i.value[f.value]) == null ? void 0 : x.adcode) === $.adcode ? (s(), r("span", ct, "✓")) : I("v-if", !0)
                          ], 10, rt);
                        }),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      !g.value && o.value.length === 0 ? (s(), r("div", ut, "暂无数据")) : I("v-if", !0)
                    ]),
                    T[4] || (T[4] = l(
                      "div",
                      { class: "addr-safe" },
                      null,
                      -1
                      /* CACHED */
                    ))
                  ])) : I("v-if", !0)
                ]),
                _: 1
                /* STABLE */
              })
            ])) : I("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), vt = /* @__PURE__ */ N(dt, [["__scopeId", "data-v-e9b83ac3"]]), ft = { class: "ctrl-agreement" }, mt = {
  key: 0,
  class: "check-mark"
}, pt = { class: "agreement-text" }, ht = /* @__PURE__ */ L({
  __name: "AgreementControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = C(() => {
      var a;
      return ((a = e.item.props) == null ? void 0 : a.trueValue) ?? "true";
    }), m = C(() => {
      var a;
      return ((a = e.item.props) == null ? void 0 : a.falseValue) ?? "";
    }), p = C(() => {
      var o;
      const a = (o = e.field) == null ? void 0 : o.value;
      return a === u.value || a === !0 || a === 1 || a === "1";
    }), f = C(
      () => {
        var a;
        return e.item.label || ((a = e.item.props) == null ? void 0 : a.guideText) || "本人已阅读并同意相关协议";
      }
    );
    function g() {
      var o;
      if ((o = e.field) != null && o.disabled) return;
      const a = p.value ? m.value : u.value;
      y("change", { value: a, eventType: "pickChange" });
    }
    return (a, o) => {
      var i;
      return s(), r("div", ft, [
        l("label", {
          class: "agreement-row",
          onClick: W(g, ["prevent"])
        }, [
          l(
            "span",
            {
              class: R(["checkbox", { checked: p.value, disabled: (i = t.field) == null ? void 0 : i.disabled }])
            },
            [
              p.value ? (s(), r("span", mt, "✓")) : I("v-if", !0)
            ],
            2
            /* CLASS */
          ),
          l(
            "span",
            pt,
            A(f.value),
            1
            /* TEXT */
          )
        ])
      ]);
    };
  }
}), gt = /* @__PURE__ */ N(ht, [["__scopeId", "data-v-16bbffa8"]]), yt = { class: "task-label" }, kt = { class: "modal-card" }, bt = { class: "modal-header" }, Ct = { class: "modal-body" }, _t = ["onUpdate:modelValue", "placeholder"], $t = /* @__PURE__ */ L({
  __name: "SubFormTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = D(!1), y = D({}), u = C(() => {
      var h;
      const o = (h = n.item.props) == null ? void 0 : h.taskType, i = {
        contact_info: [
          { label: "联系人姓名", key: "name", placeholder: "请输入姓名" },
          { label: "关系", key: "relation", placeholder: "如：朋友、同事" },
          { label: "联系电话", key: "phone", placeholder: "请输入手机号" }
        ],
        business_info: [
          { label: "企业名称", key: "company", placeholder: "请输入企业名称" },
          { label: "经营范围", key: "scope", placeholder: "请输入经营范围" }
        ],
        card_info_auth: [
          { label: "姓名", key: "name", placeholder: "请输入姓名" },
          { label: "身份证号", key: "idNumber", placeholder: "请输入身份证号" }
        ],
        default: [
          { label: "字段1", key: "field1", placeholder: "请输入" },
          { label: "字段2", key: "field2", placeholder: "请输入" }
        ]
      };
      return i[o] || i.default;
    });
    function m() {
      y.value = {}, u.value.forEach((o) => {
        y.value[o.key] = "";
      }), e.value = !0;
    }
    function p() {
      e.value = !1, K(n.formCore, n.item.key, {
        ...y.value,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function f() {
      e.value = !1;
    }
    function g(o) {
      o.stopPropagation(), o.target === o.currentTarget && f();
    }
    const a = C(() => {
      var i;
      const o = (i = n.field) == null ? void 0 : i.value;
      return o && typeof o == "object" && o._completed;
    });
    return (o, i) => (s(), r("div", {
      class: "task-subform",
      onClick: m
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: a.value }])
        },
        [
          i[0] || (i[0] = l(
            "span",
            { class: "task-icon" },
            "📋",
            -1
            /* CACHED */
          )),
          l(
            "span",
            yt,
            A(a.value ? "✅ 已完成" : t.item.placeholder || "点击填写子表单"),
            1
            /* TEXT */
          ),
          i[1] || (i[1] = l(
            "span",
            { class: "task-arrow" },
            "▸",
            -1
            /* CACHED */
          ))
        ],
        2
        /* CLASS */
      ),
      I(" Modal "),
      e.value ? (s(), r("div", {
        key: 0,
        class: "modal-overlay",
        onClick: g
      }, [
        l("div", kt, [
          l("div", bt, [
            l(
              "span",
              null,
              A(t.item.label || "子表单"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: f
            }, "✕")
          ]),
          l("div", Ct, [
            (s(!0), r(
              B,
              null,
              U(u.value, (h) => (s(), r("div", {
                key: h.key,
                class: "modal-field"
              }, [
                l(
                  "label",
                  null,
                  A(h.label),
                  1
                  /* TEXT */
                ),
                ce(l("input", {
                  "onUpdate:modelValue": (V) => y.value[h.key] = V,
                  placeholder: h.placeholder,
                  class: "modal-input"
                }, null, 8, _t), [
                  [ue, y.value[h.key]]
                ])
              ]))),
              128
              /* KEYED_FRAGMENT */
            ))
          ]),
          l("div", { class: "modal-footer" }, [
            l("button", {
              class: "btn-cancel",
              onClick: f
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: p
            }, "确认")
          ])
        ])
      ])) : I("v-if", !0)
    ]));
  }
}), ne = /* @__PURE__ */ N($t, [["__scopeId", "data-v-f15e7819"]]), Tt = { class: "task-label" }, wt = { class: "confirm-card" }, xt = { class: "confirm-url" }, St = /* @__PURE__ */ L({
  __name: "H5JumpTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = D(!1), y = C(() => {
      var a, o;
      return ((a = n.item.props) == null ? void 0 : a.h5link) || ((o = n.item.props) == null ? void 0 : o.taxLink) || "https://example.com/task";
    });
    function u() {
      e.value = !0;
    }
    function m() {
      e.value = !1, setTimeout(() => {
        K(n.formCore, n.item.key, {
          url: y.value,
          _completed: !0,
          _completedAt: (/* @__PURE__ */ new Date()).toISOString(),
          _mock: "模拟 H5 跳转已返回"
        });
      }, 500);
    }
    function p() {
      e.value = !1;
    }
    function f(a, o) {
      a.stopPropagation(), a.target === a.currentTarget && o();
    }
    const g = C(() => {
      var o;
      const a = (o = n.field) == null ? void 0 : o.value;
      return a && typeof a == "object" && a._completed;
    });
    return (a, o) => (s(), r("div", {
      class: "task-h5",
      onClick: u
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: g.value }])
        },
        [
          o[1] || (o[1] = l(
            "span",
            { class: "task-icon" },
            "🌐",
            -1
            /* CACHED */
          )),
          l(
            "span",
            Tt,
            A(g.value ? "✅ 已完成" : t.item.placeholder || "点击跳转 H5 页面"),
            1
            /* TEXT */
          ),
          o[2] || (o[2] = l(
            "span",
            { class: "task-badge" },
            "H5",
            -1
            /* CACHED */
          )),
          o[3] || (o[3] = l(
            "span",
            { class: "task-arrow" },
            "▸",
            -1
            /* CACHED */
          ))
        ],
        2
        /* CLASS */
      ),
      I(" 确认弹窗 "),
      e.value ? (s(), r("div", {
        key: 0,
        class: "modal-overlay",
        onClick: o[0] || (o[0] = (i) => f(i, p))
      }, [
        l("div", wt, [
          o[4] || (o[4] = l(
            "div",
            { class: "confirm-icon" },
            "🌐",
            -1
            /* CACHED */
          )),
          o[5] || (o[5] = l(
            "div",
            { class: "confirm-title" },
            "即将跳转到外部页面",
            -1
            /* CACHED */
          )),
          l(
            "div",
            xt,
            A(y.value),
            1
            /* TEXT */
          ),
          o[6] || (o[6] = l(
            "div",
            { class: "confirm-hint" },
            "（Demo 模拟：实际将打开外部链接）",
            -1
            /* CACHED */
          )),
          l("div", { class: "confirm-actions" }, [
            l("button", {
              class: "btn-cancel",
              onClick: p
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: m
            }, "确认跳转")
          ])
        ])
      ])) : I("v-if", !0)
    ]));
  }
}), It = /* @__PURE__ */ N(St, [["__scopeId", "data-v-2f7717cb"]]), At = { class: "task-icon" }, Vt = { class: "task-label" }, Ft = { class: "sig-card" }, Dt = { class: "sig-header" }, Mt = { class: "sig-body" }, Pt = {
  key: 0,
  class: "sig-placeholder"
}, Ot = { class: "sig-footer" }, jt = ["disabled"], Rt = { class: "map-card" }, Lt = { class: "map-header" }, Nt = { class: "native-card" }, Bt = { class: "native-icon" }, Et = { class: "native-title" }, Ut = { class: "native-desc" }, Ht = { class: "native-actions" }, Kt = /* @__PURE__ */ L({
  __name: "NativeTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    de((x) => ({
      v9ce02c4c: F.value
    }));
    const n = t, e = C(() => {
      var x;
      return ((x = n.item.props) == null ? void 0 : x.taskType) || "";
    }), y = D(!1), u = D(null), m = D(!1), p = D(null), f = D(!1);
    function g() {
      y.value = !0, f.value = !1, ve(() => {
        const x = u.value;
        if (!x) return;
        const _ = window.devicePixelRatio || 1, j = x.getBoundingClientRect();
        x.width = j.width * _, x.height = j.height * _;
        const E = x.getContext("2d");
        E.scale(_, _), E.strokeStyle = "#333", E.lineWidth = 3, E.lineCap = "round", E.lineJoin = "round", p.value = E;
      });
    }
    function a(x) {
      const j = u.value.getBoundingClientRect(), E = "touches" in x ? x.touches[0].clientX : x.clientX, H = "touches" in x ? x.touches[0].clientY : x.clientY;
      return { x: E - j.left, y: H - j.top };
    }
    function o(x) {
      x.preventDefault(), m.value = !0, f.value = !0;
      const { x: _, y: j } = a(x);
      p.value.beginPath(), p.value.moveTo(_, j);
    }
    function i(x) {
      if (x.preventDefault(), !m.value) return;
      const { x: _, y: j } = a(x);
      p.value.lineTo(_, j), p.value.stroke();
    }
    function h() {
      m.value = !1;
    }
    function V() {
      const x = u.value;
      p.value.clearRect(0, 0, x.width, x.height), f.value = !1;
    }
    function v() {
      const x = u.value.toDataURL("image/png");
      y.value = !1, K(n.formCore, n.item.key, {
        signatureDataUrl: x,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function b() {
      y.value = !1;
    }
    const w = D(!1);
    function P() {
      w.value = !0;
    }
    function O() {
      w.value = !1, K(n.formCore, n.item.key, {
        lng: 116.404 + Math.random() * 0.1,
        lat: 39.915 + Math.random() * 0.1,
        address: `模拟选点地址 ${Date.now()}`,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    const c = D(!1);
    function k() {
      c.value = !0;
    }
    function M() {
      c.value = !1, K(n.formCore, n.item.key, {
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString(),
        _mock: `已完成原生任务: ${e.value}`
      });
    }
    function d(x, _) {
      x.stopPropagation(), x.target === x.currentTarget && _();
    }
    function T() {
      e.value === "signature" ? g() : e.value === "map" ? P() : k();
    }
    const S = C(() => {
      var _;
      const x = (_ = n.field) == null ? void 0 : _.value;
      return x && typeof x == "object" && x._completed;
    }), $ = C(() => e.value === "signature" ? "✍️" : e.value === "map" ? "📍" : "📱"), F = C(() => e.value === "signature" ? "#eb2f96" : e.value === "map" ? "#2f54eb" : "#fa8c16");
    return (x, _) => (s(), r("div", {
      class: "task-native",
      onClick: T
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: S.value }])
        },
        [
          l(
            "span",
            At,
            A($.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            Vt,
            A(S.value ? "✅ 已完成" : t.item.placeholder || `点击完成${t.item.label}`),
            1
            /* TEXT */
          ),
          _[4] || (_[4] = l(
            "span",
            { class: "task-arrow" },
            "▸",
            -1
            /* CACHED */
          ))
        ],
        2
        /* CLASS */
      ),
      I(" Signature Modal "),
      y.value ? (s(), r("div", {
        key: 0,
        class: "modal-overlay",
        onClick: _[0] || (_[0] = (j) => d(j, b))
      }, [
        l("div", Ft, [
          l("div", Dt, [
            l(
              "span",
              null,
              A(t.item.label || "手写签名"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: b
            }, "✕")
          ]),
          l("div", Mt, [
            l(
              "canvas",
              {
                ref_key: "canvasRef",
                ref: u,
                class: "sig-canvas",
                onMousedown: o,
                onMousemove: i,
                onMouseup: h,
                onMouseleave: h,
                onTouchstart: o,
                onTouchmove: i,
                onTouchend: h
              },
              null,
              544
              /* NEED_HYDRATION, NEED_PATCH */
            ),
            f.value ? I("v-if", !0) : (s(), r("div", Pt, "在此处签名"))
          ]),
          l("div", Ot, [
            l("button", {
              class: "btn-clear",
              onClick: V
            }, "清除"),
            l("button", {
              class: "btn-confirm-sig",
              onClick: v,
              disabled: !f.value
            }, "确认签名", 8, jt)
          ])
        ])
      ])) : I("v-if", !0),
      I(" Map Modal "),
      w.value ? (s(), r("div", {
        key: 1,
        class: "modal-overlay",
        onClick: _[1] || (_[1] = (j) => d(j, O))
      }, [
        l("div", Rt, [
          l("div", Lt, [
            l(
              "span",
              null,
              A(t.item.label || "地图选点"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: O
            }, "✕")
          ]),
          _[5] || (_[5] = l(
            "div",
            { class: "map-placeholder" },
            [
              l("span", { class: "map-pin" }, "📍"),
              l("p", null, "地图选点（Demo 模拟）"),
              l("p", { class: "map-hint" }, "点击任意位置确认选点")
            ],
            -1
            /* CACHED */
          )),
          l("div", { class: "map-footer" }, [
            l("button", {
              class: "btn-confirm-sig",
              onClick: O
            }, "在此位置选点")
          ])
        ])
      ])) : I("v-if", !0),
      I(" Generic Native Modal "),
      c.value ? (s(), r("div", {
        key: 2,
        class: "modal-overlay",
        onClick: _[3] || (_[3] = (j) => d(j, () => c.value = !1))
      }, [
        l("div", Nt, [
          l(
            "div",
            Bt,
            A($.value),
            1
            /* TEXT */
          ),
          l(
            "div",
            Et,
            A(t.item.label || "原生页面任务"),
            1
            /* TEXT */
          ),
          _[6] || (_[6] = l(
            "div",
            { class: "native-hint" },
            "（Demo 模拟：实际将拉起原生页面）",
            -1
            /* CACHED */
          )),
          l(
            "div",
            Ut,
            "taskType: " + A(e.value),
            1
            /* TEXT */
          ),
          l("div", Ht, [
            l("button", {
              class: "btn-cancel",
              onClick: _[2] || (_[2] = (j) => c.value = !1)
            }, "取消"),
            l("button", {
              class: "btn-confirm-sig",
              onClick: M
            }, "模拟完成")
          ])
        ])
      ])) : I("v-if", !0)
    ]));
  }
}), le = /* @__PURE__ */ N(Kt, [["__scopeId", "data-v-d1a3f489"]]), Gt = { class: "task-icon" }, zt = { class: "task-label" }, Yt = {
  key: 0,
  class: "spinner"
}, qt = {
  key: 1,
  class: "task-arrow"
}, Wt = /* @__PURE__ */ L({
  __name: "ApiTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = D(!1), y = D(""), u = C(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    }), m = C(() => be()[u.value]);
    async function p() {
      if (!e.value) {
        e.value = !0, y.value = "";
        try {
          if (m.value) {
            const g = await m.value(n.formCore, n.item.key);
            e.value = !1, K(n.formCore, n.item.key, {
              ...g,
              _completed: !0,
              _completedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          } else
            await new Promise((g) => setTimeout(g, 800)), e.value = !1, K(n.formCore, n.item.key, {
              code: "00",
              data: { id: `mock_${Date.now()}`, name: `模拟${n.item.label}结果` },
              _completed: !0,
              _completedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
        } catch (g) {
          e.value = !1, y.value = (g == null ? void 0 : g.message) || "请求失败", setTimeout(() => {
            y.value = "";
          }, 3e3);
        }
      }
    }
    const f = C(() => {
      var a;
      const g = (a = n.field) == null ? void 0 : a.value;
      return g && typeof g == "object" && g._completed;
    });
    return (g, a) => (s(), r("div", {
      class: "task-api",
      onClick: p
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: f.value, loading: e.value, error: !!y.value }])
        },
        [
          l(
            "span",
            Gt,
            A(e.value ? "⏳" : y.value ? "⚠️" : "🔌"),
            1
            /* TEXT */
          ),
          l("span", zt, [
            e.value ? (s(), r(
              B,
              { key: 0 },
              [
                Y("请求中...")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : y.value ? (s(), r(
              B,
              { key: 1 },
              [
                Y(
                  A(y.value),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            )) : f.value ? (s(), r(
              B,
              { key: 2 },
              [
                Y("✅ 已完成")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : (s(), r(
              B,
              { key: 3 },
              [
                Y(
                  A(t.item.placeholder || `点击获取${t.item.label}`),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            ))
          ]),
          e.value ? (s(), r("span", Yt)) : (s(), r("span", qt, "▸"))
        ],
        2
        /* CLASS */
      )
    ]));
  }
}), Jt = /* @__PURE__ */ N(Wt, [["__scopeId", "data-v-33fee019"]]), Xt = { class: "task-icon" }, Qt = { class: "task-label" }, Zt = {
  key: 0,
  class: "progress-bar"
}, el = /* @__PURE__ */ L({
  __name: "CustomerTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = D(!1), y = D(0), u = C(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    });
    function m() {
      if (e.value) return;
      e.value = !0, y.value = 0;
      const g = setInterval(() => {
        y.value += 20, y.value >= 100 && (clearInterval(g), e.value = !1, K(n.formCore, n.item.key, {
          score: Math.floor(Math.random() * 30) + 70,
          passed: !0,
          _completed: !0,
          _completedAt: (/* @__PURE__ */ new Date()).toISOString()
        }));
      }, 400);
    }
    const p = C(() => {
      var a;
      const g = (a = n.field) == null ? void 0 : a.value;
      return g && typeof g == "object" && g._completed;
    }), f = C(() => u.value === "face_verify_sign" ? "👤" : "📷");
    return (g, a) => (s(), r("div", {
      class: "task-customer",
      onClick: m
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: p.value, loading: e.value }])
        },
        [
          l(
            "span",
            Xt,
            A(f.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            Qt,
            A(e.value ? "检测中..." : p.value ? "✅ 已完成" : t.item.placeholder || `点击启动${t.item.label}`),
            1
            /* TEXT */
          ),
          a[0] || (a[0] = l(
            "span",
            { class: "task-badge" },
            "SDK",
            -1
            /* CACHED */
          ))
        ],
        2
        /* CLASS */
      ),
      I(" Progress overlay "),
      e.value ? (s(), r("div", Zt, [
        l(
          "div",
          {
            class: "progress-fill",
            style: oe({ width: y.value + "%" })
          },
          null,
          4
          /* STYLE */
        )
      ])) : I("v-if", !0)
    ]));
  }
}), tl = /* @__PURE__ */ N(el, [["__scopeId", "data-v-bb43982b"]]), ll = { class: "task-label" }, al = { class: "inline-card" }, nl = { class: "inline-link" }, ol = /* @__PURE__ */ L({
  __name: "InlineTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = D(!1), y = C(() => {
      var a;
      return ((a = n.item.props) == null ? void 0 : a.taxLink) || `https://tax.example.com/copy?id=${Date.now()}`;
    });
    function u() {
      e.value = !0;
    }
    function m() {
      var a;
      e.value = !1, (a = navigator.clipboard) == null || a.writeText(y.value).catch(() => {
      }), K(n.formCore, n.item.key, {
        copied: !0,
        url: y.value,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function p() {
      e.value = !1;
    }
    function f(a, o) {
      a.stopPropagation(), a.target === a.currentTarget && o();
    }
    const g = C(() => {
      var o;
      const a = (o = n.field) == null ? void 0 : o.value;
      return a && typeof a == "object" && a._completed;
    });
    return (a, o) => (s(), r("div", {
      class: "task-inline",
      onClick: u
    }, [
      l(
        "div",
        {
          class: R(["task-trigger", { completed: g.value }])
        },
        [
          o[1] || (o[1] = l(
            "span",
            { class: "task-icon" },
            "🔗",
            -1
            /* CACHED */
          )),
          l(
            "span",
            ll,
            A(g.value ? "✅ 已复制" : t.item.placeholder || "复制链接"),
            1
            /* TEXT */
          ),
          o[2] || (o[2] = l(
            "span",
            { class: "task-badge" },
            "inline",
            -1
            /* CACHED */
          ))
        ],
        2
        /* CLASS */
      ),
      I(" Confirm "),
      e.value ? (s(), r("div", {
        key: 0,
        class: "modal-overlay",
        onClick: o[0] || (o[0] = (i) => f(i, p))
      }, [
        l("div", al, [
          o[3] || (o[3] = l(
            "div",
            { class: "inline-icon" },
            "🔗",
            -1
            /* CACHED */
          )),
          o[4] || (o[4] = l(
            "div",
            { class: "inline-title" },
            "复制链接",
            -1
            /* CACHED */
          )),
          l(
            "div",
            nl,
            A(y.value),
            1
            /* TEXT */
          ),
          o[5] || (o[5] = l(
            "div",
            { class: "inline-hint" },
            "（Demo 模拟：实际将复制并跳转）",
            -1
            /* CACHED */
          )),
          l("div", { class: "inline-actions" }, [
            l("button", {
              class: "btn-cancel",
              onClick: p
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: m
            }, "复制并完成")
          ])
        ])
      ])) : I("v-if", !0)
    ]));
  }
}), sl = /* @__PURE__ */ N(ol, [["__scopeId", "data-v-612f91c9"]]), il = /* @__PURE__ */ L({
  __name: "TaskControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = C(() => {
      const y = Ce(n.item.props);
      return {
        subForm: ne,
        h5: It,
        signature: le,
        map: le,
        native: le,
        api: Jt,
        customer: tl,
        inline: sl
      }[y] || ne;
    });
    return (y, u) => (s(), J(ee(e.value), {
      item: t.item,
      field: t.field,
      formCore: t.formCore
    }, null, 8, ["item", "field", "formCore"]));
  }
}), rl = { class: "list-row-head" }, cl = ["disabled", "onClick"], ul = ["value", "disabled", "onChange"], dl = { value: "" }, vl = ["value"], fl = ["type", "value", "placeholder", "disabled", "onBlur"], ml = {
  key: 2,
  class: "list-error"
}, pl = {
  key: 0,
  class: "list-summary-error"
}, hl = ["disabled"], gl = { class: "list-hint" }, yl = /* @__PURE__ */ L({
  __name: "ListControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, y = n, u = C(
      () => {
        var c;
        return Array.isArray((c = e.field) == null ? void 0 : c.value) ? e.field.value : [];
      }
    ), m = C(() => e.item.subItems ?? []), p = C(() => {
      var c;
      return ((c = e.item.listMeta) == null ? void 0 : c.minItems) ?? 1;
    }), f = C(() => {
      var c;
      return (c = e.item.listMeta) == null ? void 0 : c.maxItems;
    }), g = C(() => f.value === void 0 || u.value.length < f.value), a = C(() => {
      var c;
      return ((c = e.item.listMeta) == null ? void 0 : c.removable) !== !1 && u.value.length > p.value;
    }), o = C(
      () => {
        var c;
        return ((c = e.field) == null ? void 0 : c.collectionErrors) ?? {};
      }
    );
    function i(c, k) {
      var M;
      return ((M = u.value[c]) == null ? void 0 : M[k.key]) ?? "";
    }
    function h(c) {
      return c && typeof c == "object" ? c.code || "" : c == null ? "" : String(c);
    }
    function V(c, k, M) {
      const d = u.value.map((T) => ({ ...T }));
      d[c] = { ...d[c] ?? {}, [k.key]: M }, y("change", { value: d, eventType: "inputBlur" });
    }
    function v(c, k, M) {
      const d = M.target;
      V(c, k, d.value.trim());
    }
    function b(c, k, M) {
      const d = M.target, T = (k.initOptions ?? []).find((S) => S.code === d.value);
      V(c, k, T ? { code: T.code, name: T.name } : "");
    }
    function w() {
      var c;
      !g.value || (c = e.field) != null && c.disabled || y("change", { value: [...u.value, {}], eventType: "inputChange" });
    }
    function P(c) {
      var k;
      !a.value || (k = e.field) != null && k.disabled || y("change", {
        value: u.value.filter((M, d) => d !== c),
        eventType: "inputChange"
      });
    }
    function O(c, k) {
      return o.value[`${e.item.key}[${c}].${k}`];
    }
    return (c, k) => {
      var M, d, T;
      return s(), r(
        "div",
        {
          class: R(["ctrl-list", { disabled: (M = t.field) == null ? void 0 : M.disabled }])
        },
        [
          (s(!0), r(
            B,
            null,
            U(u.value, (S, $) => {
              var F, x;
              return s(), r("article", {
                key: $,
                class: "list-row"
              }, [
                l("div", rl, [
                  l(
                    "strong",
                    null,
                    "联系人 " + A($ + 1),
                    1
                    /* TEXT */
                  ),
                  ((F = t.item.listMeta) == null ? void 0 : F.removable) !== !1 ? (s(), r("button", {
                    key: 0,
                    type: "button",
                    class: "remove-button",
                    disabled: !a.value || ((x = t.field) == null ? void 0 : x.disabled),
                    onClick: (_) => P($)
                  }, " 删除 ", 8, cl)) : I("v-if", !0)
                ]),
                (s(!0), r(
                  B,
                  null,
                  U(m.value, (_) => {
                    var j, E;
                    return s(), r("label", {
                      key: _.key,
                      class: "list-field"
                    }, [
                      l(
                        "span",
                        {
                          class: R(["list-field-label", { required: _.required }])
                        },
                        A(_.label || _.key),
                        3
                        /* TEXT, CLASS */
                      ),
                      _.type === "select" || _.type === "cascader" ? (s(), r("select", {
                        key: 0,
                        class: "list-input",
                        value: h(i($, _)),
                        disabled: ((j = t.field) == null ? void 0 : j.disabled) || _.disabled,
                        onChange: (H) => b($, _, H)
                      }, [
                        l(
                          "option",
                          dl,
                          A(_.placeholder || "请选择"),
                          1
                          /* TEXT */
                        ),
                        (s(!0), r(
                          B,
                          null,
                          U(_.initOptions || [], (H) => (s(), r("option", {
                            key: H.code,
                            value: H.code
                          }, A(H.name), 9, vl))),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ], 40, ul)) : (s(), r("input", {
                        key: 1,
                        class: "list-input",
                        type: _.type === "number" ? "number" : _.type === "phone" ? "tel" : "text",
                        value: i($, _),
                        placeholder: _.placeholder || "请输入",
                        disabled: ((E = t.field) == null ? void 0 : E.disabled) || _.disabled,
                        onBlur: (H) => v($, _, H)
                      }, null, 40, fl)),
                      O($, _.key) ? (s(), r(
                        "span",
                        ml,
                        A(O($, _.key)),
                        1
                        /* TEXT */
                      )) : I("v-if", !0)
                    ]);
                  }),
                  128
                  /* KEYED_FRAGMENT */
                ))
              ]);
            }),
            128
            /* KEYED_FRAGMENT */
          )),
          Object.keys(o.value).length ? (s(), r("p", pl, " 请修改重复或冲突的联系人手机号。 ")) : I("v-if", !0),
          l("button", {
            type: "button",
            class: "add-button",
            disabled: !g.value || ((d = t.field) == null ? void 0 : d.disabled),
            onClick: w
          }, A(((T = t.item.listMeta) == null ? void 0 : T.addButtonText) || "+ 添加联系人"), 9, hl),
          l(
            "p",
            gl,
            A(p.value) + "–" + A(f.value ?? "∞") + " 项，当前 " + A(u.value.length) + " 项",
            1
            /* TEXT */
          )
        ],
        2
        /* CLASS */
      );
    };
  }
}), kl = /* @__PURE__ */ N(yl, [["__scopeId", "data-v-e320f716"]]), bl = { class: "ctrl-date" }, Cl = ["value", "disabled", "aria-label"], _l = ["value", "disabled", "aria-label"], $l = ["value", "disabled", "aria-label"], Tl = /* @__PURE__ */ L({
  __name: "DateControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var h, V, v;
    const e = t, y = n, u = C(() => e.item.type === "dateRange"), m = D(g((h = e.field) == null ? void 0 : h.value)), p = D(a((V = e.field) == null ? void 0 : V.value)[0]), f = D(a((v = e.field) == null ? void 0 : v.value)[1]);
    G(
      () => {
        var b;
        return (b = e.field) == null ? void 0 : b.value;
      },
      (b) => {
        if (u.value) {
          const [w, P] = a(b);
          p.value = w, f.value = P;
        } else
          m.value = g(b);
      }
    );
    function g(b) {
      return b == null || b === "" ? "" : String(b);
    }
    function a(b) {
      if (Array.isArray(b)) return [String(b[0] || ""), String(b[1] || "")];
      if (b && typeof b == "object") {
        const w = b;
        return [String(w.start || ""), String(w.end || "")];
      }
      return ["", ""];
    }
    function o(b) {
      const w = b.target.value || "";
      m.value = w, y("change", { value: w, eventType: "pickChange" });
    }
    function i() {
      const b = p.value, w = f.value;
      y("change", { value: b || w ? [b, w] : "", eventType: "pickChange" });
    }
    return (b, w) => {
      var P, O, c;
      return s(), r("div", bl, [
        u.value ? (s(), r(
          B,
          { key: 0 },
          [
            l("input", {
              class: "ctrl-date-input",
              type: "date",
              value: p.value,
              disabled: (P = t.field) == null ? void 0 : P.disabled,
              "aria-label": (t.item.label || "日期") + "开始",
              onChange: w[0] || (w[0] = (k) => {
                p.value = k.target.value, i();
              })
            }, null, 40, Cl),
            w[2] || (w[2] = l(
              "span",
              { class: "ctrl-date-sep" },
              "至",
              -1
              /* CACHED */
            )),
            l("input", {
              class: "ctrl-date-input",
              type: "date",
              value: f.value,
              disabled: (O = t.field) == null ? void 0 : O.disabled,
              "aria-label": (t.item.label || "日期") + "结束",
              onChange: w[1] || (w[1] = (k) => {
                f.value = k.target.value, i();
              })
            }, null, 40, _l)
          ],
          64
          /* STABLE_FRAGMENT */
        )) : (s(), r("input", {
          key: 1,
          class: "ctrl-date-input",
          type: "date",
          value: m.value,
          disabled: (c = t.field) == null ? void 0 : c.disabled,
          "aria-label": t.item.label || "日期",
          onChange: o
        }, null, 40, $l))
      ]);
    };
  }
}), wl = /* @__PURE__ */ N(Tl, [["__scopeId", "data-v-fdf889db"]]), xl = { class: "ctrl-verify-wrap" }, Sl = { class: "ctrl-verify" }, Il = ["value", "placeholder", "disabled", "maxlength"], Al = ["disabled"], Vl = {
  key: 0,
  class: "ctrl-verify-error"
}, Fl = /* @__PURE__ */ L({
  __name: "VerifyCodeControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var c;
    const e = t, y = n, u = q(ae, null), m = D(String(((c = e.field) == null ? void 0 : c.value) || "")), p = D(0), f = D(!1), g = D("");
    let a = null;
    G(
      () => {
        var k;
        return (k = e.field) == null ? void 0 : k.value;
      },
      (k) => {
        m.value = k == null ? "" : String(k);
      }
    );
    const o = C(() => {
      var k;
      return Number((k = e.item.props) == null ? void 0 : k.countTime) || 60;
    }), i = C(
      () => {
        var k, M;
        return ((k = e.item.props) == null ? void 0 : k.verifyText) || ((M = e.item.props) == null ? void 0 : M.reVerifyText) || "获取验证码";
      }
    ), h = C(() => p.value > 0), V = C(() => p.value > 0 ? `${p.value}s` : f.value ? "发送中" : i.value);
    function v(k) {
      m.value = k.target.value;
    }
    function b() {
      const k = m.value.trim();
      m.value = k, y("change", { value: k, eventType: "inputBlur" });
    }
    function w() {
      a && (clearInterval(a), a = null);
    }
    function P() {
      p.value = o.value, w(), a = setInterval(() => {
        p.value -= 1, p.value <= 0 && w();
      }, 1e3);
    }
    async function O() {
      var k, M, d, T, S, $;
      if (!(h.value || f.value || (k = e.field) != null && k.disabled)) {
        g.value = "", f.value = !0;
        try {
          const F = te(u);
          if (F != null && F.sendVerifyCode) {
            const x = ((M = e.item.props) == null ? void 0 : M.mobileKey) || ((d = e.item.props) == null ? void 0 : d.bindMobileKey), _ = x && (($ = (S = (T = e.formCore) == null ? void 0 : T.fields) == null ? void 0 : S[x]) == null ? void 0 : $.value) != null ? String(e.formCore.fields[x].value) : void 0;
            await F.sendVerifyCode({ item: e.item, mobile: _ });
          }
          P();
        } catch (F) {
          g.value = (F == null ? void 0 : F.message) || "发送失败";
        } finally {
          f.value = !1;
        }
      }
    }
    return fe(w), (k, M) => {
      var d, T, S;
      return s(), r("div", xl, [
        l("div", Sl, [
          l("input", {
            class: "ctrl-verify-input",
            type: "text",
            inputmode: "numeric",
            value: m.value,
            placeholder: t.item.placeholder || "请输入验证码",
            disabled: (d = t.field) == null ? void 0 : d.disabled,
            maxlength: ((T = t.item.props) == null ? void 0 : T.maxlength) || 6,
            onInput: v,
            onBlur: b
          }, null, 40, Il),
          l("button", {
            type: "button",
            class: "ctrl-verify-btn",
            disabled: ((S = t.field) == null ? void 0 : S.disabled) || h.value || f.value,
            onClick: O
          }, A(V.value), 9, Al)
        ]),
        g.value ? (s(), r(
          "div",
          Vl,
          A(g.value),
          1
          /* TEXT */
        )) : I("v-if", !0)
      ]);
    };
  }
}), Dl = /* @__PURE__ */ N(Fl, [["__scopeId", "data-v-53229668"]]), Ml = { class: "ctrl-upload-wrap" }, Pl = { class: "ctrl-upload" }, Ol = ["src"], jl = ["onClick"], Rl = {
  key: 0,
  class: "ctrl-upload-add"
}, Ll = { class: "ctrl-upload-hint" }, Nl = ["multiple"], Bl = {
  key: 0,
  class: "ctrl-upload-error"
}, El = /* @__PURE__ */ L({
  __name: "ImageUploadControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var V;
    const e = t, y = n, u = q(ae, null), m = D(o((V = e.field) == null ? void 0 : V.value)), p = D(!1), f = D("");
    G(
      () => {
        var v;
        return (v = e.field) == null ? void 0 : v.value;
      },
      (v) => {
        m.value = o(v);
      }
    );
    const g = C(() => {
      var v;
      return Number((v = e.item.props) == null ? void 0 : v.maxCount) || 1;
    }), a = C(
      () => {
        var v;
        return m.value.length < g.value && !((v = e.field) != null && v.disabled) && !p.value;
      }
    );
    function o(v) {
      return Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v == "string" && v ? [v] : [];
    }
    async function i(v) {
      var c;
      const b = v.target, w = Array.from(b.files || []);
      if (b.value = "", !w.length || (c = e.field) != null && c.disabled) return;
      const P = g.value - m.value.length, O = w.slice(0, Math.max(0, P));
      if (O.length) {
        f.value = "", p.value = !0;
        try {
          const k = te(u);
          let M;
          if (k != null && k.uploadFile) {
            const d = [];
            for (const T of O) {
              const S = await k.uploadFile(
                { name: T.name, size: T.size, raw: T },
                { item: e.item }
              );
              if (!(S != null && S.url)) throw new Error("上传未返回 url");
              d.push(S.url);
            }
            M = [...m.value, ...d];
          } else
            M = [...m.value, ...O.map((d) => URL.createObjectURL(d))];
          m.value = M, y("change", { value: M, eventType: "pickChange" });
        } catch (k) {
          f.value = (k == null ? void 0 : k.message) || "上传失败";
        } finally {
          p.value = !1;
        }
      }
    }
    function h(v) {
      var w;
      if ((w = e.field) != null && w.disabled) return;
      const b = m.value.filter((P, O) => O !== v);
      m.value = b, y("change", { value: b, eventType: "pickChange" });
    }
    return (v, b) => (s(), r("div", Ml, [
      l("div", Pl, [
        (s(!0), r(
          B,
          null,
          U(m.value, (w, P) => {
            var O;
            return s(), r("div", {
              key: w + P,
              class: "ctrl-upload-thumb"
            }, [
              l("img", {
                src: w,
                alt: ""
              }, null, 8, Ol),
              (O = t.field) != null && O.disabled ? I("v-if", !0) : (s(), r("button", {
                key: 0,
                type: "button",
                class: "ctrl-upload-remove",
                "aria-label": "删除图片",
                onClick: (c) => h(P)
              }, " × ", 8, jl))
            ]);
          }),
          128
          /* KEYED_FRAGMENT */
        )),
        a.value ? (s(), r("label", Rl, [
          b[0] || (b[0] = l(
            "span",
            null,
            "+",
            -1
            /* CACHED */
          )),
          l(
            "span",
            Ll,
            A(p.value ? "…" : t.item.placeholder || "上传"),
            1
            /* TEXT */
          ),
          l("input", {
            type: "file",
            accept: "image/*",
            multiple: g.value > 1,
            hidden: "",
            onChange: i
          }, null, 40, Nl)
        ])) : I("v-if", !0)
      ]),
      f.value ? (s(), r(
        "div",
        Bl,
        A(f.value),
        1
        /* TEXT */
      )) : I("v-if", !0)
    ]));
  }
}), Ul = /* @__PURE__ */ N(El, [["__scopeId", "data-v-f549efb4"]]), Hl = { class: "ctrl-slider" }, Kl = ["min", "max", "step", "value", "disabled", "aria-label"], Gl = { class: "ctrl-slider-value" }, zl = /* @__PURE__ */ L({
  __name: "SliderControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var i;
    const e = t, y = n, u = C(() => {
      var h;
      return Number(((h = e.item.props) == null ? void 0 : h.min) ?? 0);
    }), m = C(() => {
      var h;
      return Number(((h = e.item.props) == null ? void 0 : h.max) ?? 100);
    }), p = C(() => {
      var h;
      return Number(((h = e.item.props) == null ? void 0 : h.step) ?? 1);
    }), f = D(g((i = e.field) == null ? void 0 : i.value, u.value));
    G(
      () => {
        var h;
        return (h = e.field) == null ? void 0 : h.value;
      },
      (h) => {
        f.value = g(h, u.value);
      }
    );
    function g(h, V) {
      const v = Number(h);
      return Number.isFinite(v) ? v : V;
    }
    function a(h) {
      f.value = Number(h.target.value);
    }
    function o(h) {
      const V = Number(h.target.value);
      f.value = V, y("change", { value: V, eventType: "pickChange" });
    }
    return (h, V) => {
      var v;
      return s(), r("div", Hl, [
        l("input", {
          class: "ctrl-slider-input",
          type: "range",
          min: u.value,
          max: m.value,
          step: p.value,
          value: f.value,
          disabled: (v = t.field) == null ? void 0 : v.disabled,
          "aria-label": t.item.label || "滑块",
          onInput: a,
          onChange: o
        }, null, 40, Kl),
        l(
          "span",
          Gl,
          A(f.value),
          1
          /* TEXT */
        )
      ]);
    };
  }
}), Yl = /* @__PURE__ */ N(zl, [["__scopeId", "data-v-ac8f0c27"]]), ql = {
  input: "InputControl",
  textarea: "InputControl",
  number: "InputControl",
  idcard: "InputControl",
  phone: "InputControl",
  bankCard: "InputControl",
  select: "SelectControl",
  cascader: "CascaderControl",
  address: "AddressControl",
  address5: "AddressControl",
  addressPinyin: "AddressControl",
  search: "SearchControl",
  agreement: "AgreementControl",
  task: "TaskControl",
  date: "DateControl",
  dateRange: "DateControl",
  verifyCode: "VerifyCodeControl",
  imageUpload: "ImageUploadControl",
  slider: "SliderControl",
  signature: "TaskControl",
  custom: "InputControl",
  list: "ListControl"
};
function Wl(t, n) {
  return se(t) ? "TaskControl" : ql[n] || "InputControl";
}
function Jl(t, n, e) {
  const y = se(t);
  return y ? {
    ...e || {},
    taskType: t,
    taskCategory: y === "customer" ? "CUSTOMER_TASK" : y === "inline" ? "inline" : "TASKS"
  } : e;
}
function Xl(t) {
  if (typeof t != "object" || t === null)
    return { value: t };
  const n = t.value !== void 0 ? t.value : t, e = t.eventType, { value: y, eventType: u, ...m } = t;
  return Object.keys(m).length > 0 ? { value: n, eventType: e, extraFields: m } : { value: n, eventType: e };
}
const Ql = ["data-label-position", "data-field-key"], Zl = {
  key: 0,
  class: "form-error"
}, ea = {
  key: 1,
  class: "form-icon"
}, ta = { key: 0 }, la = { key: 1 }, aa = { key: 2 }, na = /* @__PURE__ */ L({
  __name: "FormItem",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = q("customControls", {}), y = q("themeLabelPosition", void 0), u = {
      InputControl: xe,
      SelectControl: Pe,
      CascaderControl: ze,
      SearchControl: tt,
      AddressControl: vt,
      AgreementControl: gt,
      TaskControl: il,
      ListControl: kl,
      DateControl: wl,
      VerifyCodeControl: Dl,
      ImageUploadControl: Ul,
      SliderControl: Yl
    }, m = C(() => {
      const a = Jl(
        n.item.key,
        n.item.type,
        n.item.raw.props || {}
      );
      return a === n.item.raw.props ? n.item : {
        ...n.item,
        raw: {
          ...n.item.raw,
          props: a
        }
      };
    }), p = C(
      () => {
        var a;
        return ye(
          (a = n.item.raw) == null ? void 0 : a.labelPosition,
          te(y)
        );
      }
    ), f = C(() => {
      var o;
      if (n.item.type === "custom") {
        const i = (o = n.item.raw) == null ? void 0 : o.customRender;
        if (i && e[i])
          return e[i];
        if (i && typeof i != "string")
          return i;
      }
      const a = Wl(n.item.key, n.item.type);
      return u[a];
    });
    function g(a) {
      const { value: o, eventType: i, extraFields: h } = Xl(a);
      n.formCore.setControlData(n.item.key, o, {
        eventType: i,
        ...h ? { extraFields: h } : {}
      });
    }
    return (a, o) => {
      var i, h;
      return s(), r("div", {
        class: R(["form-item", {
          "form-item-error": (i = t.field) == null ? void 0 : i.errMsg,
          "form-item--top": p.value === "top",
          "form-item--left": p.value === "left"
        }]),
        "data-label-position": p.value,
        "data-field-key": t.item.key
      }, [
        t.item.hideLabel ? I("v-if", !0) : (s(), r(
          "label",
          {
            key: 0,
            class: R(["form-label", { required: t.item.required }])
          },
          A(t.item.label),
          3
          /* TEXT, CLASS */
        )),
        l(
          "div",
          {
            class: R(["form-control", { "form-control-full": t.item.hideLabel }])
          },
          [
            (s(), J(ee(f.value), {
              item: m.value.raw,
              field: t.field,
              formCore: t.formCore,
              onChange: g
            }, null, 40, ["item", "field", "formCore"])),
            (h = t.field) != null && h.errMsg ? (s(), r(
              "div",
              Zl,
              A(t.field.errMsg),
              1
              /* TEXT */
            )) : I("v-if", !0)
          ],
          2
          /* CLASS */
        ),
        t.item.rightIcon && !t.item.hideLabel && p.value === "left" ? (s(), r("span", ea, [
          t.item.rightIcon === "arrow" ? (s(), r("span", ta, "›")) : t.item.rightIcon === "location" ? (s(), r("span", la, "📍")) : t.item.rightIcon === "search" ? (s(), r("span", aa, "🔍")) : I("v-if", !0)
        ])) : I("v-if", !0)
      ], 10, Ql);
    };
  }
}), ie = /* @__PURE__ */ N(na, [["__scopeId", "data-v-177bcff2"]]), oa = { class: "form-group" }, sa = { class: "group-body" }, ia = /* @__PURE__ */ L({
  __name: "FormGroup",
  props: {
    group: {},
    fields: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = q(
      "FormItemComponent",
      void 0
    ), y = C(
      () => e ? te(e) : ie
    ), u = C(
      () => n.group.items.filter((m) => {
        const p = n.fields[m.key];
        return !p || p.visible;
      })
    );
    return (m, p) => (s(), r("div", oa, [
      l("div", sa, [
        (s(!0), r(
          B,
          null,
          U(u.value, (f) => (s(), J(ee(y.value), {
            key: f.key,
            item: f,
            field: t.fields[f.key],
            formCore: t.formCore
          }, null, 8, ["item", "field", "formCore"]))),
          128
          /* KEYED_FRAGMENT */
        ))
      ])
    ]));
  }
}), ra = /* @__PURE__ */ N(ia, [["__scopeId", "data-v-83eda13b"]]), ca = ["data-shell", "data-label-align", "data-content-align"], ua = {
  key: 0,
  class: "form-render__title"
}, da = /* @__PURE__ */ L({
  __name: "FormRender",
  props: {
    groups: {},
    fields: {},
    formCore: {},
    customControls: {},
    labelPosition: {},
    title: {},
    labelAlign: {},
    labelWidth: {},
    contentAlign: {},
    FormGroupComponent: {},
    FormItemComponent: {},
    hostHandlers: {}
  },
  setup(t) {
    const n = t, e = C(() => n.labelAlign === "left" || n.labelAlign === "right" || n.labelAlign === "top" ? n.labelAlign : n.labelPosition === "top" ? "top" : (n.labelPosition === "left", "left")), y = C(
      () => e.value === "top" ? "top" : "left"
    );
    z("customControls", n.customControls || {}), z("themeLabelPosition", y), z("formUiLayout", C(() => ({
      labelAlign: e.value,
      labelWidth: n.labelWidth ?? "81px",
      contentAlign: n.contentAlign ?? "left"
    }))), z(
      "FormItemComponent",
      C(() => n.FormItemComponent || ie)
    ), z(
      ae,
      C(() => n.hostHandlers ?? null)
    );
    const u = C(() => n.FormGroupComponent || ra);
    return (m, p) => (s(), r("div", {
      class: "form-render",
      "data-shell": t.FormGroupComponent ? "override" : "default",
      "data-label-align": e.value,
      "data-content-align": t.contentAlign || "left"
    }, [
      t.title ? (s(), r(
        "div",
        ua,
        A(t.title),
        1
        /* TEXT */
      )) : I("v-if", !0),
      (s(!0), r(
        B,
        null,
        U(t.groups, (f) => (s(), J(ee(u.value), {
          key: f.key,
          group: f,
          fields: t.fields,
          formCore: t.formCore
        }, null, 8, ["group", "fields", "formCore"]))),
        128
        /* KEYED_FRAGMENT */
      )),
      me(m.$slots, "footer", {}, void 0, !0)
    ], 8, ca));
  }
}), ha = /* @__PURE__ */ N(da, [["__scopeId", "data-v-c936694c"]]);
function ga(t, n, e) {
  const y = ke(t, void 0, e), u = pe({
    groups: y.groups,
    fields: {}
  });
  function m() {
    const a = {};
    for (const o of Object.keys(n.fields))
      a[o] = { ...n.fields[o] };
    Object.assign(u.fields, a);
  }
  function p() {
    m();
    const a = {};
    for (const o of Object.keys(n.fields))
      a[o] = n.fields[o];
    y.update(a), u.groups.splice(0, u.groups.length, ...y.groups);
  }
  n.on("afterChange", p);
  function f() {
    n.off("afterChange", p);
  }
  he() && ge(f), m();
  const g = {};
  for (const a of Object.keys(n.fields))
    g[a] = n.fields[a];
  return y.update(g), u.groups = y.groups, { groups: u.groups, fields: u.fields, formCore: n, destroy: f };
}
export {
  ra as FormGroup,
  ie as FormItem,
  ha as FormRender,
  ba as setTaskHandlers,
  ga as useFormRender
};

import { defineComponent as U, ref as P, watch as ee, computed as b, openBlock as s, createElementBlock as i, createCommentVNode as x, createElementVNode as l, normalizeClass as q, toDisplayString as $, createVNode as se, Transition as ie, withCtx as le, withModifiers as ne, Fragment as z, renderList as J, createBlock as te, Teleport as Pe, normalizeStyle as re, createTextVNode as Q, withDirectives as Ee, vModelText as Fe, useCssVars as Re, nextTick as De, resolveDynamicComponent as ce, inject as ae, onBeforeUnmount as Ne, unref as oe, provide as W, renderSlot as be, shallowRef as Le, reactive as _e, onUnmounted as Ce, mergeProps as je, getCurrentInstance as Be } from "vue";
import { FormCore as ye } from "@agentprismform/core";
import { resolveLabelPosition as Ke, createFormRenderState as $e } from "@agentprismform/render";
import { createFetchHostHandlers as Cn } from "@agentprismform/render";
import { FORM_UI_HOST_HANDLERS_KEY as ue, normalizeModernLocale as qe, resolveModernThemeVars as Ue, getModernShellComponents as He, MODERN_SHELL_SKIN_KEY as Ye, MODERN_THEME_OVERRIDE_KEY as ze, MODERN_COLLAPSIBLE_KEY as Ge, MODERN_KEYBOARD_POLICY_KEY as We, MODERN_READONLY_KEY as Je, MODERN_TELEMETRY_KEY as Xe, MODERN_LOCALE_KEY as Qe, MODERN_CUSTOM_CONTROLS_KEY as Ze, computeFormProgress as et } from "@agentprismform/render-ui";
import { completeTask as Z, getTaskHandlers as tt, classifyTask as lt, resolveTaskByKey as Te } from "@agentprismform/render-task";
import { setTaskHandlers as Tn } from "@agentprismform/render-task";
const at = { class: "ctrl-input-wrapper" }, nt = ["value", "placeholder", "disabled", "maxlength"], ot = ["type", "value", "placeholder", "disabled", "maxlength"], st = /* @__PURE__ */ U({
  __name: "InputControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var g;
    const e = t, r = n, f = P(((g = e.field) == null ? void 0 : g.value) || "");
    ee(() => {
      var a;
      return (a = e.field) == null ? void 0 : a.value;
    }, (a) => {
      f.value = a || "";
    });
    const p = b(() => e.item.type === "textarea");
    function m(a) {
      const o = a.target;
      f.value = o.value;
    }
    function h(a) {
      var y;
      const c = ((y = a.target.value) == null ? void 0 : y.trim()) || "";
      f.value = c, r("change", { value: c, eventType: "inputBlur" });
    }
    return (a, o) => {
      var c, y, O, d, T;
      return s(), i("div", at, [
        p.value ? (s(), i("textarea", {
          key: 0,
          class: "ctrl-input ctrl-textarea",
          value: f.value,
          placeholder: t.item.placeholder || "请输入",
          disabled: (c = t.field) == null ? void 0 : c.disabled,
          maxlength: (y = t.item.props) == null ? void 0 : y.maxlength,
          rows: "3",
          onInput: m,
          onBlur: h
        }, null, 40, nt)) : (s(), i("input", {
          key: 1,
          class: "ctrl-input",
          type: t.item.type === "number" ? "number" : t.item.type === "phone" ? "tel" : "text",
          value: f.value,
          placeholder: t.item.placeholder || "请输入",
          disabled: (O = t.field) == null ? void 0 : O.disabled,
          maxlength: (d = t.item.props) == null ? void 0 : d.maxlength,
          onInput: m,
          onBlur: h
        }, null, 40, ot)),
        (T = t.item.props) != null && T.guideText ? (s(), i("span", {
          key: 2,
          class: "ctrl-guide",
          onClick: o[0] || (o[0] = (A) => r("change", { eventType: "guideClick" }))
        }, "查看示例")) : x("v-if", !0)
      ]);
    };
  }
}), H = (t, n) => {
  const e = t.__vccOpts || t;
  for (const [r, f] of n)
    e[r] = f;
  return e;
}, it = /* @__PURE__ */ H(st, [["__scopeId", "data-v-374180c5"]]), rt = { class: "ctrl-select" }, ct = { class: "panel-header" }, ut = { class: "panel-title" }, dt = {
  class: "panel-body",
  role: "listbox"
}, vt = ["aria-selected", "onClick"], ft = { class: "option-text" }, mt = /* @__PURE__ */ U({
  __name: "SelectControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = P(!1), p = b(() => {
      var O, d;
      const c = ((O = e.item) == null ? void 0 : O.initOptions) || [], y = (d = e.field) == null ? void 0 : d.value;
      return y ? c.map((T) => {
        var A;
        return {
          ...T,
          _selected: ((A = e.item.props) == null ? void 0 : A.isSingle) !== !1 ? (y == null ? void 0 : y.code) === T.code : Array.isArray(y) ? y.some((L) => L.code === T.code) : y === T.code
        };
      }) : c;
    }), m = b(() => {
      var y, O;
      const c = (y = e.field) == null ? void 0 : y.value;
      return c ? typeof c == "object" && c.name ? c.name : (O = e.field) != null && O.showValue ? e.field.showValue : String(c) : "";
    }), h = b(() => {
      var c;
      return ((c = e.item.props) == null ? void 0 : c.dialogTitle) || "请选择";
    });
    function g() {
      var c;
      (c = e.field) != null && c.disabled || (f.value = !0);
    }
    function a() {
      f.value = !1;
    }
    function o(c) {
      var O;
      ((O = e.item.props) == null ? void 0 : O.isSingle) !== !1 && (r("change", { value: { code: c.code, name: c.name }, eventType: "pickChange" }), f.value = !1);
    }
    return (c, y) => {
      var O;
      return s(), i("div", rt, [
        x(" 触发器 "),
        l(
          "div",
          {
            class: q(["select-trigger", { disabled: (O = t.field) == null ? void 0 : O.disabled, placeholder: !m.value }]),
            onClick: g
          },
          [
            l(
              "span",
              null,
              $(m.value || t.item.placeholder || "请选择"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        x(" 遮罩 + 底部弹窗 "),
        se(ie, { name: "panel" }, {
          default: le(() => [
            f.value ? (s(), i("div", {
              key: 0,
              class: "select-overlay",
              onClick: a
            }, [
              l("div", {
                class: "select-panel",
                role: "dialog",
                "aria-label": "选择选项",
                onClick: y[0] || (y[0] = ne(() => {
                }, ["stop"]))
              }, [
                x(" 头部 "),
                l("div", ct, [
                  l(
                    "span",
                    ut,
                    $(h.value),
                    1
                    /* TEXT */
                  ),
                  l("button", {
                    class: "panel-close",
                    onClick: a,
                    "aria-label": "关闭"
                  }, "×")
                ]),
                x(" 选项列表 "),
                l("div", dt, [
                  (s(!0), i(
                    z,
                    null,
                    J(p.value, (d) => (s(), i("div", {
                      key: d.code,
                      class: q(["option-card", { "option-selected": d._selected }]),
                      role: "option",
                      "aria-selected": d._selected,
                      onClick: (T) => o(d)
                    }, [
                      l(
                        "span",
                        ft,
                        $(d.name),
                        1
                        /* TEXT */
                      ),
                      l(
                        "span",
                        {
                          class: q(["option-btn", { "option-btn-selected": d._selected }])
                        },
                        $(d._selected ? "✓ 已选" : "选择"),
                        3
                        /* TEXT, CLASS */
                      )
                    ], 10, vt))),
                    128
                    /* KEYED_FRAGMENT */
                  ))
                ]),
                x(" iOS 安全区占位 "),
                y[1] || (y[1] = l(
                  "div",
                  { class: "safe-area-bottom" },
                  null,
                  -1
                  /* CACHED */
                ))
              ])
            ])) : x("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), pt = /* @__PURE__ */ H(mt, [["__scopeId", "data-v-482cf928"]]), ht = { class: "ctrl-cascader" }, gt = ["aria-label"], yt = { class: "panel-header" }, kt = { class: "panel-title" }, bt = {
  key: 0,
  class: "panel-path"
}, _t = {
  class: "panel-body",
  role: "listbox"
}, Ct = ["onClick"], $t = { class: "option-text" }, Tt = {
  key: 0,
  class: "option-arrow"
}, wt = {
  key: 0,
  class: "option-empty"
}, St = /* @__PURE__ */ U({
  __name: "CascaderControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = P(!1), p = P([]), m = b(() => {
      var d;
      return ((d = e.item) == null ? void 0 : d.initOptions) || [];
    }), h = b(() => {
      var d;
      return p.value.length === 0 ? m.value : ((d = p.value[p.value.length - 1]) == null ? void 0 : d.child) || [];
    }), g = b(() => {
      var T, A;
      const d = (T = e.field) == null ? void 0 : T.value;
      if (!d) return "";
      if (typeof d == "object" && d !== null) {
        if (Array.isArray(d.pathNames)) return d.pathNames.join(" / ");
        if (d.name) return String(d.name);
        if (d.showValue) return String(d.showValue);
      }
      return (A = e.field) != null && A.showValue ? String(e.field.showValue) : String(d);
    }), a = b(() => {
      var d;
      return ((d = e.item.props) == null ? void 0 : d.dialogTitle) || e.item.label || "请选择";
    });
    function o() {
      var d;
      (d = e.field) != null && d.disabled || (p.value = [], f.value = !0);
    }
    function c() {
      f.value = !1;
    }
    function y(d) {
      const T = [...p.value, d];
      if (d.child && d.child.length > 0) {
        p.value = T;
        return;
      }
      r("change", {
        value: {
          code: d.code,
          name: d.name,
          pathCodes: T.map((A) => A.code),
          pathNames: T.map((A) => A.name)
        },
        eventType: "pickChange"
      }), f.value = !1;
    }
    function O() {
      p.value = p.value.slice(0, -1);
    }
    return (d, T) => {
      var A;
      return s(), i("div", ht, [
        l(
          "div",
          {
            class: q(["cascader-trigger", { disabled: (A = t.field) == null ? void 0 : A.disabled, placeholder: !g.value }]),
            onClick: o
          },
          [
            l(
              "span",
              null,
              $(g.value || t.item.placeholder || "请选择"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        se(ie, { name: "panel" }, {
          default: le(() => [
            f.value ? (s(), i("div", {
              key: 0,
              class: "cascader-overlay",
              onClick: c
            }, [
              l("div", {
                class: "cascader-panel",
                role: "dialog",
                "aria-label": a.value,
                onClick: T[0] || (T[0] = ne(() => {
                }, ["stop"]))
              }, [
                l("div", yt, [
                  p.value.length ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "panel-back",
                    "aria-label": "返回上一级",
                    onClick: O
                  }, " ‹ ")) : x("v-if", !0),
                  l(
                    "span",
                    kt,
                    $(a.value),
                    1
                    /* TEXT */
                  ),
                  l("button", {
                    type: "button",
                    class: "panel-close",
                    "aria-label": "关闭",
                    onClick: c
                  }, "×")
                ]),
                p.value.length ? (s(), i(
                  "div",
                  bt,
                  $(p.value.map((L) => L.name).join(" / ")),
                  1
                  /* TEXT */
                )) : x("v-if", !0),
                l("div", _t, [
                  (s(!0), i(
                    z,
                    null,
                    J(h.value, (L) => {
                      var R;
                      return s(), i("div", {
                        key: L.code,
                        class: "option-card",
                        role: "option",
                        onClick: (u) => y(L)
                      }, [
                        l(
                          "span",
                          $t,
                          $(L.name),
                          1
                          /* TEXT */
                        ),
                        (R = L.child) != null && R.length ? (s(), i("span", Tt, "›")) : x("v-if", !0)
                      ], 8, Ct);
                    }),
                    128
                    /* KEYED_FRAGMENT */
                  )),
                  h.value.length ? x("v-if", !0) : (s(), i("div", wt, "暂无选项"))
                ]),
                T[1] || (T[1] = l(
                  "div",
                  { class: "safe-area-bottom" },
                  null,
                  -1
                  /* CACHED */
                ))
              ], 8, gt)
            ])) : x("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), xt = /* @__PURE__ */ H(St, [["__scopeId", "data-v-aa1f3d82"]]), At = { class: "ctrl-search" }, It = ["value", "placeholder", "disabled"], Mt = {
  key: 0,
  class: "search-icon loading"
}, Ot = ["onClick"], Vt = { class: "result-name" }, Pt = {
  key: 0,
  class: "result-code"
}, Et = {
  key: 0,
  class: "search-hint"
}, Ft = /* @__PURE__ */ U({
  __name: "SearchControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = P(""), p = P([]), m = P(!1), h = P(!1), g = P(!1), a = b(() => {
      var u;
      return ((u = e.item.props) == null ? void 0 : u.searchApi) || "";
    }), o = P(null), c = P({});
    ee(() => {
      var u;
      return (u = e.field) == null ? void 0 : u.value;
    }, (u) => {
      g.value || (u && typeof u == "object" && u.name ? f.value = u.name : typeof u == "string" && u ? f.value = u : f.value = "");
    }, { immediate: !0 }), b(() => {
      var k, V;
      const u = (k = e.field) == null ? void 0 : k.value;
      return u ? typeof u == "object" && u.name ? u.name : (V = e.field) != null && V.showValue ? e.field.showValue : String(u) : "";
    });
    function y() {
      if (!o.value) return;
      const u = o.value.getBoundingClientRect();
      c.value = {
        position: "fixed",
        top: `${u.bottom + 2}px`,
        left: `${u.left}px`,
        width: `${u.width}px`
      };
    }
    let O = null;
    function d(u) {
      const k = u.target;
      f.value = k.value, g.value = !0, O && clearTimeout(O), O = setTimeout(() => {
        f.value.trim() ? T(f.value.trim()) : (p.value = [], m.value = !1);
      }, 200);
    }
    async function T(u) {
      if (a.value) {
        h.value = !0;
        try {
          const k = await e.formCore.fetchApi(a.value, { keywords: u }), V = Array.isArray(k) ? k : (k == null ? void 0 : k.data) || (k == null ? void 0 : k.list) || [];
          p.value = V, V.length > 0 && (y(), m.value = !0);
        } catch {
          p.value = [], m.value = !1;
        } finally {
          h.value = !1;
        }
      }
    }
    function A(u) {
      r("change", { value: u.name, eventType: "searchChange" }), f.value = u.name, g.value = !1, m.value = !1;
    }
    function L() {
      p.value.length > 0 && f.value && (y(), m.value = !0);
    }
    function R() {
      m.value = !1, p.value = [], g.value && r("change", { value: f.value.trim(), eventType: "inputBlur" }), g.value = !1;
    }
    return (u, k) => {
      var V;
      return s(), i("div", At, [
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
              value: f.value,
              placeholder: t.item.placeholder || "请输入关键词搜索",
              disabled: (V = t.field) == null ? void 0 : V.disabled,
              onInput: d,
              onFocus: L,
              onBlur: R
            }, null, 40, It),
            h.value ? (s(), i("span", Mt, "⏳")) : x("v-if", !0)
          ],
          512
          /* NEED_PATCH */
        ),
        x(" 下拉结果列表 — Teleport 到 body，fixed 定位避免被父容器裁剪 "),
        (s(), te(Pe, { to: "body" }, [
          m.value && p.value.length > 0 ? (s(), i(
            "div",
            {
              key: 0,
              class: "search-dropdown",
              style: re(c.value)
            },
            [
              (s(!0), i(
                z,
                null,
                J(p.value, (v) => (s(), i("div", {
                  key: v.code,
                  class: "search-result-item",
                  onMousedown: k[0] || (k[0] = ne(() => {
                  }, ["prevent"])),
                  onClick: (_) => A(v)
                }, [
                  l(
                    "span",
                    Vt,
                    $(v.name),
                    1
                    /* TEXT */
                  ),
                  v.code ? (s(), i(
                    "span",
                    Pt,
                    $(v.code),
                    1
                    /* TEXT */
                  )) : x("v-if", !0)
                ], 40, Ot))),
                128
                /* KEYED_FRAGMENT */
              ))
            ],
            4
            /* STYLE */
          )) : x("v-if", !0)
        ])),
        a.value ? x("v-if", !0) : (s(), i("div", Et, " ⚠ 未配置 searchApi "))
      ]);
    };
  }
}), Rt = /* @__PURE__ */ H(Ft, [["__scopeId", "data-v-a6381693"]]), Dt = { class: "ctrl-address" }, Nt = { class: "addr-hd" }, Lt = { class: "addr-crumbs" }, jt = ["onClick"], Bt = { class: "addr-body" }, Kt = {
  key: 0,
  class: "addr-loading"
}, qt = ["onClick"], Ut = {
  key: 0,
  class: "addr-check"
}, Ht = {
  key: 1,
  class: "addr-empty"
}, Yt = /* @__PURE__ */ U({
  __name: "AddressControl",
  props: {
    item: {},
    field: {},
    formCore: {},
    onFetchLinkage: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = b(() => {
      var v, _;
      return ((_ = (v = e.item) == null ? void 0 : v.props) == null ? void 0 : _.linkageUrl) || "service/geo_code";
    }), p = b(() => {
      var v, _;
      return ((_ = (v = e.item) == null ? void 0 : v.props) == null ? void 0 : _.mapLevel) || 3;
    }), m = P(!1), h = P(0), g = P(!1), a = P(!1), o = P([]), c = P([{ adcode: "", name: "请选择" }]), y = /* @__PURE__ */ new Map(), O = b(() => {
      var _, I, w;
      const v = (_ = e.field) == null ? void 0 : _.value;
      if (Array.isArray(v) && v.length) return v.map((M) => M.name).join("");
      if ((I = e.field) != null && I.showValue) return e.field.showValue;
      if (v && typeof v == "object") {
        const M = [v.province, v.city, v.country].filter(Boolean);
        if (M.length) return M.join("");
      }
      return (w = e.field) != null && w.province ? [e.field.province, e.field.city, e.field.country].filter(Boolean).join("") : typeof v == "string" && v ? v : "";
    }), d = b(() => c.value.slice(0, p.value));
    function T() {
      var v;
      return e.onFetchLinkage ? e.onFetchLinkage : (v = e.formCore) != null && v._linkageFetcher ? e.formCore._linkageFetcher : async () => ({ data: [] });
    }
    async function A(v) {
      var M, S, C;
      g.value = !0;
      const _ = T(), I = c.value.filter((j) => j.adcode), w = {
        province_code: ((M = I[0]) == null ? void 0 : M.adcode) || "",
        city_code: ((S = I[1]) == null ? void 0 : S.adcode) || "",
        district_code: ((C = I[2]) == null ? void 0 : C.adcode) || ""
      };
      try {
        const j = await _(w, f.value);
        if (j.data === null) {
          c.value = c.value.filter((K) => K.adcode), a.value = !0, g.value = !1, V();
          return;
        }
        o.value = j.data || [];
        const G = v || w.district_code || w.city_code || w.province_code || "root";
        o.value.length > 0 && y.set(G, o.value);
      } catch {
      } finally {
        g.value = !1;
      }
    }
    function L() {
      var I, w;
      if ((I = e.field) != null && I.disabled) return;
      h.value = 0;
      const v = (w = e.field) == null ? void 0 : w.value;
      Array.isArray(v) && v.length && v[0].code ? (c.value = v.map((M) => ({ adcode: M.code, name: M.name })), a.value = c.value.length >= 2) : (c.value = [{ adcode: "", name: "请选择" }], a.value = !1), m.value = !0;
      const _ = y.get("root");
      _ ? o.value = _ : A("root");
    }
    function R() {
      m.value = !1;
    }
    function u(v) {
      if (g.value || !v.adcode) return;
      const _ = { 71e4: 1, 81e4: 2, 82e4: 2 }, I = [...c.value];
      v.brother = o.value, I[h.value] = v;
      const w = _[v.adcode];
      if (w !== void 0) {
        I.splice(w, I.length - w), c.value = I.filter((C) => C.adcode), a.value = !0, V();
        return;
      }
      if (h.value < p.value - 1 && (I[h.value + 1] = { adcode: "", name: "" }, I.splice(h.value + 2)), h.value += 1, c.value = I.slice(0, p.value), I.filter((C) => C.adcode).length >= p.value) {
        a.value = !0, V();
        return;
      }
      const S = y.get(v.adcode);
      S ? o.value = S : A(v.adcode);
    }
    function k(v) {
      var w;
      h.value = v, a.value = !1;
      const _ = c.value.slice(0, v + 1);
      _[v].adcode || (_[v] = { adcode: "", name: "请选择" }), c.value = _;
      const I = c.value[v];
      if (I.adcode && I.brother)
        o.value = I.brother;
      else {
        const M = v > 0 ? (w = c.value[v - 1]) == null ? void 0 : w.adcode : "root", S = y.get(M);
        S ? o.value = S : A(M);
      }
    }
    function V() {
      const v = c.value.filter((w) => w.adcode);
      if (v.length === 0) return;
      const _ = v.map((w) => ({ code: w.adcode, name: w.name })), I = { showValue: "" };
      _.forEach((w, M) => {
        I.showValue += w.name, M === 0 && (I.province_code = w.code, I.province = w.name), M === 1 && (I.city_code = w.code, I.city = w.name), M === 2 && (I.country_code = w.code, I.country = w.name);
      }), r("change", { value: _, eventType: "pickChange", ...I }), m.value = !1;
    }
    return ee(() => {
      var v;
      return (v = e.field) == null ? void 0 : v.value;
    }, (v) => {
      !m.value && Array.isArray(v) && v.length && (c.value = v.map((_) => ({ adcode: _.code, name: _.name })));
    }), (v, _) => {
      var I;
      return s(), i("div", Dt, [
        l(
          "div",
          {
            class: q(["address-trigger", { disabled: (I = t.field) == null ? void 0 : I.disabled, placeholder: !O.value }]),
            onClick: L
          },
          [
            l(
              "span",
              null,
              $(O.value || t.item.placeholder || "请选择省市区"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        se(ie, { name: "addr-fade" }, {
          default: le(() => [
            m.value ? (s(), i("div", {
              key: 0,
              class: "addr-mask",
              onClick: R
            }, [
              se(ie, { name: "addr-slide" }, {
                default: le(() => [
                  m.value ? (s(), i("div", {
                    key: 0,
                    class: "addr-panel",
                    onClick: _[1] || (_[1] = ne(() => {
                    }, ["stop"]))
                  }, [
                    l("div", Nt, [
                      l("span", {
                        class: "addr-hd-cancel",
                        onClick: R
                      }, "取消"),
                      _[2] || (_[2] = l(
                        "span",
                        { class: "addr-hd-title" },
                        "选择地址",
                        -1
                        /* CACHED */
                      )),
                      l(
                        "span",
                        {
                          class: q(["addr-hd-ok", { on: a.value }]),
                          onClick: _[0] || (_[0] = (w) => a.value ? V() : null)
                        },
                        "确定",
                        2
                        /* CLASS */
                      )
                    ]),
                    l("div", Lt, [
                      (s(!0), i(
                        z,
                        null,
                        J(d.value, (w, M) => (s(), i(
                          z,
                          { key: M },
                          [
                            l(
                              "span",
                              {
                                class: q(["addr-dot", { cur: M === h.value, done: !!w.adcode && M < h.value }])
                              },
                              null,
                              2
                              /* CLASS */
                            ),
                            l("span", {
                              class: q(["addr-label", { cur: M === h.value, done: !!w.adcode }]),
                              onClick: (S) => w.adcode ? k(M) : null
                            }, $(w.adcode ? w.name : "请选择"), 11, jt),
                            M < d.value.length - 1 ? (s(), i(
                              "span",
                              {
                                key: 0,
                                class: q(["addr-line", { done: !!w.adcode && M < h.value }])
                              },
                              null,
                              2
                              /* CLASS */
                            )) : x("v-if", !0)
                          ],
                          64
                          /* STABLE_FRAGMENT */
                        ))),
                        128
                        /* KEYED_FRAGMENT */
                      ))
                    ]),
                    l("div", Bt, [
                      g.value ? (s(), i("div", Kt, [..._[3] || (_[3] = [
                        l(
                          "span",
                          { class: "addr-spinner" },
                          null,
                          -1
                          /* CACHED */
                        ),
                        Q(
                          "加载中...",
                          -1
                          /* CACHED */
                        )
                      ])])) : x("v-if", !0),
                      (s(!0), i(
                        z,
                        null,
                        J(o.value, (w) => {
                          var M, S;
                          return s(), i("div", {
                            key: w.adcode,
                            class: q(["addr-item", { sel: ((M = c.value[h.value]) == null ? void 0 : M.adcode) === w.adcode }]),
                            onClick: (C) => u(w)
                          }, [
                            l(
                              "span",
                              null,
                              $(w.name),
                              1
                              /* TEXT */
                            ),
                            ((S = c.value[h.value]) == null ? void 0 : S.adcode) === w.adcode ? (s(), i("span", Ut, "✓")) : x("v-if", !0)
                          ], 10, qt);
                        }),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      !g.value && o.value.length === 0 ? (s(), i("div", Ht, "暂无数据")) : x("v-if", !0)
                    ]),
                    _[4] || (_[4] = l(
                      "div",
                      { class: "addr-safe" },
                      null,
                      -1
                      /* CACHED */
                    ))
                  ])) : x("v-if", !0)
                ]),
                _: 1
                /* STABLE */
              })
            ])) : x("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), zt = /* @__PURE__ */ H(Yt, [["__scopeId", "data-v-45782cf9"]]), Gt = { class: "ctrl-agreement" }, Wt = {
  key: 0,
  class: "check-mark"
}, Jt = { class: "agreement-text" }, Xt = /* @__PURE__ */ U({
  __name: "AgreementControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = b(() => {
      var a;
      return ((a = e.item.props) == null ? void 0 : a.trueValue) ?? "true";
    }), p = b(() => {
      var a;
      return ((a = e.item.props) == null ? void 0 : a.falseValue) ?? "";
    }), m = b(() => {
      var o;
      const a = (o = e.field) == null ? void 0 : o.value;
      return a === f.value || a === !0 || a === 1 || a === "1";
    }), h = b(
      () => {
        var a;
        return e.item.label || ((a = e.item.props) == null ? void 0 : a.guideText) || "本人已阅读并同意相关协议";
      }
    );
    function g() {
      var o;
      if ((o = e.field) != null && o.disabled) return;
      const a = m.value ? p.value : f.value;
      r("change", { value: a, eventType: "pickChange" });
    }
    return (a, o) => {
      var c;
      return s(), i("div", Gt, [
        l("label", {
          class: "agreement-row",
          onClick: ne(g, ["prevent"])
        }, [
          l(
            "span",
            {
              class: q(["checkbox", { checked: m.value, disabled: (c = t.field) == null ? void 0 : c.disabled }])
            },
            [
              m.value ? (s(), i("span", Wt, "✓")) : x("v-if", !0)
            ],
            2
            /* CLASS */
          ),
          l(
            "span",
            Jt,
            $(h.value),
            1
            /* TEXT */
          )
        ])
      ]);
    };
  }
}), Qt = /* @__PURE__ */ H(Xt, [["__scopeId", "data-v-27bb52eb"]]), Zt = { class: "task-label" }, el = { class: "modal-card" }, tl = { class: "modal-header" }, ll = { class: "modal-body" }, al = ["onUpdate:modelValue", "placeholder"], nl = /* @__PURE__ */ U({
  __name: "SubFormTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = P(!1), r = P({}), f = b(() => {
      var y;
      const o = (y = n.item.props) == null ? void 0 : y.taskType, c = {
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
      return c[o] || c.default;
    });
    function p() {
      r.value = {}, f.value.forEach((o) => {
        r.value[o.key] = "";
      }), e.value = !0;
    }
    function m() {
      e.value = !1, Z(n.formCore, n.item.key, {
        ...r.value,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function h() {
      e.value = !1;
    }
    function g(o) {
      o.stopPropagation(), o.target === o.currentTarget && h();
    }
    const a = b(() => {
      var c;
      const o = (c = n.field) == null ? void 0 : c.value;
      return o && typeof o == "object" && o._completed;
    });
    return (o, c) => (s(), i("div", {
      class: "task-subform",
      onClick: p
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: a.value }])
        },
        [
          c[0] || (c[0] = l(
            "span",
            { class: "task-icon" },
            "📋",
            -1
            /* CACHED */
          )),
          l(
            "span",
            Zt,
            $(a.value ? "✅ 已完成" : t.item.placeholder || "点击填写子表单"),
            1
            /* TEXT */
          ),
          c[1] || (c[1] = l(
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
      x(" Modal "),
      e.value ? (s(), i("div", {
        key: 0,
        class: "modal-overlay",
        onClick: g
      }, [
        l("div", el, [
          l("div", tl, [
            l(
              "span",
              null,
              $(t.item.label || "子表单"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: h
            }, "✕")
          ]),
          l("div", ll, [
            (s(!0), i(
              z,
              null,
              J(f.value, (y) => (s(), i("div", {
                key: y.key,
                class: "modal-field"
              }, [
                l(
                  "label",
                  null,
                  $(y.label),
                  1
                  /* TEXT */
                ),
                Ee(l("input", {
                  "onUpdate:modelValue": (O) => r.value[y.key] = O,
                  placeholder: y.placeholder,
                  class: "modal-input"
                }, null, 8, al), [
                  [Fe, r.value[y.key]]
                ])
              ]))),
              128
              /* KEYED_FRAGMENT */
            ))
          ]),
          l("div", { class: "modal-footer" }, [
            l("button", {
              class: "btn-cancel",
              onClick: h
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: m
            }, "确认")
          ])
        ])
      ])) : x("v-if", !0)
    ]));
  }
}), ke = /* @__PURE__ */ H(nl, [["__scopeId", "data-v-26040312"]]), ol = { class: "task-label" }, sl = { class: "confirm-card" }, il = { class: "confirm-url" }, rl = /* @__PURE__ */ U({
  __name: "H5JumpTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = P(!1), r = b(() => {
      var a, o;
      return ((a = n.item.props) == null ? void 0 : a.h5link) || ((o = n.item.props) == null ? void 0 : o.taxLink) || "https://example.com/task";
    });
    function f() {
      e.value = !0;
    }
    function p() {
      e.value = !1, setTimeout(() => {
        Z(n.formCore, n.item.key, {
          url: r.value,
          _completed: !0,
          _completedAt: (/* @__PURE__ */ new Date()).toISOString(),
          _mock: "模拟 H5 跳转已返回"
        });
      }, 500);
    }
    function m() {
      e.value = !1;
    }
    function h(a, o) {
      a.stopPropagation(), a.target === a.currentTarget && o();
    }
    const g = b(() => {
      var o;
      const a = (o = n.field) == null ? void 0 : o.value;
      return a && typeof a == "object" && a._completed;
    });
    return (a, o) => (s(), i("div", {
      class: "task-h5",
      onClick: f
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: g.value }])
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
            ol,
            $(g.value ? "✅ 已完成" : t.item.placeholder || "点击跳转 H5 页面"),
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
      x(" 确认弹窗 "),
      e.value ? (s(), i("div", {
        key: 0,
        class: "modal-overlay",
        onClick: o[0] || (o[0] = (c) => h(c, m))
      }, [
        l("div", sl, [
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
            il,
            $(r.value),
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
              onClick: m
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: p
            }, "确认跳转")
          ])
        ])
      ])) : x("v-if", !0)
    ]));
  }
}), cl = /* @__PURE__ */ H(rl, [["__scopeId", "data-v-00ed0590"]]), ul = { class: "task-icon" }, dl = { class: "task-label" }, vl = { class: "sig-card" }, fl = { class: "sig-header" }, ml = { class: "sig-body" }, pl = {
  key: 0,
  class: "sig-placeholder"
}, hl = { class: "sig-footer" }, gl = ["disabled"], yl = { class: "map-card" }, kl = { class: "map-header" }, bl = { class: "native-card" }, _l = { class: "native-icon" }, Cl = { class: "native-title" }, $l = { class: "native-desc" }, Tl = { class: "native-actions" }, wl = /* @__PURE__ */ U({
  __name: "NativeTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    Re((S) => ({
      v278683f3: M.value
    }));
    const n = t, e = b(() => {
      var S;
      return ((S = n.item.props) == null ? void 0 : S.taskType) || "";
    }), r = P(!1), f = P(null), p = P(!1), m = P(null), h = P(!1);
    function g() {
      r.value = !0, h.value = !1, De(() => {
        const S = f.value;
        if (!S) return;
        const C = window.devicePixelRatio || 1, j = S.getBoundingClientRect();
        S.width = j.width * C, S.height = j.height * C;
        const G = S.getContext("2d");
        G.scale(C, C), G.strokeStyle = "#333", G.lineWidth = 3, G.lineCap = "round", G.lineJoin = "round", m.value = G;
      });
    }
    function a(S) {
      const j = f.value.getBoundingClientRect(), G = "touches" in S ? S.touches[0].clientX : S.clientX, K = "touches" in S ? S.touches[0].clientY : S.clientY;
      return { x: G - j.left, y: K - j.top };
    }
    function o(S) {
      S.preventDefault(), p.value = !0, h.value = !0;
      const { x: C, y: j } = a(S);
      m.value.beginPath(), m.value.moveTo(C, j);
    }
    function c(S) {
      if (S.preventDefault(), !p.value) return;
      const { x: C, y: j } = a(S);
      m.value.lineTo(C, j), m.value.stroke();
    }
    function y() {
      p.value = !1;
    }
    function O() {
      const S = f.value;
      m.value.clearRect(0, 0, S.width, S.height), h.value = !1;
    }
    function d() {
      const S = f.value.toDataURL("image/png");
      r.value = !1, Z(n.formCore, n.item.key, {
        signatureDataUrl: S,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function T() {
      r.value = !1;
    }
    const A = P(!1);
    function L() {
      A.value = !0;
    }
    function R() {
      A.value = !1, Z(n.formCore, n.item.key, {
        lng: 116.404 + Math.random() * 0.1,
        lat: 39.915 + Math.random() * 0.1,
        address: `模拟选点地址 ${Date.now()}`,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    const u = P(!1);
    function k() {
      u.value = !0;
    }
    function V() {
      u.value = !1, Z(n.formCore, n.item.key, {
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString(),
        _mock: `已完成原生任务: ${e.value}`
      });
    }
    function v(S, C) {
      S.stopPropagation(), S.target === S.currentTarget && C();
    }
    function _() {
      e.value === "signature" ? g() : e.value === "map" ? L() : k();
    }
    const I = b(() => {
      var C;
      const S = (C = n.field) == null ? void 0 : C.value;
      return S && typeof S == "object" && S._completed;
    }), w = b(() => e.value === "signature" ? "✍️" : e.value === "map" ? "📍" : "📱"), M = b(() => e.value === "signature" ? "#eb2f96" : e.value === "map" ? "#2f54eb" : "#fa8c16");
    return (S, C) => (s(), i("div", {
      class: "task-native",
      onClick: _
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: I.value }])
        },
        [
          l(
            "span",
            ul,
            $(w.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            dl,
            $(I.value ? "✅ 已完成" : t.item.placeholder || `点击完成${t.item.label}`),
            1
            /* TEXT */
          ),
          C[4] || (C[4] = l(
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
      x(" Signature Modal "),
      r.value ? (s(), i("div", {
        key: 0,
        class: "modal-overlay",
        onClick: C[0] || (C[0] = (j) => v(j, T))
      }, [
        l("div", vl, [
          l("div", fl, [
            l(
              "span",
              null,
              $(t.item.label || "手写签名"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: T
            }, "✕")
          ]),
          l("div", ml, [
            l(
              "canvas",
              {
                ref_key: "canvasRef",
                ref: f,
                class: "sig-canvas",
                onMousedown: o,
                onMousemove: c,
                onMouseup: y,
                onMouseleave: y,
                onTouchstart: o,
                onTouchmove: c,
                onTouchend: y
              },
              null,
              544
              /* NEED_HYDRATION, NEED_PATCH */
            ),
            h.value ? x("v-if", !0) : (s(), i("div", pl, "在此处签名"))
          ]),
          l("div", hl, [
            l("button", {
              class: "btn-clear",
              onClick: O
            }, "清除"),
            l("button", {
              class: "btn-confirm-sig",
              onClick: d,
              disabled: !h.value
            }, "确认签名", 8, gl)
          ])
        ])
      ])) : x("v-if", !0),
      x(" Map Modal "),
      A.value ? (s(), i("div", {
        key: 1,
        class: "modal-overlay",
        onClick: C[1] || (C[1] = (j) => v(j, R))
      }, [
        l("div", yl, [
          l("div", kl, [
            l(
              "span",
              null,
              $(t.item.label || "地图选点"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: R
            }, "✕")
          ]),
          C[5] || (C[5] = l(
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
              onClick: R
            }, "在此位置选点")
          ])
        ])
      ])) : x("v-if", !0),
      x(" Generic Native Modal "),
      u.value ? (s(), i("div", {
        key: 2,
        class: "modal-overlay",
        onClick: C[3] || (C[3] = (j) => v(j, () => u.value = !1))
      }, [
        l("div", bl, [
          l(
            "div",
            _l,
            $(w.value),
            1
            /* TEXT */
          ),
          l(
            "div",
            Cl,
            $(t.item.label || "原生页面任务"),
            1
            /* TEXT */
          ),
          C[6] || (C[6] = l(
            "div",
            { class: "native-hint" },
            "（Demo 模拟：实际将拉起原生页面）",
            -1
            /* CACHED */
          )),
          l(
            "div",
            $l,
            "taskType: " + $(e.value),
            1
            /* TEXT */
          ),
          l("div", Tl, [
            l("button", {
              class: "btn-cancel",
              onClick: C[2] || (C[2] = (j) => u.value = !1)
            }, "取消"),
            l("button", {
              class: "btn-confirm-sig",
              onClick: V
            }, "模拟完成")
          ])
        ])
      ])) : x("v-if", !0)
    ]));
  }
}), fe = /* @__PURE__ */ H(wl, [["__scopeId", "data-v-545b0218"]]), Sl = { class: "task-icon" }, xl = { class: "task-label" }, Al = {
  key: 0,
  class: "spinner"
}, Il = {
  key: 1,
  class: "task-arrow"
}, Ml = /* @__PURE__ */ U({
  __name: "ApiTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = P(!1), r = P(""), f = b(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    }), p = b(() => tt()[f.value]);
    async function m() {
      if (!e.value) {
        e.value = !0, r.value = "";
        try {
          if (p.value) {
            const g = await p.value(n.formCore, n.item.key);
            e.value = !1, Z(n.formCore, n.item.key, {
              ...g,
              _completed: !0,
              _completedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          } else
            await new Promise((g) => setTimeout(g, 800)), e.value = !1, Z(n.formCore, n.item.key, {
              code: "00",
              data: { id: `mock_${Date.now()}`, name: `模拟${n.item.label}结果` },
              _completed: !0,
              _completedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
        } catch (g) {
          e.value = !1, r.value = (g == null ? void 0 : g.message) || "请求失败", setTimeout(() => {
            r.value = "";
          }, 3e3);
        }
      }
    }
    const h = b(() => {
      var a;
      const g = (a = n.field) == null ? void 0 : a.value;
      return g && typeof g == "object" && g._completed;
    });
    return (g, a) => (s(), i("div", {
      class: "task-api",
      onClick: m
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: h.value, loading: e.value, error: !!r.value }])
        },
        [
          l(
            "span",
            Sl,
            $(e.value ? "⏳" : r.value ? "⚠️" : "🔌"),
            1
            /* TEXT */
          ),
          l("span", xl, [
            e.value ? (s(), i(
              z,
              { key: 0 },
              [
                Q("请求中...")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : r.value ? (s(), i(
              z,
              { key: 1 },
              [
                Q(
                  $(r.value),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            )) : h.value ? (s(), i(
              z,
              { key: 2 },
              [
                Q("✅ 已完成")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : (s(), i(
              z,
              { key: 3 },
              [
                Q(
                  $(t.item.placeholder || `点击获取${t.item.label}`),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            ))
          ]),
          e.value ? (s(), i("span", Al)) : (s(), i("span", Il, "▸"))
        ],
        2
        /* CLASS */
      )
    ]));
  }
}), Ol = /* @__PURE__ */ H(Ml, [["__scopeId", "data-v-cf22cc05"]]), Vl = { class: "task-icon" }, Pl = { class: "task-label" }, El = {
  key: 0,
  class: "progress-bar"
}, Fl = /* @__PURE__ */ U({
  __name: "CustomerTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = P(!1), r = P(0), f = b(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    });
    function p() {
      if (e.value) return;
      e.value = !0, r.value = 0;
      const g = setInterval(() => {
        r.value += 20, r.value >= 100 && (clearInterval(g), e.value = !1, Z(n.formCore, n.item.key, {
          score: Math.floor(Math.random() * 30) + 70,
          passed: !0,
          _completed: !0,
          _completedAt: (/* @__PURE__ */ new Date()).toISOString()
        }));
      }, 400);
    }
    const m = b(() => {
      var a;
      const g = (a = n.field) == null ? void 0 : a.value;
      return g && typeof g == "object" && g._completed;
    }), h = b(() => f.value === "face_verify_sign" ? "👤" : "📷");
    return (g, a) => (s(), i("div", {
      class: "task-customer",
      onClick: p
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: m.value, loading: e.value }])
        },
        [
          l(
            "span",
            Vl,
            $(h.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            Pl,
            $(e.value ? "检测中..." : m.value ? "✅ 已完成" : t.item.placeholder || `点击启动${t.item.label}`),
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
      x(" Progress overlay "),
      e.value ? (s(), i("div", El, [
        l(
          "div",
          {
            class: "progress-fill",
            style: re({ width: r.value + "%" })
          },
          null,
          4
          /* STYLE */
        )
      ])) : x("v-if", !0)
    ]));
  }
}), Rl = /* @__PURE__ */ H(Fl, [["__scopeId", "data-v-667019ab"]]), Dl = { class: "task-label" }, Nl = { class: "inline-card" }, Ll = { class: "inline-link" }, jl = /* @__PURE__ */ U({
  __name: "InlineTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = P(!1), r = b(() => {
      var a;
      return ((a = n.item.props) == null ? void 0 : a.taxLink) || `https://tax.example.com/copy?id=${Date.now()}`;
    });
    function f() {
      e.value = !0;
    }
    function p() {
      var a;
      e.value = !1, (a = navigator.clipboard) == null || a.writeText(r.value).catch(() => {
      }), Z(n.formCore, n.item.key, {
        copied: !0,
        url: r.value,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function m() {
      e.value = !1;
    }
    function h(a, o) {
      a.stopPropagation(), a.target === a.currentTarget && o();
    }
    const g = b(() => {
      var o;
      const a = (o = n.field) == null ? void 0 : o.value;
      return a && typeof a == "object" && a._completed;
    });
    return (a, o) => (s(), i("div", {
      class: "task-inline",
      onClick: f
    }, [
      l(
        "div",
        {
          class: q(["task-trigger", { completed: g.value }])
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
            Dl,
            $(g.value ? "✅ 已复制" : t.item.placeholder || "复制链接"),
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
      x(" Confirm "),
      e.value ? (s(), i("div", {
        key: 0,
        class: "modal-overlay",
        onClick: o[0] || (o[0] = (c) => h(c, m))
      }, [
        l("div", Nl, [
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
            Ll,
            $(r.value),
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
              onClick: m
            }, "取消"),
            l("button", {
              class: "btn-confirm",
              onClick: p
            }, "复制并完成")
          ])
        ])
      ])) : x("v-if", !0)
    ]));
  }
}), Bl = /* @__PURE__ */ H(jl, [["__scopeId", "data-v-6f3a6e2d"]]), Kl = /* @__PURE__ */ U({
  __name: "TaskControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = b(() => {
      const r = lt(n.item.props);
      return {
        subForm: ke,
        h5: cl,
        signature: fe,
        map: fe,
        native: fe,
        api: Ol,
        customer: Rl,
        inline: Bl
      }[r] || ke;
    });
    return (r, f) => (s(), te(ce(e.value), {
      item: t.item,
      field: t.field,
      formCore: t.formCore
    }, null, 8, ["item", "field", "formCore"]));
  }
}), ql = { class: "list-row-head" }, Ul = ["disabled", "onClick"], Hl = ["value", "disabled", "onChange"], Yl = { value: "" }, zl = ["value"], Gl = ["type", "value", "placeholder", "disabled", "onBlur"], Wl = {
  key: 2,
  class: "list-error"
}, Jl = {
  key: 0,
  class: "list-summary-error"
}, Xl = ["disabled"], Ql = { class: "list-hint" }, Zl = /* @__PURE__ */ U({
  __name: "ListControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = b(
      () => {
        var u;
        return Array.isArray((u = e.field) == null ? void 0 : u.value) ? e.field.value : [];
      }
    ), p = b(() => e.item.subItems ?? []), m = b(() => {
      var u;
      return ((u = e.item.listMeta) == null ? void 0 : u.minItems) ?? 1;
    }), h = b(() => {
      var u;
      return (u = e.item.listMeta) == null ? void 0 : u.maxItems;
    }), g = b(() => h.value === void 0 || f.value.length < h.value), a = b(() => {
      var u;
      return ((u = e.item.listMeta) == null ? void 0 : u.removable) !== !1 && f.value.length > m.value;
    }), o = b(
      () => {
        var u;
        return ((u = e.field) == null ? void 0 : u.collectionErrors) ?? {};
      }
    );
    function c(u, k) {
      var V;
      return ((V = f.value[u]) == null ? void 0 : V[k.key]) ?? "";
    }
    function y(u) {
      return u && typeof u == "object" ? u.code || "" : u == null ? "" : String(u);
    }
    function O(u, k, V) {
      const v = f.value.map((_) => ({ ..._ }));
      v[u] = { ...v[u] ?? {}, [k.key]: V }, r("change", { value: v, eventType: "inputBlur" });
    }
    function d(u, k, V) {
      const v = V.target;
      O(u, k, v.value.trim());
    }
    function T(u, k, V) {
      const v = V.target, _ = (k.initOptions ?? []).find((I) => I.code === v.value);
      O(u, k, _ ? { code: _.code, name: _.name } : "");
    }
    function A() {
      var u;
      !g.value || (u = e.field) != null && u.disabled || r("change", { value: [...f.value, {}], eventType: "inputChange" });
    }
    function L(u) {
      var k;
      !a.value || (k = e.field) != null && k.disabled || r("change", {
        value: f.value.filter((V, v) => v !== u),
        eventType: "inputChange"
      });
    }
    function R(u, k) {
      return o.value[`${e.item.key}[${u}].${k}`];
    }
    return (u, k) => {
      var V, v, _;
      return s(), i(
        "div",
        {
          class: q(["ctrl-list", { disabled: (V = t.field) == null ? void 0 : V.disabled }])
        },
        [
          (s(!0), i(
            z,
            null,
            J(f.value, (I, w) => {
              var M, S;
              return s(), i("article", {
                key: w,
                class: "list-row"
              }, [
                l("div", ql, [
                  l(
                    "strong",
                    null,
                    "联系人 " + $(w + 1),
                    1
                    /* TEXT */
                  ),
                  ((M = t.item.listMeta) == null ? void 0 : M.removable) !== !1 ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "remove-button",
                    disabled: !a.value || ((S = t.field) == null ? void 0 : S.disabled),
                    onClick: (C) => L(w)
                  }, " 删除 ", 8, Ul)) : x("v-if", !0)
                ]),
                (s(!0), i(
                  z,
                  null,
                  J(p.value, (C) => {
                    var j, G;
                    return s(), i("label", {
                      key: C.key,
                      class: "list-field"
                    }, [
                      l(
                        "span",
                        {
                          class: q(["list-field-label", { required: C.required }])
                        },
                        $(C.label || C.key),
                        3
                        /* TEXT, CLASS */
                      ),
                      C.type === "select" || C.type === "cascader" ? (s(), i("select", {
                        key: 0,
                        class: "list-input",
                        value: y(c(w, C)),
                        disabled: ((j = t.field) == null ? void 0 : j.disabled) || C.disabled,
                        onChange: (K) => T(w, C, K)
                      }, [
                        l(
                          "option",
                          Yl,
                          $(C.placeholder || "请选择"),
                          1
                          /* TEXT */
                        ),
                        (s(!0), i(
                          z,
                          null,
                          J(C.initOptions || [], (K) => (s(), i("option", {
                            key: K.code,
                            value: K.code
                          }, $(K.name), 9, zl))),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ], 40, Hl)) : (s(), i("input", {
                        key: 1,
                        class: "list-input",
                        type: C.type === "number" ? "number" : C.type === "phone" ? "tel" : "text",
                        value: c(w, C),
                        placeholder: C.placeholder || "请输入",
                        disabled: ((G = t.field) == null ? void 0 : G.disabled) || C.disabled,
                        onBlur: (K) => d(w, C, K)
                      }, null, 40, Gl)),
                      R(w, C.key) ? (s(), i(
                        "span",
                        Wl,
                        $(R(w, C.key)),
                        1
                        /* TEXT */
                      )) : x("v-if", !0)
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
          Object.keys(o.value).length ? (s(), i("p", Jl, " 请修改重复或冲突的联系人手机号。 ")) : x("v-if", !0),
          l("button", {
            type: "button",
            class: "add-button",
            disabled: !g.value || ((v = t.field) == null ? void 0 : v.disabled),
            onClick: A
          }, $(((_ = t.item.listMeta) == null ? void 0 : _.addButtonText) || "+ 添加联系人"), 9, Xl),
          l(
            "p",
            Ql,
            $(m.value) + "–" + $(h.value ?? "∞") + " 项，当前 " + $(f.value.length) + " 项",
            1
            /* TEXT */
          )
        ],
        2
        /* CLASS */
      );
    };
  }
}), ea = /* @__PURE__ */ H(Zl, [["__scopeId", "data-v-526d8b93"]]), ta = { class: "ctrl-date" }, la = ["value", "disabled", "aria-label"], aa = ["value", "disabled", "aria-label"], na = ["value", "disabled", "aria-label"], oa = /* @__PURE__ */ U({
  __name: "DateControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var y, O, d;
    const e = t, r = n, f = b(() => e.item.type === "dateRange"), p = P(g((y = e.field) == null ? void 0 : y.value)), m = P(a((O = e.field) == null ? void 0 : O.value)[0]), h = P(a((d = e.field) == null ? void 0 : d.value)[1]);
    ee(
      () => {
        var T;
        return (T = e.field) == null ? void 0 : T.value;
      },
      (T) => {
        if (f.value) {
          const [A, L] = a(T);
          m.value = A, h.value = L;
        } else
          p.value = g(T);
      }
    );
    function g(T) {
      return T == null || T === "" ? "" : String(T);
    }
    function a(T) {
      if (Array.isArray(T)) return [String(T[0] || ""), String(T[1] || "")];
      if (T && typeof T == "object") {
        const A = T;
        return [String(A.start || ""), String(A.end || "")];
      }
      return ["", ""];
    }
    function o(T) {
      const A = T.target.value || "";
      p.value = A, r("change", { value: A, eventType: "pickChange" });
    }
    function c() {
      const T = m.value, A = h.value;
      r("change", { value: T || A ? [T, A] : "", eventType: "pickChange" });
    }
    return (T, A) => {
      var L, R, u;
      return s(), i("div", ta, [
        f.value ? (s(), i(
          z,
          { key: 0 },
          [
            l("input", {
              class: "ctrl-date-input",
              type: "date",
              value: m.value,
              disabled: (L = t.field) == null ? void 0 : L.disabled,
              "aria-label": (t.item.label || "日期") + "开始",
              onChange: A[0] || (A[0] = (k) => {
                m.value = k.target.value, c();
              })
            }, null, 40, la),
            A[2] || (A[2] = l(
              "span",
              { class: "ctrl-date-sep" },
              "至",
              -1
              /* CACHED */
            )),
            l("input", {
              class: "ctrl-date-input",
              type: "date",
              value: h.value,
              disabled: (R = t.field) == null ? void 0 : R.disabled,
              "aria-label": (t.item.label || "日期") + "结束",
              onChange: A[1] || (A[1] = (k) => {
                h.value = k.target.value, c();
              })
            }, null, 40, aa)
          ],
          64
          /* STABLE_FRAGMENT */
        )) : (s(), i("input", {
          key: 1,
          class: "ctrl-date-input",
          type: "date",
          value: p.value,
          disabled: (u = t.field) == null ? void 0 : u.disabled,
          "aria-label": t.item.label || "日期",
          onChange: o
        }, null, 40, na))
      ]);
    };
  }
}), sa = /* @__PURE__ */ H(oa, [["__scopeId", "data-v-5ddb8e38"]]), ia = { class: "ctrl-verify-wrap" }, ra = { class: "ctrl-verify" }, ca = ["value", "placeholder", "disabled", "maxlength"], ua = ["disabled"], da = {
  key: 0,
  class: "ctrl-verify-error"
}, va = /* @__PURE__ */ U({
  __name: "VerifyCodeControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var u;
    const e = t, r = n, f = ae(ue, null), p = P(String(((u = e.field) == null ? void 0 : u.value) || "")), m = P(0), h = P(!1), g = P("");
    let a = null;
    ee(
      () => {
        var k;
        return (k = e.field) == null ? void 0 : k.value;
      },
      (k) => {
        p.value = k == null ? "" : String(k);
      }
    );
    const o = b(() => {
      var k;
      return Number((k = e.item.props) == null ? void 0 : k.countTime) || 60;
    }), c = b(
      () => {
        var k, V;
        return ((k = e.item.props) == null ? void 0 : k.verifyText) || ((V = e.item.props) == null ? void 0 : V.reVerifyText) || "获取验证码";
      }
    ), y = b(() => m.value > 0), O = b(() => m.value > 0 ? `${m.value}s` : h.value ? "发送中" : c.value);
    function d(k) {
      p.value = k.target.value;
    }
    function T() {
      const k = p.value.trim();
      p.value = k, r("change", { value: k, eventType: "inputBlur" });
    }
    function A() {
      a && (clearInterval(a), a = null);
    }
    function L() {
      m.value = o.value, A(), a = setInterval(() => {
        m.value -= 1, m.value <= 0 && A();
      }, 1e3);
    }
    async function R() {
      var k, V, v, _, I, w;
      if (!(y.value || h.value || (k = e.field) != null && k.disabled)) {
        g.value = "", h.value = !0;
        try {
          const M = oe(f);
          if (M != null && M.sendVerifyCode) {
            const S = ((V = e.item.props) == null ? void 0 : V.mobileKey) || ((v = e.item.props) == null ? void 0 : v.bindMobileKey), C = S && ((w = (I = (_ = e.formCore) == null ? void 0 : _.fields) == null ? void 0 : I[S]) == null ? void 0 : w.value) != null ? String(e.formCore.fields[S].value) : void 0;
            await M.sendVerifyCode({ item: e.item, mobile: C });
          }
          L();
        } catch (M) {
          g.value = (M == null ? void 0 : M.message) || "发送失败";
        } finally {
          h.value = !1;
        }
      }
    }
    return Ne(A), (k, V) => {
      var v, _, I;
      return s(), i("div", ia, [
        l("div", ra, [
          l("input", {
            class: "ctrl-verify-input",
            type: "text",
            inputmode: "numeric",
            value: p.value,
            placeholder: t.item.placeholder || "请输入验证码",
            disabled: (v = t.field) == null ? void 0 : v.disabled,
            maxlength: ((_ = t.item.props) == null ? void 0 : _.maxlength) || 6,
            onInput: d,
            onBlur: T
          }, null, 40, ca),
          l("button", {
            type: "button",
            class: "ctrl-verify-btn",
            disabled: ((I = t.field) == null ? void 0 : I.disabled) || y.value || h.value,
            onClick: R
          }, $(O.value), 9, ua)
        ]),
        g.value ? (s(), i(
          "div",
          da,
          $(g.value),
          1
          /* TEXT */
        )) : x("v-if", !0)
      ]);
    };
  }
}), fa = /* @__PURE__ */ H(va, [["__scopeId", "data-v-5e2e64fb"]]), ma = { class: "ctrl-upload-wrap" }, pa = { class: "ctrl-upload" }, ha = ["src"], ga = ["onClick"], ya = {
  key: 0,
  class: "ctrl-upload-add"
}, ka = { class: "ctrl-upload-hint" }, ba = ["multiple"], _a = {
  key: 0,
  class: "ctrl-upload-error"
}, Ca = /* @__PURE__ */ U({
  __name: "ImageUploadControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var O;
    const e = t, r = n, f = ae(ue, null), p = P(o((O = e.field) == null ? void 0 : O.value)), m = P(!1), h = P("");
    ee(
      () => {
        var d;
        return (d = e.field) == null ? void 0 : d.value;
      },
      (d) => {
        p.value = o(d);
      }
    );
    const g = b(() => {
      var d;
      return Number((d = e.item.props) == null ? void 0 : d.maxCount) || 1;
    }), a = b(
      () => {
        var d;
        return p.value.length < g.value && !((d = e.field) != null && d.disabled) && !m.value;
      }
    );
    function o(d) {
      return Array.isArray(d) ? d.map(String).filter(Boolean) : typeof d == "string" && d ? [d] : [];
    }
    async function c(d) {
      var u;
      const T = d.target, A = Array.from(T.files || []);
      if (T.value = "", !A.length || (u = e.field) != null && u.disabled) return;
      const L = g.value - p.value.length, R = A.slice(0, Math.max(0, L));
      if (R.length) {
        h.value = "", m.value = !0;
        try {
          const k = oe(f);
          let V;
          if (k != null && k.uploadFile) {
            const v = [];
            for (const _ of R) {
              const I = await k.uploadFile(
                { name: _.name, size: _.size, raw: _ },
                { item: e.item }
              );
              if (!(I != null && I.url)) throw new Error("上传未返回 url");
              v.push(I.url);
            }
            V = [...p.value, ...v];
          } else
            V = [...p.value, ...R.map((v) => URL.createObjectURL(v))];
          p.value = V, r("change", { value: V, eventType: "pickChange" });
        } catch (k) {
          h.value = (k == null ? void 0 : k.message) || "上传失败";
        } finally {
          m.value = !1;
        }
      }
    }
    function y(d) {
      var A;
      if ((A = e.field) != null && A.disabled) return;
      const T = p.value.filter((L, R) => R !== d);
      p.value = T, r("change", { value: T, eventType: "pickChange" });
    }
    return (d, T) => (s(), i("div", ma, [
      l("div", pa, [
        (s(!0), i(
          z,
          null,
          J(p.value, (A, L) => {
            var R;
            return s(), i("div", {
              key: A + L,
              class: "ctrl-upload-thumb"
            }, [
              l("img", {
                src: A,
                alt: ""
              }, null, 8, ha),
              (R = t.field) != null && R.disabled ? x("v-if", !0) : (s(), i("button", {
                key: 0,
                type: "button",
                class: "ctrl-upload-remove",
                "aria-label": "删除图片",
                onClick: (u) => y(L)
              }, " × ", 8, ga))
            ]);
          }),
          128
          /* KEYED_FRAGMENT */
        )),
        a.value ? (s(), i("label", ya, [
          T[0] || (T[0] = l(
            "span",
            null,
            "+",
            -1
            /* CACHED */
          )),
          l(
            "span",
            ka,
            $(m.value ? "…" : t.item.placeholder || "上传"),
            1
            /* TEXT */
          ),
          l("input", {
            type: "file",
            accept: "image/*",
            multiple: g.value > 1,
            hidden: "",
            onChange: c
          }, null, 40, ba)
        ])) : x("v-if", !0)
      ]),
      h.value ? (s(), i(
        "div",
        _a,
        $(h.value),
        1
        /* TEXT */
      )) : x("v-if", !0)
    ]));
  }
}), $a = /* @__PURE__ */ H(Ca, [["__scopeId", "data-v-579bca32"]]), Ta = { class: "ctrl-slider" }, wa = ["min", "max", "step", "value", "disabled", "aria-label"], Sa = { class: "ctrl-slider-value" }, xa = /* @__PURE__ */ U({
  __name: "SliderControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var c;
    const e = t, r = n, f = b(() => {
      var y;
      return Number(((y = e.item.props) == null ? void 0 : y.min) ?? 0);
    }), p = b(() => {
      var y;
      return Number(((y = e.item.props) == null ? void 0 : y.max) ?? 100);
    }), m = b(() => {
      var y;
      return Number(((y = e.item.props) == null ? void 0 : y.step) ?? 1);
    }), h = P(g((c = e.field) == null ? void 0 : c.value, f.value));
    ee(
      () => {
        var y;
        return (y = e.field) == null ? void 0 : y.value;
      },
      (y) => {
        h.value = g(y, f.value);
      }
    );
    function g(y, O) {
      const d = Number(y);
      return Number.isFinite(d) ? d : O;
    }
    function a(y) {
      h.value = Number(y.target.value);
    }
    function o(y) {
      const O = Number(y.target.value);
      h.value = O, r("change", { value: O, eventType: "pickChange" });
    }
    return (y, O) => {
      var d;
      return s(), i("div", Ta, [
        l("input", {
          class: "ctrl-slider-input",
          type: "range",
          min: f.value,
          max: p.value,
          step: m.value,
          value: h.value,
          disabled: (d = t.field) == null ? void 0 : d.disabled,
          "aria-label": t.item.label || "滑块",
          onInput: a,
          onChange: o
        }, null, 40, wa),
        l(
          "span",
          Sa,
          $(h.value),
          1
          /* TEXT */
        )
      ]);
    };
  }
}), Aa = /* @__PURE__ */ H(xa, [["__scopeId", "data-v-ca85c799"]]), Ia = {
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
function Ma(t, n) {
  return Te(t) ? "TaskControl" : Ia[n] || "InputControl";
}
function Oa(t, n, e) {
  const r = Te(t);
  return r ? {
    ...e || {},
    taskType: t,
    taskCategory: r === "customer" ? "CUSTOMER_TASK" : r === "inline" ? "inline" : "TASKS"
  } : e;
}
function Va(t) {
  if (typeof t != "object" || t === null)
    return { value: t };
  const n = t.value !== void 0 ? t.value : t, e = t.eventType, { value: r, eventType: f, ...p } = t;
  return Object.keys(p).length > 0 ? { value: n, eventType: e, extraFields: p } : { value: n, eventType: e };
}
const Pa = ["data-label-position", "data-field-key"], Ea = {
  key: 0,
  class: "form-error"
}, Fa = {
  key: 1,
  class: "form-icon"
}, Ra = { key: 0 }, Da = { key: 1 }, Na = { key: 2 }, La = /* @__PURE__ */ U({
  __name: "FormItem",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = ae("customControls", {}), r = ae("themeLabelPosition", void 0), f = {
      InputControl: it,
      SelectControl: pt,
      CascaderControl: xt,
      SearchControl: Rt,
      AddressControl: zt,
      AgreementControl: Qt,
      TaskControl: Kl,
      ListControl: ea,
      DateControl: sa,
      VerifyCodeControl: fa,
      ImageUploadControl: $a,
      SliderControl: Aa
    }, p = b(() => {
      const a = Oa(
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
    }), m = b(
      () => {
        var a;
        return Ke(
          (a = n.item.raw) == null ? void 0 : a.labelPosition,
          oe(r)
        );
      }
    ), h = b(() => {
      var o;
      if (n.item.type === "custom") {
        const c = (o = n.item.raw) == null ? void 0 : o.customRender;
        if (c && e[c])
          return e[c];
        if (c && typeof c != "string")
          return c;
      }
      const a = Ma(n.item.key, n.item.type);
      return f[a];
    });
    function g(a) {
      const { value: o, eventType: c, extraFields: y } = Va(a);
      n.formCore.setControlData(n.item.key, o, {
        eventType: c,
        ...y ? { extraFields: y } : {}
      });
    }
    return (a, o) => {
      var c, y;
      return s(), i("div", {
        class: q(["form-item", {
          "form-item-error": (c = t.field) == null ? void 0 : c.errMsg,
          "form-item--top": m.value === "top",
          "form-item--left": m.value === "left"
        }]),
        "data-label-position": m.value,
        "data-field-key": t.item.key
      }, [
        t.item.hideLabel ? x("v-if", !0) : (s(), i(
          "label",
          {
            key: 0,
            class: q(["form-label", { required: t.item.required }])
          },
          $(t.item.label),
          3
          /* TEXT, CLASS */
        )),
        l(
          "div",
          {
            class: q(["form-control", { "form-control-full": t.item.hideLabel }])
          },
          [
            (s(), te(ce(h.value), {
              item: p.value.raw,
              field: t.field,
              formCore: t.formCore,
              onChange: g
            }, null, 40, ["item", "field", "formCore"])),
            (y = t.field) != null && y.errMsg ? (s(), i(
              "div",
              Ea,
              $(t.field.errMsg),
              1
              /* TEXT */
            )) : x("v-if", !0)
          ],
          2
          /* CLASS */
        ),
        t.item.rightIcon && !t.item.hideLabel && m.value === "left" ? (s(), i("span", Fa, [
          t.item.rightIcon === "arrow" ? (s(), i("span", Ra, "›")) : t.item.rightIcon === "location" ? (s(), i("span", Da, "📍")) : t.item.rightIcon === "search" ? (s(), i("span", Na, "🔍")) : x("v-if", !0)
        ])) : x("v-if", !0)
      ], 10, Pa);
    };
  }
}), we = /* @__PURE__ */ H(La, [["__scopeId", "data-v-a1cf1958"]]), ja = { class: "form-group" }, Ba = { class: "group-body" }, Ka = /* @__PURE__ */ U({
  __name: "FormGroup",
  props: {
    group: {},
    fields: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = ae(
      "FormItemComponent",
      void 0
    ), r = b(
      () => e ? oe(e) : we
    ), f = b(
      () => n.group.items.filter((p) => {
        const m = n.fields[p.key];
        return !m || m.visible;
      })
    );
    return (p, m) => (s(), i("div", ja, [
      l("div", Ba, [
        (s(!0), i(
          z,
          null,
          J(f.value, (h) => (s(), te(ce(r.value), {
            key: h.key,
            item: h,
            field: t.fields[h.key],
            formCore: t.formCore
          }, null, 8, ["item", "field", "formCore"]))),
          128
          /* KEYED_FRAGMENT */
        ))
      ])
    ]));
  }
}), qa = /* @__PURE__ */ H(Ka, [["__scopeId", "data-v-c5b50fc6"]]), Ua = ["data-shell", "data-label-align", "data-content-align"], Ha = {
  key: 0,
  class: "form-render__title"
}, Ya = /* @__PURE__ */ U({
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
    const n = t, e = b(() => n.labelAlign === "left" || n.labelAlign === "right" || n.labelAlign === "top" ? n.labelAlign : n.labelPosition === "top" ? "top" : (n.labelPosition === "left", "left")), r = b(
      () => e.value === "top" ? "top" : "left"
    );
    W("customControls", n.customControls || {}), W("themeLabelPosition", r), W("formUiLayout", b(() => ({
      labelAlign: e.value,
      labelWidth: n.labelWidth ?? "81px",
      contentAlign: n.contentAlign ?? "left"
    }))), W(
      "FormItemComponent",
      b(() => n.FormItemComponent || we)
    ), W(
      ue,
      b(() => n.hostHandlers ?? null)
    );
    const f = b(() => n.FormGroupComponent || qa);
    return (p, m) => (s(), i("div", {
      class: "form-render",
      "data-shell": t.FormGroupComponent ? "override" : "default",
      "data-label-align": e.value,
      "data-content-align": t.contentAlign || "left"
    }, [
      t.title ? (s(), i(
        "div",
        Ha,
        $(t.title),
        1
        /* TEXT */
      )) : x("v-if", !0),
      (s(!0), i(
        z,
        null,
        J(t.groups, (h) => (s(), te(ce(f.value), {
          key: h.key,
          group: h,
          fields: t.fields,
          formCore: t.formCore
        }, null, 8, ["group", "fields", "formCore"]))),
        128
        /* KEYED_FRAGMENT */
      )),
      be(p.$slots, "footer", {}, void 0, !0)
    ], 8, Ua));
  }
}), za = /* @__PURE__ */ H(Ya, [["__scopeId", "data-v-821dc44d"]]), Ga = ["data-modern-skin"], Wa = {
  key: 0,
  class: "apf-prism-form__header"
}, Ja = { class: "apf-prism-form__title" }, Xa = {
  key: 0,
  class: "apf-prism-form__desc"
}, Qa = {
  key: 1,
  class: "apf-prism-form__progress",
  "data-testid": "prism-form-progress"
}, Za = { class: "apf-prism-form__progress-row" }, en = { key: 0 }, tn = { key: 1 }, ln = { class: "apf-prism-form__bar" }, an = {
  key: 2,
  class: "apf-prism-form__steps",
  "data-testid": "prism-form-steps"
}, nn = ["onClick"], on = {
  key: 0,
  class: "apf-prism-form__step-nav"
}, sn = ["disabled"], rn = { class: "apf-prism-form__step-count" }, cn = ["disabled"], un = {
  key: 0,
  class: "apf-prism-form__footer"
}, dn = ["disabled"], vn = /* @__PURE__ */ U({
  __name: "PrismForm",
  props: {
    schema: { default: null },
    bundle: { default: null },
    themeConfig: { default: null },
    initialValues: { default: void 0 },
    skin: { default: void 0 },
    themeOverride: { default: void 0 },
    formMode: { default: void 0 },
    showProgressBar: { type: Boolean, default: void 0 },
    readOnly: { type: Boolean, default: void 0 },
    keyboardPolicy: { default: void 0 },
    locale: { default: void 0 },
    hostHandlers: { default: null },
    customControls: { default: void 0 },
    onTelemetry: { default: void 0 },
    storageAdapter: { default: void 0 },
    submitText: { default: void 0 },
    showSubmit: { type: Boolean, default: !0 },
    submitting: { type: Boolean, default: !1 },
    maxWidth: { default: "680px" }
  },
  emits: ["submit", "change", "validate-error"],
  setup(t, { expose: n, emit: e }) {
    const r = t, f = e, p = b(() => {
      var F;
      return r.schema || ((F = r.bundle) == null ? void 0 : F.schema) || null;
    }), m = b(() => {
      var F;
      return {
        ...((F = r.bundle) == null ? void 0 : F.themeConfig) || {},
        ...r.themeConfig || {}
      };
    }), h = b(
      () => r.skin || m.value.skin || "fin-minimal"
    ), g = b(
      () => r.themeOverride ?? m.value.override ?? null
    ), a = b(
      () => r.formMode || m.value.formMode || "flat"
    ), o = b(() => typeof r.showProgressBar == "boolean" ? r.showProgressBar : typeof m.value.showProgressBar == "boolean" ? m.value.showProgressBar : !0), c = b(() => typeof r.readOnly == "boolean" ? r.readOnly : !!m.value.readOnly), y = b(
      () => r.keyboardPolicy || m.value.keyboardPolicy || "auto"
    ), O = b(
      () => qe(r.locale || m.value.locale || "zh-CN")
    ), d = b(() => O.value === "en-US"), T = b(() => Ue(h.value, g.value)), A = He();
    W(Ye, h), W(ze, g), W(
      Ge,
      b(() => a.value === "collapsible")
    ), W(We, y), W(Je, c), W(
      Xe,
      b(() => r.onTelemetry || null)
    ), W(Qe, O), W(
      Ze,
      b(() => r.customControls || {})
    ), W(
      ue,
      b(() => r.hostHandlers ?? null)
    );
    const L = P(null), R = Le(null), u = _e({}), k = P([]), V = P(0), v = P(!1);
    let _ = null;
    function I() {
      const F = /* @__PURE__ */ new Map();
      return {
        get: (E) => F.get(E),
        set: (E, D) => F.set(E, D),
        remove: (E) => F.delete(E)
      };
    }
    function w(F) {
      return JSON.parse(JSON.stringify(F));
    }
    function M(F, E) {
      const D = new Set(Object.keys(F.fields));
      for (const B of Object.keys(u))
        D.has(B) || delete u[B];
      const N = {};
      for (const B of D) {
        const Y = { ...F.fields[B] };
        u[B] = Y, N[B] = Y;
      }
      k.value = $e(E, N, { excludeTaskAndAgreement: !1 }).groups;
    }
    async function S(F) {
      if (_ && (_(), _ = null), v.value = !1, V.value = 0, !F) {
        R.value = null, k.value = [];
        return;
      }
      const E = w(F), D = new ye(E, r.storageAdapter || I());
      R.value = D;
      const N = () => {
        M(D, E), f("change", {
          values: D.collectFormData({ skipVerify: !0 }),
          fields: { ...u }
        });
      };
      await D.init(r.initialValues ? { ...r.initialValues } : {}), D.on("afterChange", N), _ = () => {
        D.off("afterChange", N);
      }, M(D, E), v.value = !0;
    }
    ee(
      p,
      (F) => {
        S(F);
      },
      { immediate: !0 }
    ), Ce(() => {
      _ && (_(), _ = null);
    });
    const C = b(() => a.value === "step" && k.value.length > 1), j = b(() => Math.min(V.value, Math.max(0, k.value.length - 1))), G = b(
      () => C.value ? [k.value[j.value]].filter(Boolean) : k.value
    ), K = b(
      () => o.value ? et(k.value, u) : null
    ), Se = b(
      () => r.submitText || m.value.submitText || (d.value ? "Submit Form" : "提交表单")
    );
    function me(F) {
      var B;
      if (!F || typeof document > "u") return;
      if (C.value) {
        const Y = k.value.findIndex((X) => (X.items || []).some((ge) => ge.key === F));
        Y >= 0 && (V.value = Y);
      }
      const E = L.value || document, D = E.querySelector(`[data-field-key="${F}"]`) || E.querySelector('[data-has-error="1"], .m-field-error');
      D && typeof D.scrollIntoView == "function" && D.scrollIntoView({ behavior: "smooth", block: "center" });
      const N = D == null ? void 0 : D.querySelector("input, textarea, select");
      (B = N == null ? void 0 : N.focus) == null || B.call(N, { preventScroll: !0 });
    }
    function xe(F) {
      var N;
      const E = {};
      let D = null;
      for (const B of k.value)
        for (const Y of B.items || []) {
          const X = (N = F.fields[Y.key]) == null ? void 0 : N.errMsg;
          X && (E[Y.key] = String(X), D || (D = Y.key));
        }
      return { firstErrorKey: D, errors: E };
    }
    function Ae(F) {
      return F === !0 || F === "1" || F === 1 || F === "true";
    }
    function Ie(F) {
      const E = String(F || "").trim();
      return d.value ? E && /^(I have read|I agree|Agree)/i.test(E) ? `Please accept "${E}"` : `Please read and accept ${E || "the agreement"}` : E && /^(我已|已)?阅读并同意/.test(E) ? `请先勾选「${E}」` : `请先阅读并同意${E || "相关协议"}`;
    }
    function de() {
      var N;
      const F = R.value, E = p.value;
      if (!F || !E) return !1;
      let D = F.validateAll();
      for (const B of k.value)
        for (const Y of B.items || []) {
          const X = F.fields[Y.key];
          if (!(!X || X.visible === !1) && Y.type === "agreement" && !X.errMsg && (typeof X.required == "boolean" ? X.required : Y.required === !0 || Array.isArray(Y.rules) && Y.rules.some((ve) => ve.type === "required")) && !Ae(X.value)) {
            const ve = Array.isArray(Y.rules) ? (N = Y.rules.find((Ve) => Ve.type === "required")) == null ? void 0 : N.message : "";
            X.errMsg = String(ve || Ie(Y.label || "")), D = !1;
          }
        }
      if (M(F, E), !D) {
        const B = xe(F);
        f("validate-error", B), me(B.firstErrorKey);
      }
      return D;
    }
    function pe() {
      return R.value ? R.value.collectFormData({ skipVerify: !0 }) : {};
    }
    function Me(F, E, D) {
      var N;
      (N = R.value) == null || N.setControlData(F, E, D);
    }
    async function Oe(F) {
      const E = p.value;
      if (E) {
        if (F !== void 0) {
          const D = w(E);
          _ && (_(), _ = null);
          const N = new ye(D, r.storageAdapter || I());
          R.value = N;
          const B = () => {
            M(N, D), f("change", {
              values: N.collectFormData({ skipVerify: !0 }),
              fields: { ...u }
            });
          };
          await N.init({ ...F }), N.on("afterChange", B), _ = () => N.off("afterChange", B), M(N, D), v.value = !0;
          return;
        }
        await S(E);
      }
    }
    function he() {
      r.submitting || c.value || de() && f("submit", pe());
    }
    return n({
      validate: de,
      getValues: pe,
      setValue: Me,
      reset: Oe,
      getCore: () => R.value
    }), (F, E) => {
      var D;
      return s(), i("div", {
        ref_key: "rootEl",
        ref: L,
        class: "apf-prism-form",
        "data-modern-skin": h.value,
        style: re({ ...T.value, maxWidth: t.maxWidth })
      }, [
        (D = p.value) != null && D.title ? (s(), i("div", Wa, [
          l(
            "div",
            Ja,
            $(p.value.title),
            1
            /* TEXT */
          ),
          p.value.description ? (s(), i(
            "div",
            Xa,
            $(p.value.description),
            1
            /* TEXT */
          )) : x("v-if", !0)
        ])) : x("v-if", !0),
        v.value && K.value && K.value.total > 0 ? (s(), i("div", Qa, [
          l("div", Za, [
            d.value ? (s(), i("span", en, [
              E[3] || (E[3] = Q(
                " Progress ",
                -1
                /* CACHED */
              )),
              l(
                "strong",
                null,
                $(K.value.percent) + "%",
                1
                /* TEXT */
              ),
              Q(
                " (Required " + $(K.value.requiredFilled) + "/" + $(K.value.requiredTotal) + ") ",
                1
                /* TEXT */
              )
            ])) : (s(), i("span", tn, [
              E[4] || (E[4] = Q(
                " 填写进度 ",
                -1
                /* CACHED */
              )),
              l(
                "strong",
                null,
                $(K.value.percent) + "%",
                1
                /* TEXT */
              ),
              Q(
                "（必填 " + $(K.value.requiredFilled) + "/" + $(K.value.requiredTotal) + "） ",
                1
                /* TEXT */
              )
            ])),
            K.value.firstMissingRequiredKey ? (s(), i(
              "button",
              {
                key: 2,
                type: "button",
                class: "apf-prism-form__jump",
                onClick: E[0] || (E[0] = (N) => me(K.value.firstMissingRequiredKey))
              },
              $(d.value ? "Next required ›" : "定位未填 ›"),
              1
              /* TEXT */
            )) : x("v-if", !0)
          ]),
          l("div", ln, [
            l(
              "div",
              {
                class: "apf-prism-form__bar-fill",
                style: re({ width: `${K.value.percent}%` })
              },
              null,
              4
              /* STYLE */
            )
          ])
        ])) : x("v-if", !0),
        v.value && C.value ? (s(), i("div", an, [
          (s(!0), i(
            z,
            null,
            J(k.value, (N, B) => (s(), i("button", {
              key: N.key || B,
              type: "button",
              class: q(["apf-prism-form__step-pill", { "is-active": j.value === B }]),
              onClick: (Y) => V.value = B
            }, $(B + 1) + ". " + $(N.title || (d.value ? `Step ${B + 1}` : `第${B + 1}步`)), 11, nn))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : x("v-if", !0),
        v.value && R.value ? (s(), te(za, je({
          key: 3,
          groups: G.value,
          fields: u,
          "form-core": R.value,
          "custom-controls": t.customControls,
          "host-handlers": t.hostHandlers
        }, oe(A)), {
          footer: le(() => [
            C.value ? (s(), i("div", on, [
              l("button", {
                type: "button",
                class: "apf-prism-form__step-btn",
                disabled: j.value <= 0,
                onClick: E[1] || (E[1] = (N) => V.value = Math.max(0, j.value - 1))
              }, $(d.value ? "Previous" : "上一步"), 9, sn),
              l(
                "span",
                rn,
                $(j.value + 1) + " / " + $(k.value.length),
                1
                /* TEXT */
              ),
              l("button", {
                type: "button",
                class: "apf-prism-form__step-btn is-primary",
                disabled: j.value >= k.value.length - 1,
                onClick: E[2] || (E[2] = (N) => V.value = Math.min(k.value.length - 1, j.value + 1))
              }, $(d.value ? "Next" : "下一步"), 9, cn)
            ])) : x("v-if", !0),
            be(F.$slots, "footer", {
              submit: he,
              validate: de,
              submitting: t.submitting
            }, () => [
              t.showSubmit && !c.value ? (s(), i("div", un, [
                l("button", {
                  type: "button",
                  class: "apf-prism-form__submit",
                  disabled: t.submitting,
                  onClick: he
                }, $(t.submitting ? d.value ? "Submitting…" : "提交中…" : Se.value), 9, dn)
              ])) : x("v-if", !0)
            ], !0)
          ]),
          _: 3
          /* FORWARDED */
        }, 16, ["groups", "fields", "form-core", "custom-controls", "host-handlers"])) : x("v-if", !0)
      ], 12, Ga);
    };
  }
}), yn = /* @__PURE__ */ H(vn, [["__scopeId", "data-v-ef70a2e3"]]);
function kn(t, n, e) {
  const r = $e(t, void 0, e), f = _e({
    groups: r.groups,
    fields: {}
  });
  function p() {
    const a = {};
    for (const o of Object.keys(n.fields))
      a[o] = { ...n.fields[o] };
    Object.assign(f.fields, a);
  }
  function m() {
    p();
    const a = {};
    for (const o of Object.keys(n.fields))
      a[o] = n.fields[o];
    r.update(a), f.groups.splice(0, f.groups.length, ...r.groups);
  }
  n.on("afterChange", m);
  function h() {
    n.off("afterChange", m);
  }
  Be() && Ce(h), p();
  const g = {};
  for (const a of Object.keys(n.fields))
    g[a] = n.fields[a];
  return r.update(g), f.groups = r.groups, { groups: f.groups, fields: f.fields, formCore: n, destroy: h };
}
export {
  qa as FormGroup,
  we as FormItem,
  za as FormRender,
  yn as PrismForm,
  Cn as createFetchHostHandlers,
  Tn as setTaskHandlers,
  kn as useFormRender
};

import { defineComponent as U, ref as E, watch as Z, computed as b, openBlock as s, createElementBlock as i, createCommentVNode as x, createElementVNode as l, normalizeClass as K, toDisplayString as $, createVNode as se, Transition as ie, withCtx as te, withModifiers as ae, Fragment as q, renderList as W, createBlock as ee, Teleport as Ie, normalizeStyle as re, createTextVNode as X, withDirectives as Oe, vModelText as Me, useCssVars as Ve, nextTick as Ee, resolveDynamicComponent as ce, inject as le, onBeforeUnmount as Pe, unref as ne, provide as G, renderSlot as ye, shallowRef as Fe, reactive as ke, onUnmounted as be, mergeProps as De, getCurrentInstance as Re } from "vue";
import { FormCore as he } from "@agentprismform/core";
import { resolveLabelPosition as Ne, createFormRenderState as _e } from "@agentprismform/render";
import { createFetchHostHandlers as yn } from "@agentprismform/render";
import { FORM_UI_HOST_HANDLERS_KEY as ue, normalizeModernLocale as Le, resolveModernThemeVars as je, getModernShellComponents as Be, MODERN_SHELL_SKIN_KEY as Ke, MODERN_THEME_OVERRIDE_KEY as Ue, MODERN_COLLAPSIBLE_KEY as He, MODERN_KEYBOARD_POLICY_KEY as Ye, MODERN_READONLY_KEY as qe, MODERN_TELEMETRY_KEY as ze, MODERN_LOCALE_KEY as Ge, MODERN_CUSTOM_CONTROLS_KEY as We, computeFormProgress as Je } from "@agentprismform/render-ui";
import { completeTask as Q, getTaskHandlers as Xe, classifyTask as Qe, resolveTaskByKey as Ce } from "@agentprismform/render-task";
import { setTaskHandlers as bn } from "@agentprismform/render-task";
const Ze = { class: "ctrl-input-wrapper" }, et = ["value", "placeholder", "disabled", "maxlength"], tt = ["type", "value", "placeholder", "disabled", "maxlength"], lt = /* @__PURE__ */ U({
  __name: "InputControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var g;
    const e = t, r = n, f = E(((g = e.field) == null ? void 0 : g.value) || "");
    Z(() => {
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
      var c, y, M, v, T;
      return s(), i("div", Ze, [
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
        }, null, 40, et)) : (s(), i("input", {
          key: 1,
          class: "ctrl-input",
          type: t.item.type === "number" ? "number" : t.item.type === "phone" ? "tel" : "text",
          value: f.value,
          placeholder: t.item.placeholder || "请输入",
          disabled: (M = t.field) == null ? void 0 : M.disabled,
          maxlength: (v = t.item.props) == null ? void 0 : v.maxlength,
          onInput: m,
          onBlur: h
        }, null, 40, tt)),
        (T = t.item.props) != null && T.guideText ? (s(), i("span", {
          key: 2,
          class: "ctrl-guide",
          onClick: o[0] || (o[0] = (A) => r("change", { eventType: "guideClick" }))
        }, "查看示例")) : x("v-if", !0)
      ]);
    };
  }
}), Y = (t, n) => {
  const e = t.__vccOpts || t;
  for (const [r, f] of n)
    e[r] = f;
  return e;
}, at = /* @__PURE__ */ Y(lt, [["__scopeId", "data-v-c8af62aa"]]), nt = { class: "ctrl-select" }, ot = { class: "panel-header" }, st = { class: "panel-title" }, it = {
  class: "panel-body",
  role: "listbox"
}, rt = ["aria-selected", "onClick"], ct = { class: "option-text" }, ut = /* @__PURE__ */ U({
  __name: "SelectControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = E(!1), p = b(() => {
      var M, v;
      const c = ((M = e.item) == null ? void 0 : M.initOptions) || [], y = (v = e.field) == null ? void 0 : v.value;
      return y ? c.map((T) => {
        var A;
        return {
          ...T,
          _selected: ((A = e.item.props) == null ? void 0 : A.isSingle) !== !1 ? (y == null ? void 0 : y.code) === T.code : Array.isArray(y) ? y.some((L) => L.code === T.code) : y === T.code
        };
      }) : c;
    }), m = b(() => {
      var y, M;
      const c = (y = e.field) == null ? void 0 : y.value;
      return c ? typeof c == "object" && c.name ? c.name : (M = e.field) != null && M.showValue ? e.field.showValue : String(c) : "";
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
      var M;
      ((M = e.item.props) == null ? void 0 : M.isSingle) !== !1 && (r("change", { value: { code: c.code, name: c.name }, eventType: "pickChange" }), f.value = !1);
    }
    return (c, y) => {
      var M;
      return s(), i("div", nt, [
        x(" 触发器 "),
        l(
          "div",
          {
            class: K(["select-trigger", { disabled: (M = t.field) == null ? void 0 : M.disabled, placeholder: !m.value }]),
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
          default: te(() => [
            f.value ? (s(), i("div", {
              key: 0,
              class: "select-overlay",
              onClick: a
            }, [
              l("div", {
                class: "select-panel",
                role: "dialog",
                "aria-label": "选择选项",
                onClick: y[0] || (y[0] = ae(() => {
                }, ["stop"]))
              }, [
                x(" 头部 "),
                l("div", ot, [
                  l(
                    "span",
                    st,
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
                l("div", it, [
                  (s(!0), i(
                    q,
                    null,
                    W(p.value, (v) => (s(), i("div", {
                      key: v.code,
                      class: K(["option-card", { "option-selected": v._selected }]),
                      role: "option",
                      "aria-selected": v._selected,
                      onClick: (T) => o(v)
                    }, [
                      l(
                        "span",
                        ct,
                        $(v.name),
                        1
                        /* TEXT */
                      ),
                      l(
                        "span",
                        {
                          class: K(["option-btn", { "option-btn-selected": v._selected }])
                        },
                        $(v._selected ? "✓ 已选" : "选择"),
                        3
                        /* TEXT, CLASS */
                      )
                    ], 10, rt))),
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
}), dt = /* @__PURE__ */ Y(ut, [["__scopeId", "data-v-352c2c2f"]]), vt = { class: "ctrl-cascader" }, ft = ["aria-label"], mt = { class: "panel-header" }, pt = { class: "panel-title" }, ht = {
  key: 0,
  class: "panel-path"
}, gt = {
  class: "panel-body",
  role: "listbox"
}, yt = ["onClick"], kt = { class: "option-text" }, bt = {
  key: 0,
  class: "option-arrow"
}, _t = {
  key: 0,
  class: "option-empty"
}, Ct = /* @__PURE__ */ U({
  __name: "CascaderControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = E(!1), p = E([]), m = b(() => {
      var v;
      return ((v = e.item) == null ? void 0 : v.initOptions) || [];
    }), h = b(() => {
      var v;
      return p.value.length === 0 ? m.value : ((v = p.value[p.value.length - 1]) == null ? void 0 : v.child) || [];
    }), g = b(() => {
      var T, A;
      const v = (T = e.field) == null ? void 0 : T.value;
      if (!v) return "";
      if (typeof v == "object" && v !== null) {
        if (Array.isArray(v.pathNames)) return v.pathNames.join(" / ");
        if (v.name) return String(v.name);
        if (v.showValue) return String(v.showValue);
      }
      return (A = e.field) != null && A.showValue ? String(e.field.showValue) : String(v);
    }), a = b(() => {
      var v;
      return ((v = e.item.props) == null ? void 0 : v.dialogTitle) || e.item.label || "请选择";
    });
    function o() {
      var v;
      (v = e.field) != null && v.disabled || (p.value = [], f.value = !0);
    }
    function c() {
      f.value = !1;
    }
    function y(v) {
      const T = [...p.value, v];
      if (v.child && v.child.length > 0) {
        p.value = T;
        return;
      }
      r("change", {
        value: {
          code: v.code,
          name: v.name,
          pathCodes: T.map((A) => A.code),
          pathNames: T.map((A) => A.name)
        },
        eventType: "pickChange"
      }), f.value = !1;
    }
    function M() {
      p.value = p.value.slice(0, -1);
    }
    return (v, T) => {
      var A;
      return s(), i("div", vt, [
        l(
          "div",
          {
            class: K(["cascader-trigger", { disabled: (A = t.field) == null ? void 0 : A.disabled, placeholder: !g.value }]),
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
          default: te(() => [
            f.value ? (s(), i("div", {
              key: 0,
              class: "cascader-overlay",
              onClick: c
            }, [
              l("div", {
                class: "cascader-panel",
                role: "dialog",
                "aria-label": a.value,
                onClick: T[0] || (T[0] = ae(() => {
                }, ["stop"]))
              }, [
                l("div", mt, [
                  p.value.length ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "panel-back",
                    "aria-label": "返回上一级",
                    onClick: M
                  }, " ‹ ")) : x("v-if", !0),
                  l(
                    "span",
                    pt,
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
                  ht,
                  $(p.value.map((L) => L.name).join(" / ")),
                  1
                  /* TEXT */
                )) : x("v-if", !0),
                l("div", gt, [
                  (s(!0), i(
                    q,
                    null,
                    W(h.value, (L) => {
                      var P;
                      return s(), i("div", {
                        key: L.code,
                        class: "option-card",
                        role: "option",
                        onClick: (u) => y(L)
                      }, [
                        l(
                          "span",
                          kt,
                          $(L.name),
                          1
                          /* TEXT */
                        ),
                        (P = L.child) != null && P.length ? (s(), i("span", bt, "›")) : x("v-if", !0)
                      ], 8, yt);
                    }),
                    128
                    /* KEYED_FRAGMENT */
                  )),
                  h.value.length ? x("v-if", !0) : (s(), i("div", _t, "暂无选项"))
                ]),
                T[1] || (T[1] = l(
                  "div",
                  { class: "safe-area-bottom" },
                  null,
                  -1
                  /* CACHED */
                ))
              ], 8, ft)
            ])) : x("v-if", !0)
          ]),
          _: 1
          /* STABLE */
        })
      ]);
    };
  }
}), $t = /* @__PURE__ */ Y(Ct, [["__scopeId", "data-v-a66f7439"]]), Tt = { class: "ctrl-search" }, wt = ["value", "placeholder", "disabled"], St = {
  key: 0,
  class: "search-icon loading"
}, xt = ["onClick"], At = { class: "result-name" }, It = {
  key: 0,
  class: "result-code"
}, Ot = {
  key: 0,
  class: "search-hint"
}, Mt = /* @__PURE__ */ U({
  __name: "SearchControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    const e = t, r = n, f = E(""), p = E([]), m = E(!1), h = E(!1), g = E(!1), a = b(() => {
      var u;
      return ((u = e.item.props) == null ? void 0 : u.searchApi) || "";
    }), o = E(null), c = E({});
    Z(() => {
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
    let M = null;
    function v(u) {
      const k = u.target;
      f.value = k.value, g.value = !0, M && clearTimeout(M), M = setTimeout(() => {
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
    function P() {
      m.value = !1, p.value = [], g.value && r("change", { value: f.value.trim(), eventType: "inputBlur" }), g.value = !1;
    }
    return (u, k) => {
      var V;
      return s(), i("div", Tt, [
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
              onInput: v,
              onFocus: L,
              onBlur: P
            }, null, 40, wt),
            h.value ? (s(), i("span", St, "⏳")) : x("v-if", !0)
          ],
          512
          /* NEED_PATCH */
        ),
        x(" 下拉结果列表 — Teleport 到 body，fixed 定位避免被父容器裁剪 "),
        (s(), ee(Ie, { to: "body" }, [
          m.value && p.value.length > 0 ? (s(), i(
            "div",
            {
              key: 0,
              class: "search-dropdown",
              style: re(c.value)
            },
            [
              (s(!0), i(
                q,
                null,
                W(p.value, (d) => (s(), i("div", {
                  key: d.code,
                  class: "search-result-item",
                  onMousedown: k[0] || (k[0] = ae(() => {
                  }, ["prevent"])),
                  onClick: (_) => A(d)
                }, [
                  l(
                    "span",
                    At,
                    $(d.name),
                    1
                    /* TEXT */
                  ),
                  d.code ? (s(), i(
                    "span",
                    It,
                    $(d.code),
                    1
                    /* TEXT */
                  )) : x("v-if", !0)
                ], 40, xt))),
                128
                /* KEYED_FRAGMENT */
              ))
            ],
            4
            /* STYLE */
          )) : x("v-if", !0)
        ])),
        a.value ? x("v-if", !0) : (s(), i("div", Ot, " ⚠ 未配置 searchApi "))
      ]);
    };
  }
}), Vt = /* @__PURE__ */ Y(Mt, [["__scopeId", "data-v-1e915735"]]), Et = { class: "ctrl-address" }, Pt = { class: "addr-hd" }, Ft = { class: "addr-crumbs" }, Dt = ["onClick"], Rt = { class: "addr-body" }, Nt = {
  key: 0,
  class: "addr-loading"
}, Lt = ["onClick"], jt = {
  key: 0,
  class: "addr-check"
}, Bt = {
  key: 1,
  class: "addr-empty"
}, Kt = /* @__PURE__ */ U({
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
      var d, _;
      return ((_ = (d = e.item) == null ? void 0 : d.props) == null ? void 0 : _.linkageUrl) || "service/geo_code";
    }), p = b(() => {
      var d, _;
      return ((_ = (d = e.item) == null ? void 0 : d.props) == null ? void 0 : _.mapLevel) || 3;
    }), m = E(!1), h = E(0), g = E(!1), a = E(!1), o = E([]), c = E([{ adcode: "", name: "请选择" }]), y = /* @__PURE__ */ new Map(), M = b(() => {
      var _, I, w;
      const d = (_ = e.field) == null ? void 0 : _.value;
      if (Array.isArray(d) && d.length) return d.map((O) => O.name).join("");
      if ((I = e.field) != null && I.showValue) return e.field.showValue;
      if (d && typeof d == "object") {
        const O = [d.province, d.city, d.country].filter(Boolean);
        if (O.length) return O.join("");
      }
      return (w = e.field) != null && w.province ? [e.field.province, e.field.city, e.field.country].filter(Boolean).join("") : typeof d == "string" && d ? d : "";
    }), v = b(() => c.value.slice(0, p.value));
    function T() {
      var d;
      return e.onFetchLinkage ? e.onFetchLinkage : (d = e.formCore) != null && d._linkageFetcher ? e.formCore._linkageFetcher : async () => ({ data: [] });
    }
    async function A(d) {
      var O, S, C;
      g.value = !0;
      const _ = T(), I = c.value.filter((j) => j.adcode), w = {
        province_code: ((O = I[0]) == null ? void 0 : O.adcode) || "",
        city_code: ((S = I[1]) == null ? void 0 : S.adcode) || "",
        district_code: ((C = I[2]) == null ? void 0 : C.adcode) || ""
      };
      try {
        const j = await _(w, f.value);
        if (j.data === null) {
          c.value = c.value.filter((B) => B.adcode), a.value = !0, g.value = !1, V();
          return;
        }
        o.value = j.data || [];
        const z = d || w.district_code || w.city_code || w.province_code || "root";
        o.value.length > 0 && y.set(z, o.value);
      } catch {
      } finally {
        g.value = !1;
      }
    }
    function L() {
      var I, w;
      if ((I = e.field) != null && I.disabled) return;
      h.value = 0;
      const d = (w = e.field) == null ? void 0 : w.value;
      Array.isArray(d) && d.length && d[0].code ? (c.value = d.map((O) => ({ adcode: O.code, name: O.name })), a.value = c.value.length >= 2) : (c.value = [{ adcode: "", name: "请选择" }], a.value = !1), m.value = !0;
      const _ = y.get("root");
      _ ? o.value = _ : A("root");
    }
    function P() {
      m.value = !1;
    }
    function u(d) {
      if (g.value || !d.adcode) return;
      const _ = { 71e4: 1, 81e4: 2, 82e4: 2 }, I = [...c.value];
      d.brother = o.value, I[h.value] = d;
      const w = _[d.adcode];
      if (w !== void 0) {
        I.splice(w, I.length - w), c.value = I.filter((C) => C.adcode), a.value = !0, V();
        return;
      }
      if (h.value < p.value - 1 && (I[h.value + 1] = { adcode: "", name: "" }, I.splice(h.value + 2)), h.value += 1, c.value = I.slice(0, p.value), I.filter((C) => C.adcode).length >= p.value) {
        a.value = !0, V();
        return;
      }
      const S = y.get(d.adcode);
      S ? o.value = S : A(d.adcode);
    }
    function k(d) {
      var w;
      h.value = d, a.value = !1;
      const _ = c.value.slice(0, d + 1);
      _[d].adcode || (_[d] = { adcode: "", name: "请选择" }), c.value = _;
      const I = c.value[d];
      if (I.adcode && I.brother)
        o.value = I.brother;
      else {
        const O = d > 0 ? (w = c.value[d - 1]) == null ? void 0 : w.adcode : "root", S = y.get(O);
        S ? o.value = S : A(O);
      }
    }
    function V() {
      const d = c.value.filter((w) => w.adcode);
      if (d.length === 0) return;
      const _ = d.map((w) => ({ code: w.adcode, name: w.name })), I = { showValue: "" };
      _.forEach((w, O) => {
        I.showValue += w.name, O === 0 && (I.province_code = w.code, I.province = w.name), O === 1 && (I.city_code = w.code, I.city = w.name), O === 2 && (I.country_code = w.code, I.country = w.name);
      }), r("change", { value: _, eventType: "pickChange", ...I }), m.value = !1;
    }
    return Z(() => {
      var d;
      return (d = e.field) == null ? void 0 : d.value;
    }, (d) => {
      !m.value && Array.isArray(d) && d.length && (c.value = d.map((_) => ({ adcode: _.code, name: _.name })));
    }), (d, _) => {
      var I;
      return s(), i("div", Et, [
        l(
          "div",
          {
            class: K(["address-trigger", { disabled: (I = t.field) == null ? void 0 : I.disabled, placeholder: !M.value }]),
            onClick: L
          },
          [
            l(
              "span",
              null,
              $(M.value || t.item.placeholder || "请选择省市区"),
              1
              /* TEXT */
            )
          ],
          2
          /* CLASS */
        ),
        se(ie, { name: "addr-fade" }, {
          default: te(() => [
            m.value ? (s(), i("div", {
              key: 0,
              class: "addr-mask",
              onClick: P
            }, [
              se(ie, { name: "addr-slide" }, {
                default: te(() => [
                  m.value ? (s(), i("div", {
                    key: 0,
                    class: "addr-panel",
                    onClick: _[1] || (_[1] = ae(() => {
                    }, ["stop"]))
                  }, [
                    l("div", Pt, [
                      l("span", {
                        class: "addr-hd-cancel",
                        onClick: P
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
                          class: K(["addr-hd-ok", { on: a.value }]),
                          onClick: _[0] || (_[0] = (w) => a.value ? V() : null)
                        },
                        "确定",
                        2
                        /* CLASS */
                      )
                    ]),
                    l("div", Ft, [
                      (s(!0), i(
                        q,
                        null,
                        W(v.value, (w, O) => (s(), i(
                          q,
                          { key: O },
                          [
                            l(
                              "span",
                              {
                                class: K(["addr-dot", { cur: O === h.value, done: !!w.adcode && O < h.value }])
                              },
                              null,
                              2
                              /* CLASS */
                            ),
                            l("span", {
                              class: K(["addr-label", { cur: O === h.value, done: !!w.adcode }]),
                              onClick: (S) => w.adcode ? k(O) : null
                            }, $(w.adcode ? w.name : "请选择"), 11, Dt),
                            O < v.value.length - 1 ? (s(), i(
                              "span",
                              {
                                key: 0,
                                class: K(["addr-line", { done: !!w.adcode && O < h.value }])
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
                    l("div", Rt, [
                      g.value ? (s(), i("div", Nt, [..._[3] || (_[3] = [
                        l(
                          "span",
                          { class: "addr-spinner" },
                          null,
                          -1
                          /* CACHED */
                        ),
                        X(
                          "加载中...",
                          -1
                          /* CACHED */
                        )
                      ])])) : x("v-if", !0),
                      (s(!0), i(
                        q,
                        null,
                        W(o.value, (w) => {
                          var O, S;
                          return s(), i("div", {
                            key: w.adcode,
                            class: K(["addr-item", { sel: ((O = c.value[h.value]) == null ? void 0 : O.adcode) === w.adcode }]),
                            onClick: (C) => u(w)
                          }, [
                            l(
                              "span",
                              null,
                              $(w.name),
                              1
                              /* TEXT */
                            ),
                            ((S = c.value[h.value]) == null ? void 0 : S.adcode) === w.adcode ? (s(), i("span", jt, "✓")) : x("v-if", !0)
                          ], 10, Lt);
                        }),
                        128
                        /* KEYED_FRAGMENT */
                      )),
                      !g.value && o.value.length === 0 ? (s(), i("div", Bt, "暂无数据")) : x("v-if", !0)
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
}), Ut = /* @__PURE__ */ Y(Kt, [["__scopeId", "data-v-e9b83ac3"]]), Ht = { class: "ctrl-agreement" }, Yt = {
  key: 0,
  class: "check-mark"
}, qt = { class: "agreement-text" }, zt = /* @__PURE__ */ U({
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
      return s(), i("div", Ht, [
        l("label", {
          class: "agreement-row",
          onClick: ae(g, ["prevent"])
        }, [
          l(
            "span",
            {
              class: K(["checkbox", { checked: m.value, disabled: (c = t.field) == null ? void 0 : c.disabled }])
            },
            [
              m.value ? (s(), i("span", Yt, "✓")) : x("v-if", !0)
            ],
            2
            /* CLASS */
          ),
          l(
            "span",
            qt,
            $(h.value),
            1
            /* TEXT */
          )
        ])
      ]);
    };
  }
}), Gt = /* @__PURE__ */ Y(zt, [["__scopeId", "data-v-16bbffa8"]]), Wt = { class: "task-label" }, Jt = { class: "modal-card" }, Xt = { class: "modal-header" }, Qt = { class: "modal-body" }, Zt = ["onUpdate:modelValue", "placeholder"], el = /* @__PURE__ */ U({
  __name: "SubFormTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = E(!1), r = E({}), f = b(() => {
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
      e.value = !1, Q(n.formCore, n.item.key, {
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
          class: K(["task-trigger", { completed: a.value }])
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
            Wt,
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
        l("div", Jt, [
          l("div", Xt, [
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
          l("div", Qt, [
            (s(!0), i(
              q,
              null,
              W(f.value, (y) => (s(), i("div", {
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
                Oe(l("input", {
                  "onUpdate:modelValue": (M) => r.value[y.key] = M,
                  placeholder: y.placeholder,
                  class: "modal-input"
                }, null, 8, Zt), [
                  [Me, r.value[y.key]]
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
}), ge = /* @__PURE__ */ Y(el, [["__scopeId", "data-v-f15e7819"]]), tl = { class: "task-label" }, ll = { class: "confirm-card" }, al = { class: "confirm-url" }, nl = /* @__PURE__ */ U({
  __name: "H5JumpTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = E(!1), r = b(() => {
      var a, o;
      return ((a = n.item.props) == null ? void 0 : a.h5link) || ((o = n.item.props) == null ? void 0 : o.taxLink) || "https://example.com/task";
    });
    function f() {
      e.value = !0;
    }
    function p() {
      e.value = !1, setTimeout(() => {
        Q(n.formCore, n.item.key, {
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
          class: K(["task-trigger", { completed: g.value }])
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
            tl,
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
        l("div", ll, [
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
            al,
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
}), ol = /* @__PURE__ */ Y(nl, [["__scopeId", "data-v-2f7717cb"]]), sl = { class: "task-icon" }, il = { class: "task-label" }, rl = { class: "sig-card" }, cl = { class: "sig-header" }, ul = { class: "sig-body" }, dl = {
  key: 0,
  class: "sig-placeholder"
}, vl = { class: "sig-footer" }, fl = ["disabled"], ml = { class: "map-card" }, pl = { class: "map-header" }, hl = { class: "native-card" }, gl = { class: "native-icon" }, yl = { class: "native-title" }, kl = { class: "native-desc" }, bl = { class: "native-actions" }, _l = /* @__PURE__ */ U({
  __name: "NativeTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    Ve((S) => ({
      v9ce02c4c: O.value
    }));
    const n = t, e = b(() => {
      var S;
      return ((S = n.item.props) == null ? void 0 : S.taskType) || "";
    }), r = E(!1), f = E(null), p = E(!1), m = E(null), h = E(!1);
    function g() {
      r.value = !0, h.value = !1, Ee(() => {
        const S = f.value;
        if (!S) return;
        const C = window.devicePixelRatio || 1, j = S.getBoundingClientRect();
        S.width = j.width * C, S.height = j.height * C;
        const z = S.getContext("2d");
        z.scale(C, C), z.strokeStyle = "#333", z.lineWidth = 3, z.lineCap = "round", z.lineJoin = "round", m.value = z;
      });
    }
    function a(S) {
      const j = f.value.getBoundingClientRect(), z = "touches" in S ? S.touches[0].clientX : S.clientX, B = "touches" in S ? S.touches[0].clientY : S.clientY;
      return { x: z - j.left, y: B - j.top };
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
    function M() {
      const S = f.value;
      m.value.clearRect(0, 0, S.width, S.height), h.value = !1;
    }
    function v() {
      const S = f.value.toDataURL("image/png");
      r.value = !1, Q(n.formCore, n.item.key, {
        signatureDataUrl: S,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    function T() {
      r.value = !1;
    }
    const A = E(!1);
    function L() {
      A.value = !0;
    }
    function P() {
      A.value = !1, Q(n.formCore, n.item.key, {
        lng: 116.404 + Math.random() * 0.1,
        lat: 39.915 + Math.random() * 0.1,
        address: `模拟选点地址 ${Date.now()}`,
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
    }
    const u = E(!1);
    function k() {
      u.value = !0;
    }
    function V() {
      u.value = !1, Q(n.formCore, n.item.key, {
        _completed: !0,
        _completedAt: (/* @__PURE__ */ new Date()).toISOString(),
        _mock: `已完成原生任务: ${e.value}`
      });
    }
    function d(S, C) {
      S.stopPropagation(), S.target === S.currentTarget && C();
    }
    function _() {
      e.value === "signature" ? g() : e.value === "map" ? L() : k();
    }
    const I = b(() => {
      var C;
      const S = (C = n.field) == null ? void 0 : C.value;
      return S && typeof S == "object" && S._completed;
    }), w = b(() => e.value === "signature" ? "✍️" : e.value === "map" ? "📍" : "📱"), O = b(() => e.value === "signature" ? "#eb2f96" : e.value === "map" ? "#2f54eb" : "#fa8c16");
    return (S, C) => (s(), i("div", {
      class: "task-native",
      onClick: _
    }, [
      l(
        "div",
        {
          class: K(["task-trigger", { completed: I.value }])
        },
        [
          l(
            "span",
            sl,
            $(w.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            il,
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
        onClick: C[0] || (C[0] = (j) => d(j, T))
      }, [
        l("div", rl, [
          l("div", cl, [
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
          l("div", ul, [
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
            h.value ? x("v-if", !0) : (s(), i("div", dl, "在此处签名"))
          ]),
          l("div", vl, [
            l("button", {
              class: "btn-clear",
              onClick: M
            }, "清除"),
            l("button", {
              class: "btn-confirm-sig",
              onClick: v,
              disabled: !h.value
            }, "确认签名", 8, fl)
          ])
        ])
      ])) : x("v-if", !0),
      x(" Map Modal "),
      A.value ? (s(), i("div", {
        key: 1,
        class: "modal-overlay",
        onClick: C[1] || (C[1] = (j) => d(j, P))
      }, [
        l("div", ml, [
          l("div", pl, [
            l(
              "span",
              null,
              $(t.item.label || "地图选点"),
              1
              /* TEXT */
            ),
            l("button", {
              class: "modal-close",
              onClick: P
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
              onClick: P
            }, "在此位置选点")
          ])
        ])
      ])) : x("v-if", !0),
      x(" Generic Native Modal "),
      u.value ? (s(), i("div", {
        key: 2,
        class: "modal-overlay",
        onClick: C[3] || (C[3] = (j) => d(j, () => u.value = !1))
      }, [
        l("div", hl, [
          l(
            "div",
            gl,
            $(w.value),
            1
            /* TEXT */
          ),
          l(
            "div",
            yl,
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
            kl,
            "taskType: " + $(e.value),
            1
            /* TEXT */
          ),
          l("div", bl, [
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
}), ve = /* @__PURE__ */ Y(_l, [["__scopeId", "data-v-d1a3f489"]]), Cl = { class: "task-icon" }, $l = { class: "task-label" }, Tl = {
  key: 0,
  class: "spinner"
}, wl = {
  key: 1,
  class: "task-arrow"
}, Sl = /* @__PURE__ */ U({
  __name: "ApiTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = E(!1), r = E(""), f = b(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    }), p = b(() => Xe()[f.value]);
    async function m() {
      if (!e.value) {
        e.value = !0, r.value = "";
        try {
          if (p.value) {
            const g = await p.value(n.formCore, n.item.key);
            e.value = !1, Q(n.formCore, n.item.key, {
              ...g,
              _completed: !0,
              _completedAt: (/* @__PURE__ */ new Date()).toISOString()
            });
          } else
            await new Promise((g) => setTimeout(g, 800)), e.value = !1, Q(n.formCore, n.item.key, {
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
          class: K(["task-trigger", { completed: h.value, loading: e.value, error: !!r.value }])
        },
        [
          l(
            "span",
            Cl,
            $(e.value ? "⏳" : r.value ? "⚠️" : "🔌"),
            1
            /* TEXT */
          ),
          l("span", $l, [
            e.value ? (s(), i(
              q,
              { key: 0 },
              [
                X("请求中...")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : r.value ? (s(), i(
              q,
              { key: 1 },
              [
                X(
                  $(r.value),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            )) : h.value ? (s(), i(
              q,
              { key: 2 },
              [
                X("✅ 已完成")
              ],
              64
              /* STABLE_FRAGMENT */
            )) : (s(), i(
              q,
              { key: 3 },
              [
                X(
                  $(t.item.placeholder || `点击获取${t.item.label}`),
                  1
                  /* TEXT */
                )
              ],
              64
              /* STABLE_FRAGMENT */
            ))
          ]),
          e.value ? (s(), i("span", Tl)) : (s(), i("span", wl, "▸"))
        ],
        2
        /* CLASS */
      )
    ]));
  }
}), xl = /* @__PURE__ */ Y(Sl, [["__scopeId", "data-v-33fee019"]]), Al = { class: "task-icon" }, Il = { class: "task-label" }, Ol = {
  key: 0,
  class: "progress-bar"
}, Ml = /* @__PURE__ */ U({
  __name: "CustomerTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = E(!1), r = E(0), f = b(() => {
      var g;
      return ((g = n.item.props) == null ? void 0 : g.taskType) || "";
    });
    function p() {
      if (e.value) return;
      e.value = !0, r.value = 0;
      const g = setInterval(() => {
        r.value += 20, r.value >= 100 && (clearInterval(g), e.value = !1, Q(n.formCore, n.item.key, {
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
          class: K(["task-trigger", { completed: m.value, loading: e.value }])
        },
        [
          l(
            "span",
            Al,
            $(h.value),
            1
            /* TEXT */
          ),
          l(
            "span",
            Il,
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
      e.value ? (s(), i("div", Ol, [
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
}), Vl = /* @__PURE__ */ Y(Ml, [["__scopeId", "data-v-bb43982b"]]), El = { class: "task-label" }, Pl = { class: "inline-card" }, Fl = { class: "inline-link" }, Dl = /* @__PURE__ */ U({
  __name: "InlineTask",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = E(!1), r = b(() => {
      var a;
      return ((a = n.item.props) == null ? void 0 : a.taxLink) || `https://tax.example.com/copy?id=${Date.now()}`;
    });
    function f() {
      e.value = !0;
    }
    function p() {
      var a;
      e.value = !1, (a = navigator.clipboard) == null || a.writeText(r.value).catch(() => {
      }), Q(n.formCore, n.item.key, {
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
          class: K(["task-trigger", { completed: g.value }])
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
            El,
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
        l("div", Pl, [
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
            Fl,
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
}), Rl = /* @__PURE__ */ Y(Dl, [["__scopeId", "data-v-612f91c9"]]), Nl = /* @__PURE__ */ U({
  __name: "TaskControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = b(() => {
      const r = Qe(n.item.props);
      return {
        subForm: ge,
        h5: ol,
        signature: ve,
        map: ve,
        native: ve,
        api: xl,
        customer: Vl,
        inline: Rl
      }[r] || ge;
    });
    return (r, f) => (s(), ee(ce(e.value), {
      item: t.item,
      field: t.field,
      formCore: t.formCore
    }, null, 8, ["item", "field", "formCore"]));
  }
}), Ll = { class: "list-row-head" }, jl = ["disabled", "onClick"], Bl = ["value", "disabled", "onChange"], Kl = { value: "" }, Ul = ["value"], Hl = ["type", "value", "placeholder", "disabled", "onBlur"], Yl = {
  key: 2,
  class: "list-error"
}, ql = {
  key: 0,
  class: "list-summary-error"
}, zl = ["disabled"], Gl = { class: "list-hint" }, Wl = /* @__PURE__ */ U({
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
    function M(u, k, V) {
      const d = f.value.map((_) => ({ ..._ }));
      d[u] = { ...d[u] ?? {}, [k.key]: V }, r("change", { value: d, eventType: "inputBlur" });
    }
    function v(u, k, V) {
      const d = V.target;
      M(u, k, d.value.trim());
    }
    function T(u, k, V) {
      const d = V.target, _ = (k.initOptions ?? []).find((I) => I.code === d.value);
      M(u, k, _ ? { code: _.code, name: _.name } : "");
    }
    function A() {
      var u;
      !g.value || (u = e.field) != null && u.disabled || r("change", { value: [...f.value, {}], eventType: "inputChange" });
    }
    function L(u) {
      var k;
      !a.value || (k = e.field) != null && k.disabled || r("change", {
        value: f.value.filter((V, d) => d !== u),
        eventType: "inputChange"
      });
    }
    function P(u, k) {
      return o.value[`${e.item.key}[${u}].${k}`];
    }
    return (u, k) => {
      var V, d, _;
      return s(), i(
        "div",
        {
          class: K(["ctrl-list", { disabled: (V = t.field) == null ? void 0 : V.disabled }])
        },
        [
          (s(!0), i(
            q,
            null,
            W(f.value, (I, w) => {
              var O, S;
              return s(), i("article", {
                key: w,
                class: "list-row"
              }, [
                l("div", Ll, [
                  l(
                    "strong",
                    null,
                    "联系人 " + $(w + 1),
                    1
                    /* TEXT */
                  ),
                  ((O = t.item.listMeta) == null ? void 0 : O.removable) !== !1 ? (s(), i("button", {
                    key: 0,
                    type: "button",
                    class: "remove-button",
                    disabled: !a.value || ((S = t.field) == null ? void 0 : S.disabled),
                    onClick: (C) => L(w)
                  }, " 删除 ", 8, jl)) : x("v-if", !0)
                ]),
                (s(!0), i(
                  q,
                  null,
                  W(p.value, (C) => {
                    var j, z;
                    return s(), i("label", {
                      key: C.key,
                      class: "list-field"
                    }, [
                      l(
                        "span",
                        {
                          class: K(["list-field-label", { required: C.required }])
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
                        onChange: (B) => T(w, C, B)
                      }, [
                        l(
                          "option",
                          Kl,
                          $(C.placeholder || "请选择"),
                          1
                          /* TEXT */
                        ),
                        (s(!0), i(
                          q,
                          null,
                          W(C.initOptions || [], (B) => (s(), i("option", {
                            key: B.code,
                            value: B.code
                          }, $(B.name), 9, Ul))),
                          128
                          /* KEYED_FRAGMENT */
                        ))
                      ], 40, Bl)) : (s(), i("input", {
                        key: 1,
                        class: "list-input",
                        type: C.type === "number" ? "number" : C.type === "phone" ? "tel" : "text",
                        value: c(w, C),
                        placeholder: C.placeholder || "请输入",
                        disabled: ((z = t.field) == null ? void 0 : z.disabled) || C.disabled,
                        onBlur: (B) => v(w, C, B)
                      }, null, 40, Hl)),
                      P(w, C.key) ? (s(), i(
                        "span",
                        Yl,
                        $(P(w, C.key)),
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
          Object.keys(o.value).length ? (s(), i("p", ql, " 请修改重复或冲突的联系人手机号。 ")) : x("v-if", !0),
          l("button", {
            type: "button",
            class: "add-button",
            disabled: !g.value || ((d = t.field) == null ? void 0 : d.disabled),
            onClick: A
          }, $(((_ = t.item.listMeta) == null ? void 0 : _.addButtonText) || "+ 添加联系人"), 9, zl),
          l(
            "p",
            Gl,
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
}), Jl = /* @__PURE__ */ Y(Wl, [["__scopeId", "data-v-e320f716"]]), Xl = { class: "ctrl-date" }, Ql = ["value", "disabled", "aria-label"], Zl = ["value", "disabled", "aria-label"], ea = ["value", "disabled", "aria-label"], ta = /* @__PURE__ */ U({
  __name: "DateControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var y, M, v;
    const e = t, r = n, f = b(() => e.item.type === "dateRange"), p = E(g((y = e.field) == null ? void 0 : y.value)), m = E(a((M = e.field) == null ? void 0 : M.value)[0]), h = E(a((v = e.field) == null ? void 0 : v.value)[1]);
    Z(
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
      var L, P, u;
      return s(), i("div", Xl, [
        f.value ? (s(), i(
          q,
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
            }, null, 40, Ql),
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
              disabled: (P = t.field) == null ? void 0 : P.disabled,
              "aria-label": (t.item.label || "日期") + "结束",
              onChange: A[1] || (A[1] = (k) => {
                h.value = k.target.value, c();
              })
            }, null, 40, Zl)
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
        }, null, 40, ea))
      ]);
    };
  }
}), la = /* @__PURE__ */ Y(ta, [["__scopeId", "data-v-fdf889db"]]), aa = { class: "ctrl-verify-wrap" }, na = { class: "ctrl-verify" }, oa = ["value", "placeholder", "disabled", "maxlength"], sa = ["disabled"], ia = {
  key: 0,
  class: "ctrl-verify-error"
}, ra = /* @__PURE__ */ U({
  __name: "VerifyCodeControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var u;
    const e = t, r = n, f = le(ue, null), p = E(String(((u = e.field) == null ? void 0 : u.value) || "")), m = E(0), h = E(!1), g = E("");
    let a = null;
    Z(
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
    ), y = b(() => m.value > 0), M = b(() => m.value > 0 ? `${m.value}s` : h.value ? "发送中" : c.value);
    function v(k) {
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
    async function P() {
      var k, V, d, _, I, w;
      if (!(y.value || h.value || (k = e.field) != null && k.disabled)) {
        g.value = "", h.value = !0;
        try {
          const O = ne(f);
          if (O != null && O.sendVerifyCode) {
            const S = ((V = e.item.props) == null ? void 0 : V.mobileKey) || ((d = e.item.props) == null ? void 0 : d.bindMobileKey), C = S && ((w = (I = (_ = e.formCore) == null ? void 0 : _.fields) == null ? void 0 : I[S]) == null ? void 0 : w.value) != null ? String(e.formCore.fields[S].value) : void 0;
            await O.sendVerifyCode({ item: e.item, mobile: C });
          }
          L();
        } catch (O) {
          g.value = (O == null ? void 0 : O.message) || "发送失败";
        } finally {
          h.value = !1;
        }
      }
    }
    return Pe(A), (k, V) => {
      var d, _, I;
      return s(), i("div", aa, [
        l("div", na, [
          l("input", {
            class: "ctrl-verify-input",
            type: "text",
            inputmode: "numeric",
            value: p.value,
            placeholder: t.item.placeholder || "请输入验证码",
            disabled: (d = t.field) == null ? void 0 : d.disabled,
            maxlength: ((_ = t.item.props) == null ? void 0 : _.maxlength) || 6,
            onInput: v,
            onBlur: T
          }, null, 40, oa),
          l("button", {
            type: "button",
            class: "ctrl-verify-btn",
            disabled: ((I = t.field) == null ? void 0 : I.disabled) || y.value || h.value,
            onClick: P
          }, $(M.value), 9, sa)
        ]),
        g.value ? (s(), i(
          "div",
          ia,
          $(g.value),
          1
          /* TEXT */
        )) : x("v-if", !0)
      ]);
    };
  }
}), ca = /* @__PURE__ */ Y(ra, [["__scopeId", "data-v-53229668"]]), ua = { class: "ctrl-upload-wrap" }, da = { class: "ctrl-upload" }, va = ["src"], fa = ["onClick"], ma = {
  key: 0,
  class: "ctrl-upload-add"
}, pa = { class: "ctrl-upload-hint" }, ha = ["multiple"], ga = {
  key: 0,
  class: "ctrl-upload-error"
}, ya = /* @__PURE__ */ U({
  __name: "ImageUploadControl",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  emits: ["change"],
  setup(t, { emit: n }) {
    var M;
    const e = t, r = n, f = le(ue, null), p = E(o((M = e.field) == null ? void 0 : M.value)), m = E(!1), h = E("");
    Z(
      () => {
        var v;
        return (v = e.field) == null ? void 0 : v.value;
      },
      (v) => {
        p.value = o(v);
      }
    );
    const g = b(() => {
      var v;
      return Number((v = e.item.props) == null ? void 0 : v.maxCount) || 1;
    }), a = b(
      () => {
        var v;
        return p.value.length < g.value && !((v = e.field) != null && v.disabled) && !m.value;
      }
    );
    function o(v) {
      return Array.isArray(v) ? v.map(String).filter(Boolean) : typeof v == "string" && v ? [v] : [];
    }
    async function c(v) {
      var u;
      const T = v.target, A = Array.from(T.files || []);
      if (T.value = "", !A.length || (u = e.field) != null && u.disabled) return;
      const L = g.value - p.value.length, P = A.slice(0, Math.max(0, L));
      if (P.length) {
        h.value = "", m.value = !0;
        try {
          const k = ne(f);
          let V;
          if (k != null && k.uploadFile) {
            const d = [];
            for (const _ of P) {
              const I = await k.uploadFile(
                { name: _.name, size: _.size, raw: _ },
                { item: e.item }
              );
              if (!(I != null && I.url)) throw new Error("上传未返回 url");
              d.push(I.url);
            }
            V = [...p.value, ...d];
          } else
            V = [...p.value, ...P.map((d) => URL.createObjectURL(d))];
          p.value = V, r("change", { value: V, eventType: "pickChange" });
        } catch (k) {
          h.value = (k == null ? void 0 : k.message) || "上传失败";
        } finally {
          m.value = !1;
        }
      }
    }
    function y(v) {
      var A;
      if ((A = e.field) != null && A.disabled) return;
      const T = p.value.filter((L, P) => P !== v);
      p.value = T, r("change", { value: T, eventType: "pickChange" });
    }
    return (v, T) => (s(), i("div", ua, [
      l("div", da, [
        (s(!0), i(
          q,
          null,
          W(p.value, (A, L) => {
            var P;
            return s(), i("div", {
              key: A + L,
              class: "ctrl-upload-thumb"
            }, [
              l("img", {
                src: A,
                alt: ""
              }, null, 8, va),
              (P = t.field) != null && P.disabled ? x("v-if", !0) : (s(), i("button", {
                key: 0,
                type: "button",
                class: "ctrl-upload-remove",
                "aria-label": "删除图片",
                onClick: (u) => y(L)
              }, " × ", 8, fa))
            ]);
          }),
          128
          /* KEYED_FRAGMENT */
        )),
        a.value ? (s(), i("label", ma, [
          T[0] || (T[0] = l(
            "span",
            null,
            "+",
            -1
            /* CACHED */
          )),
          l(
            "span",
            pa,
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
          }, null, 40, ha)
        ])) : x("v-if", !0)
      ]),
      h.value ? (s(), i(
        "div",
        ga,
        $(h.value),
        1
        /* TEXT */
      )) : x("v-if", !0)
    ]));
  }
}), ka = /* @__PURE__ */ Y(ya, [["__scopeId", "data-v-f549efb4"]]), ba = { class: "ctrl-slider" }, _a = ["min", "max", "step", "value", "disabled", "aria-label"], Ca = { class: "ctrl-slider-value" }, $a = /* @__PURE__ */ U({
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
    }), h = E(g((c = e.field) == null ? void 0 : c.value, f.value));
    Z(
      () => {
        var y;
        return (y = e.field) == null ? void 0 : y.value;
      },
      (y) => {
        h.value = g(y, f.value);
      }
    );
    function g(y, M) {
      const v = Number(y);
      return Number.isFinite(v) ? v : M;
    }
    function a(y) {
      h.value = Number(y.target.value);
    }
    function o(y) {
      const M = Number(y.target.value);
      h.value = M, r("change", { value: M, eventType: "pickChange" });
    }
    return (y, M) => {
      var v;
      return s(), i("div", ba, [
        l("input", {
          class: "ctrl-slider-input",
          type: "range",
          min: f.value,
          max: p.value,
          step: m.value,
          value: h.value,
          disabled: (v = t.field) == null ? void 0 : v.disabled,
          "aria-label": t.item.label || "滑块",
          onInput: a,
          onChange: o
        }, null, 40, _a),
        l(
          "span",
          Ca,
          $(h.value),
          1
          /* TEXT */
        )
      ]);
    };
  }
}), Ta = /* @__PURE__ */ Y($a, [["__scopeId", "data-v-ac8f0c27"]]), wa = {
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
function Sa(t, n) {
  return Ce(t) ? "TaskControl" : wa[n] || "InputControl";
}
function xa(t, n, e) {
  const r = Ce(t);
  return r ? {
    ...e || {},
    taskType: t,
    taskCategory: r === "customer" ? "CUSTOMER_TASK" : r === "inline" ? "inline" : "TASKS"
  } : e;
}
function Aa(t) {
  if (typeof t != "object" || t === null)
    return { value: t };
  const n = t.value !== void 0 ? t.value : t, e = t.eventType, { value: r, eventType: f, ...p } = t;
  return Object.keys(p).length > 0 ? { value: n, eventType: e, extraFields: p } : { value: n, eventType: e };
}
const Ia = ["data-label-position", "data-field-key"], Oa = {
  key: 0,
  class: "form-error"
}, Ma = {
  key: 1,
  class: "form-icon"
}, Va = { key: 0 }, Ea = { key: 1 }, Pa = { key: 2 }, Fa = /* @__PURE__ */ U({
  __name: "FormItem",
  props: {
    item: {},
    field: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = le("customControls", {}), r = le("themeLabelPosition", void 0), f = {
      InputControl: at,
      SelectControl: dt,
      CascaderControl: $t,
      SearchControl: Vt,
      AddressControl: Ut,
      AgreementControl: Gt,
      TaskControl: Nl,
      ListControl: Jl,
      DateControl: la,
      VerifyCodeControl: ca,
      ImageUploadControl: ka,
      SliderControl: Ta
    }, p = b(() => {
      const a = xa(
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
        return Ne(
          (a = n.item.raw) == null ? void 0 : a.labelPosition,
          ne(r)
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
      const a = Sa(n.item.key, n.item.type);
      return f[a];
    });
    function g(a) {
      const { value: o, eventType: c, extraFields: y } = Aa(a);
      n.formCore.setControlData(n.item.key, o, {
        eventType: c,
        ...y ? { extraFields: y } : {}
      });
    }
    return (a, o) => {
      var c, y;
      return s(), i("div", {
        class: K(["form-item", {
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
            class: K(["form-label", { required: t.item.required }])
          },
          $(t.item.label),
          3
          /* TEXT, CLASS */
        )),
        l(
          "div",
          {
            class: K(["form-control", { "form-control-full": t.item.hideLabel }])
          },
          [
            (s(), ee(ce(h.value), {
              item: p.value.raw,
              field: t.field,
              formCore: t.formCore,
              onChange: g
            }, null, 40, ["item", "field", "formCore"])),
            (y = t.field) != null && y.errMsg ? (s(), i(
              "div",
              Oa,
              $(t.field.errMsg),
              1
              /* TEXT */
            )) : x("v-if", !0)
          ],
          2
          /* CLASS */
        ),
        t.item.rightIcon && !t.item.hideLabel && m.value === "left" ? (s(), i("span", Ma, [
          t.item.rightIcon === "arrow" ? (s(), i("span", Va, "›")) : t.item.rightIcon === "location" ? (s(), i("span", Ea, "📍")) : t.item.rightIcon === "search" ? (s(), i("span", Pa, "🔍")) : x("v-if", !0)
        ])) : x("v-if", !0)
      ], 10, Ia);
    };
  }
}), $e = /* @__PURE__ */ Y(Fa, [["__scopeId", "data-v-177bcff2"]]), Da = { class: "form-group" }, Ra = { class: "group-body" }, Na = /* @__PURE__ */ U({
  __name: "FormGroup",
  props: {
    group: {},
    fields: {},
    formCore: {}
  },
  setup(t) {
    const n = t, e = le(
      "FormItemComponent",
      void 0
    ), r = b(
      () => e ? ne(e) : $e
    ), f = b(
      () => n.group.items.filter((p) => {
        const m = n.fields[p.key];
        return !m || m.visible;
      })
    );
    return (p, m) => (s(), i("div", Da, [
      l("div", Ra, [
        (s(!0), i(
          q,
          null,
          W(f.value, (h) => (s(), ee(ce(r.value), {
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
}), La = /* @__PURE__ */ Y(Na, [["__scopeId", "data-v-83eda13b"]]), ja = ["data-shell", "data-label-align", "data-content-align"], Ba = {
  key: 0,
  class: "form-render__title"
}, Ka = /* @__PURE__ */ U({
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
    G("customControls", n.customControls || {}), G("themeLabelPosition", r), G("formUiLayout", b(() => ({
      labelAlign: e.value,
      labelWidth: n.labelWidth ?? "81px",
      contentAlign: n.contentAlign ?? "left"
    }))), G(
      "FormItemComponent",
      b(() => n.FormItemComponent || $e)
    ), G(
      ue,
      b(() => n.hostHandlers ?? null)
    );
    const f = b(() => n.FormGroupComponent || La);
    return (p, m) => (s(), i("div", {
      class: "form-render",
      "data-shell": t.FormGroupComponent ? "override" : "default",
      "data-label-align": e.value,
      "data-content-align": t.contentAlign || "left"
    }, [
      t.title ? (s(), i(
        "div",
        Ba,
        $(t.title),
        1
        /* TEXT */
      )) : x("v-if", !0),
      (s(!0), i(
        q,
        null,
        W(t.groups, (h) => (s(), ee(ce(f.value), {
          key: h.key,
          group: h,
          fields: t.fields,
          formCore: t.formCore
        }, null, 8, ["group", "fields", "formCore"]))),
        128
        /* KEYED_FRAGMENT */
      )),
      ye(p.$slots, "footer", {}, void 0, !0)
    ], 8, ja));
  }
}), Ua = /* @__PURE__ */ Y(Ka, [["__scopeId", "data-v-c936694c"]]), Ha = ["data-modern-skin"], Ya = {
  key: 0,
  class: "apf-prism-form__header"
}, qa = { class: "apf-prism-form__title" }, za = {
  key: 0,
  class: "apf-prism-form__desc"
}, Ga = {
  key: 1,
  class: "apf-prism-form__progress",
  "data-testid": "prism-form-progress"
}, Wa = { class: "apf-prism-form__progress-row" }, Ja = { key: 0 }, Xa = { key: 1 }, Qa = { class: "apf-prism-form__bar" }, Za = {
  key: 2,
  class: "apf-prism-form__steps",
  "data-testid": "prism-form-steps"
}, en = ["onClick"], tn = {
  key: 0,
  class: "apf-prism-form__step-nav"
}, ln = ["disabled"], an = { class: "apf-prism-form__step-count" }, nn = ["disabled"], on = {
  key: 0,
  class: "apf-prism-form__footer"
}, sn = ["disabled"], rn = /* @__PURE__ */ U({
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
    ), M = b(
      () => Le(r.locale || m.value.locale || "zh-CN")
    ), v = b(() => M.value === "en-US"), T = b(() => je(h.value, g.value)), A = Be();
    G(Ke, h), G(Ue, g), G(
      He,
      b(() => a.value === "collapsible")
    ), G(Ye, y), G(qe, c), G(
      ze,
      b(() => r.onTelemetry || null)
    ), G(Ge, M), G(
      We,
      b(() => r.customControls || {})
    ), G(
      ue,
      b(() => r.hostHandlers ?? null)
    );
    const L = E(null), P = Fe(null), u = ke({}), k = E([]), V = E(0), d = E(!1);
    let _ = null;
    function I() {
      const F = /* @__PURE__ */ new Map();
      return {
        get: (D) => F.get(D),
        set: (D, R) => F.set(D, R),
        remove: (D) => F.delete(D)
      };
    }
    function w(F) {
      return JSON.parse(JSON.stringify(F));
    }
    function O(F, D) {
      const R = new Set(Object.keys(F.fields));
      for (const H of Object.keys(u))
        R.has(H) || delete u[H];
      const N = {};
      for (const H of R) {
        const J = { ...F.fields[H] };
        u[H] = J, N[H] = J;
      }
      k.value = _e(D, N, { excludeTaskAndAgreement: !1 }).groups;
    }
    async function S(F) {
      if (_ && (_(), _ = null), d.value = !1, V.value = 0, !F) {
        P.value = null, k.value = [];
        return;
      }
      const D = w(F), R = new he(D, r.storageAdapter || I());
      P.value = R;
      const N = () => {
        O(R, D), f("change", {
          values: R.collectFormData({ skipVerify: !0 }),
          fields: { ...u }
        });
      };
      await R.init(r.initialValues ? { ...r.initialValues } : {}), R.on("afterChange", N), _ = () => {
        R.off("afterChange", N);
      }, O(R, D), d.value = !0;
    }
    Z(
      p,
      (F) => {
        S(F);
      },
      { immediate: !0 }
    ), be(() => {
      _ && (_(), _ = null);
    });
    const C = b(() => a.value === "step" && k.value.length > 1), j = b(() => Math.min(V.value, Math.max(0, k.value.length - 1))), z = b(
      () => C.value ? [k.value[j.value]].filter(Boolean) : k.value
    ), B = b(
      () => o.value ? Je(k.value, u) : null
    ), Te = b(
      () => r.submitText || m.value.submitText || (v.value ? "Submit Form" : "提交表单")
    );
    function fe(F) {
      var H;
      if (!F || typeof document > "u") return;
      if (C.value) {
        const J = k.value.findIndex((oe) => (oe.items || []).some((Ae) => Ae.key === F));
        J >= 0 && (V.value = J);
      }
      const D = L.value || document, R = D.querySelector(`[data-field-key="${F}"]`) || D.querySelector('[data-has-error="1"], .m-field-error');
      R && typeof R.scrollIntoView == "function" && R.scrollIntoView({ behavior: "smooth", block: "center" });
      const N = R == null ? void 0 : R.querySelector("input, textarea, select");
      (H = N == null ? void 0 : N.focus) == null || H.call(N, { preventScroll: !0 });
    }
    function we(F) {
      var N;
      const D = {};
      let R = null;
      for (const H of k.value)
        for (const J of H.items || []) {
          const oe = (N = F.fields[J.key]) == null ? void 0 : N.errMsg;
          oe && (D[J.key] = String(oe), R || (R = J.key));
        }
      return { firstErrorKey: R, errors: D };
    }
    function de() {
      const F = P.value, D = p.value;
      if (!F || !D) return !1;
      const R = F.validateAll();
      if (O(F, D), !R) {
        const N = we(F);
        f("validate-error", N), fe(N.firstErrorKey);
      }
      return R;
    }
    function me() {
      return P.value ? P.value.collectFormData({ skipVerify: !0 }) : {};
    }
    function Se(F, D, R) {
      var N;
      (N = P.value) == null || N.setControlData(F, D, R);
    }
    async function xe(F) {
      const D = p.value;
      if (D) {
        if (F !== void 0) {
          const R = w(D);
          _ && (_(), _ = null);
          const N = new he(R, r.storageAdapter || I());
          P.value = N;
          const H = () => {
            O(N, R), f("change", {
              values: N.collectFormData({ skipVerify: !0 }),
              fields: { ...u }
            });
          };
          await N.init({ ...F }), N.on("afterChange", H), _ = () => N.off("afterChange", H), O(N, R), d.value = !0;
          return;
        }
        await S(D);
      }
    }
    function pe() {
      r.submitting || c.value || de() && f("submit", me());
    }
    return n({
      validate: de,
      getValues: me,
      setValue: Se,
      reset: xe,
      getCore: () => P.value
    }), (F, D) => {
      var R;
      return s(), i("div", {
        ref_key: "rootEl",
        ref: L,
        class: "apf-prism-form",
        "data-modern-skin": h.value,
        style: re({ ...T.value, maxWidth: t.maxWidth })
      }, [
        (R = p.value) != null && R.title ? (s(), i("div", Ya, [
          l(
            "div",
            qa,
            $(p.value.title),
            1
            /* TEXT */
          ),
          p.value.description ? (s(), i(
            "div",
            za,
            $(p.value.description),
            1
            /* TEXT */
          )) : x("v-if", !0)
        ])) : x("v-if", !0),
        d.value && B.value && B.value.total > 0 ? (s(), i("div", Ga, [
          l("div", Wa, [
            v.value ? (s(), i("span", Ja, [
              D[3] || (D[3] = X(
                " Progress ",
                -1
                /* CACHED */
              )),
              l(
                "strong",
                null,
                $(B.value.percent) + "%",
                1
                /* TEXT */
              ),
              X(
                " (Required " + $(B.value.requiredFilled) + "/" + $(B.value.requiredTotal) + ") ",
                1
                /* TEXT */
              )
            ])) : (s(), i("span", Xa, [
              D[4] || (D[4] = X(
                " 填写进度 ",
                -1
                /* CACHED */
              )),
              l(
                "strong",
                null,
                $(B.value.percent) + "%",
                1
                /* TEXT */
              ),
              X(
                "（必填 " + $(B.value.requiredFilled) + "/" + $(B.value.requiredTotal) + "） ",
                1
                /* TEXT */
              )
            ])),
            B.value.firstMissingRequiredKey ? (s(), i(
              "button",
              {
                key: 2,
                type: "button",
                class: "apf-prism-form__jump",
                onClick: D[0] || (D[0] = (N) => fe(B.value.firstMissingRequiredKey))
              },
              $(v.value ? "Next required ›" : "定位未填 ›"),
              1
              /* TEXT */
            )) : x("v-if", !0)
          ]),
          l("div", Qa, [
            l(
              "div",
              {
                class: "apf-prism-form__bar-fill",
                style: re({ width: `${B.value.percent}%` })
              },
              null,
              4
              /* STYLE */
            )
          ])
        ])) : x("v-if", !0),
        d.value && C.value ? (s(), i("div", Za, [
          (s(!0), i(
            q,
            null,
            W(k.value, (N, H) => (s(), i("button", {
              key: N.key || H,
              type: "button",
              class: K(["apf-prism-form__step-pill", { "is-active": j.value === H }]),
              onClick: (J) => V.value = H
            }, $(H + 1) + ". " + $(N.title || (v.value ? `Step ${H + 1}` : `第${H + 1}步`)), 11, en))),
            128
            /* KEYED_FRAGMENT */
          ))
        ])) : x("v-if", !0),
        d.value && P.value ? (s(), ee(Ua, De({
          key: 3,
          groups: z.value,
          fields: u,
          "form-core": P.value,
          "custom-controls": t.customControls,
          "host-handlers": t.hostHandlers
        }, ne(A)), {
          footer: te(() => [
            C.value ? (s(), i("div", tn, [
              l("button", {
                type: "button",
                class: "apf-prism-form__step-btn",
                disabled: j.value <= 0,
                onClick: D[1] || (D[1] = (N) => V.value = Math.max(0, j.value - 1))
              }, $(v.value ? "Previous" : "上一步"), 9, ln),
              l(
                "span",
                an,
                $(j.value + 1) + " / " + $(k.value.length),
                1
                /* TEXT */
              ),
              l("button", {
                type: "button",
                class: "apf-prism-form__step-btn is-primary",
                disabled: j.value >= k.value.length - 1,
                onClick: D[2] || (D[2] = (N) => V.value = Math.min(k.value.length - 1, j.value + 1))
              }, $(v.value ? "Next" : "下一步"), 9, nn)
            ])) : x("v-if", !0),
            ye(F.$slots, "footer", {
              submit: pe,
              validate: de,
              submitting: t.submitting
            }, () => [
              t.showSubmit && !c.value ? (s(), i("div", on, [
                l("button", {
                  type: "button",
                  class: "apf-prism-form__submit",
                  disabled: t.submitting,
                  onClick: pe
                }, $(t.submitting ? v.value ? "Submitting…" : "提交中…" : Te.value), 9, sn)
              ])) : x("v-if", !0)
            ], !0)
          ]),
          _: 3
          /* FORWARDED */
        }, 16, ["groups", "fields", "form-core", "custom-controls", "host-handlers"])) : x("v-if", !0)
      ], 12, Ha);
    };
  }
}), mn = /* @__PURE__ */ Y(rn, [["__scopeId", "data-v-0355ca79"]]);
function pn(t, n, e) {
  const r = _e(t, void 0, e), f = ke({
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
  Re() && be(h), p();
  const g = {};
  for (const a of Object.keys(n.fields))
    g[a] = n.fields[a];
  return r.update(g), f.groups = r.groups, { groups: f.groups, fields: f.fields, formCore: n, destroy: h };
}
export {
  La as FormGroup,
  $e as FormItem,
  Ua as FormRender,
  mn as PrismForm,
  yn as createFetchHostHandlers,
  bn as setTaskHandlers,
  pn as useFormRender
};

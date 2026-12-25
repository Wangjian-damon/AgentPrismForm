// output/oss-release/agentprismform-2.10.0/packages/intent-fill/src/server/prismProxy.ts
var DEFAULT_PRISM_BFF_ALLOWED_PATHS = [
  "/v1/asr/transcribe",
  "/v1/asr/hotwords/from-schema",
  "/v1/ocr/recognize",
  "/v1/ready"
];
var DEFAULT_PRISM_BFF_MAX_BODY_BYTES = 16 * 1024 * 1024;
var DEFAULT_PRISM_BFF_TIMEOUT_MS = 5e4;
function readUpstreamHeader(headers, name) {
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
function normalizeRoutePath(rawPath, stripPrefix) {
  const withoutOrigin = String(rawPath || "/").replace(/^https?:\/\/[^/]+/i, "");
  const pathOnly = withoutOrigin.split("?")[0] || "/";
  let normalized = pathOnly.startsWith("/") ? pathOnly : `/${pathOnly}`;
  if (stripPrefix) {
    const prefix = `/${String(stripPrefix).replace(/^\/+|\/+$/g, "")}`;
    if (prefix !== "/" && (normalized === prefix || normalized.startsWith(`${prefix}/`))) {
      normalized = normalized.slice(prefix.length) || "/";
    }
  }
  if (normalized.length > 1) normalized = normalized.replace(/\/+$/, "");
  return normalized;
}
function isPlainObjectOrParsedBody(body) {
  return body !== void 0 && body !== null && typeof body === "object" && !Array.isArray(body);
}
function readNodeRequestJson(req, maxBytes) {
  if (isPlainObjectOrParsedBody(req?.body)) {
    const approxBytes = JSON.stringify(req.body).length;
    if (approxBytes > maxBytes) {
      const err = new Error("\u8BF7\u6C42\u4F53\u8D85\u8FC7\u4E0A\u9650");
      err.statusCode = 413;
      err.code = "PAYLOAD_TOO_LARGE";
      return Promise.reject(err);
    }
    return Promise.resolve(req.body);
  }
  if (typeof req?.body === "string") {
    if (req.body.length > maxBytes) {
      const err = new Error("\u8BF7\u6C42\u4F53\u8D85\u8FC7\u4E0A\u9650");
      err.statusCode = 413;
      err.code = "PAYLOAD_TOO_LARGE";
      return Promise.reject(err);
    }
    try {
      return Promise.resolve(req.body ? JSON.parse(req.body) : {});
    } catch {
      const err = new Error("\u8BF7\u6C42 JSON \u683C\u5F0F\u975E\u6CD5");
      err.statusCode = 400;
      err.code = "INVALID_JSON";
      return Promise.reject(err);
    }
  }
  if (typeof req?.on !== "function") {
    return Promise.resolve(void 0);
  }
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    let settled = false;
    const fail = (message, statusCode, code) => {
      if (settled) return;
      settled = true;
      const err = new Error(message);
      err.statusCode = statusCode;
      err.code = code;
      reject(err);
    };
    req.on("data", (chunk) => {
      if (settled) return;
      const len = typeof chunk?.byteLength === "number" ? chunk.byteLength : String(chunk || "").length;
      total += len;
      if (total > maxBytes) {
        try {
          req.destroy?.();
        } catch {
        }
        fail("\u8BF7\u6C42\u4F53\u8D85\u8FC7 16MB \u4E0A\u9650", 413, "PAYLOAD_TOO_LARGE");
        return;
      }
      chunks.push(chunk);
    });
    req.on("end", () => {
      if (settled) return;
      settled = true;
      if (chunks.length === 0) {
        resolve({});
        return;
      }
      try {
        const raw = typeof Buffer !== "undefined" && chunks.every((c) => typeof c !== "string") ? Buffer.concat(chunks).toString("utf8") : chunks.map((c) => String(c)).join("");
        resolve(raw.trim() ? JSON.parse(raw) : {});
      } catch {
        const err = new Error("\u8BF7\u6C42 JSON \u683C\u5F0F\u975E\u6CD5");
        err.statusCode = 400;
        err.code = "INVALID_JSON";
        reject(err);
      }
    });
    req.on("error", () => {
      fail("\u8BFB\u53D6\u8BF7\u6C42\u4F53\u5931\u8D25", 400, "INVALID_JSON");
    });
  });
}
function writeNodeJsonResponse(res, status, headers, body) {
  const payload = JSON.stringify(body);
  const outHeaders = {
    "Content-Type": "application/json; charset=utf-8",
    "Cache-Control": "no-store",
    ...headers
  };
  if (typeof res?.writeHead === "function" && typeof res?.end === "function") {
    res.writeHead(status, outHeaders);
    res.end(payload);
    return;
  }
  if (typeof res?.setHeader === "function") {
    for (const [k, v] of Object.entries(outHeaders)) {
      res.setHeader(k, v);
    }
  }
  if (typeof res?.status === "function" && typeof res?.json === "function") {
    res.status(status).json(body);
    return;
  }
  if (typeof res?.statusCode === "number") {
    res.statusCode = status;
  }
  res?.end?.(payload);
}
function createPrismBffProxy(options) {
  const baseUrl = String(options?.baseUrl || "").replace(/\/+$/, "");
  if (!baseUrl) {
    throw new Error("createPrismBffProxy requires `baseUrl`.");
  }
  const apiKey = String(options.apiKey || "").trim();
  const maxBodyBytes = typeof options.maxBodyBytes === "number" && options.maxBodyBytes > 0 ? options.maxBodyBytes : DEFAULT_PRISM_BFF_MAX_BODY_BYTES;
  const timeoutMs = typeof options.timeoutMs === "number" && options.timeoutMs > 0 ? options.timeoutMs : DEFAULT_PRISM_BFF_TIMEOUT_MS;
  const allowedSet = new Set(
    (options.allowedPaths && options.allowedPaths.length > 0 ? options.allowedPaths : [...DEFAULT_PRISM_BFF_ALLOWED_PATHS]).map((p) => normalizeRoutePath(p))
  );
  const doFetch = options.fetchImpl || ((url, init) => {
    if (typeof globalThis !== "undefined" && typeof globalThis.fetch === "function") {
      return globalThis.fetch(url, init);
    }
    throw new Error("\u5F53\u524D\u8FD0\u884C\u73AF\u5883\u7F3A\u5C11 fetch\uFF0C\u8BF7\u901A\u8FC7 fetchImpl \u4F20\u5165 HTTP \u5BA2\u6237\u7AEF");
  });
  async function forward(input) {
    const method = String(input.method || "GET").toUpperCase();
    const routePath = normalizeRoutePath(input.path);
    if (!allowedSet.has(routePath)) {
      return {
        status: 404,
        headers: {},
        body: {
          ok: false,
          code: "ROUTE_NOT_ALLOWED",
          error: `\u4E0D\u5141\u8BB8\u8F6C\u53D1\u7684\u8DEF\u5F84: ${routePath}`
        }
      };
    }
    if (routePath === "/v1/ready" && method !== "GET") {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: "METHOD_NOT_ALLOWED", error: "\u4EC5\u652F\u6301 GET /v1/ready" }
      };
    }
    if (routePath !== "/v1/ready" && method !== "POST") {
      return {
        status: 405,
        headers: {},
        body: { ok: false, code: "METHOD_NOT_ALLOWED", error: `\u4EC5\u652F\u6301 POST ${routePath}` }
      };
    }
    const headers = {};
    if (method !== "GET") headers["Content-Type"] = "application/json";
    if (apiKey && routePath !== "/v1/ready") {
      headers.Authorization = `Bearer ${apiKey}`;
    }
    let serializedBody;
    if (method !== "GET") {
      serializedBody = typeof input.body === "string" ? input.body : JSON.stringify(input.body ?? {});
      const byteLength = typeof Buffer !== "undefined" ? Buffer.byteLength(serializedBody, "utf8") : serializedBody.length;
      if (byteLength > maxBodyBytes) {
        return {
          status: 413,
          headers: {},
          body: {
            ok: false,
            code: "PAYLOAD_TOO_LARGE",
            error: "\u8BF7\u6C42\u4F53\u8D85\u8FC7\u5141\u8BB8\u4E0A\u9650"
          }
        };
      }
    }
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    let timedOut = false;
    const onExternalAbort = () => controller?.abort();
    if (input.signal && controller) {
      if (input.signal.aborted) controller.abort();
      else input.signal.addEventListener?.("abort", onExternalAbort, { once: true });
    }
    const timer = controller ? setTimeout(() => {
      timedOut = true;
      controller.abort();
    }, timeoutMs) : null;
    try {
      const upstreamRes = await doFetch(`${baseUrl}${routePath}`, {
        method,
        headers,
        ...serializedBody !== void 0 ? { body: serializedBody } : {},
        ...controller ? { signal: controller.signal } : {}
      });
      const data = await upstreamRes.json().catch(() => ({}));
      const outHeaders = {};
      const retryAfter = readUpstreamHeader(upstreamRes.headers, "retry-after");
      if (retryAfter) outHeaders["Retry-After"] = retryAfter;
      return {
        status: upstreamRes.status,
        headers: outHeaders,
        body: data && typeof data === "object" ? data : {}
      };
    } catch (err) {
      if (timedOut || err?.name === "AbortError") {
        return {
          status: 504,
          headers: {},
          body: {
            ok: false,
            code: "INFERENCE_TIMEOUT",
            error: "Prism \u63A8\u7406\u7F51\u5173\u54CD\u5E94\u8D85\u65F6"
          }
        };
      }
      return {
        status: 502,
        headers: {},
        body: {
          ok: false,
          code: "ASR_UPSTREAM_ERROR",
          error: "Prism \u63A8\u7406\u7F51\u5173\u4E0A\u6E38\u8FDE\u63A5\u5F02\u5E38"
        }
      };
    } finally {
      if (timer) clearTimeout(timer);
      if (input.signal) input.signal.removeEventListener?.("abort", onExternalAbort);
    }
  }
  async function handleNodeRequest(req, res, opts = {}) {
    const rawUrl = req?.originalUrl || req?.url || req?.path || "/";
    const routePath = normalizeRoutePath(rawUrl, opts.stripPrefix);
    const method = String(req?.method || "GET").toUpperCase();
    let body;
    if (method !== "GET" && method !== "HEAD") {
      try {
        body = await readNodeRequestJson(req, maxBodyBytes);
      } catch (err) {
        writeNodeJsonResponse(
          res,
          Number(err?.statusCode) || 400,
          {},
          {
            ok: false,
            code: err?.code || "INVALID_JSON",
            error: err?.message || "\u8BF7\u6C42\u4F53\u89E3\u6790\u5931\u8D25"
          }
        );
        return;
      }
    }
    const result = await forward({ method, path: routePath, body });
    writeNodeJsonResponse(res, result.status, result.headers, result.body);
  }
  return { forward, handleNodeRequest };
}
export {
  DEFAULT_PRISM_BFF_ALLOWED_PATHS,
  DEFAULT_PRISM_BFF_MAX_BODY_BYTES,
  DEFAULT_PRISM_BFF_TIMEOUT_MS,
  createPrismBffProxy
};

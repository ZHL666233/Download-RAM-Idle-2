/* Load before Unity's framework. The build may prepend window.GITYX_TRANSLATIONS
 * and window.GITYX_TRANSLATION_FRAGMENTS as plain source -> Chinese objects.
 * Only newly allocated display strings change; input managed strings stay intact.
 */
(() => {
  "use strict";
  const own = (object, key) => Object.prototype.hasOwnProperty.call(object, key);
  let dictionary = window.GITYX_TRANSLATIONS || {};
  let fragments = [];
  let fragmentPattern = null;
  let fragmentTargets = new Map();
  const stringCache = new Map();
  const CACHE_LIMIT = 2048;
  const untranslated = new Set();
  const residual = new Map();
  const stats = { calls: 0, translated: 0, errors: 0 };
  const debug = new URLSearchParams(window.location.search).has("zh-debug");
  let debugExamples = 0;

  function isEncodedSave(source) {
    const visible = source.replace(/<[^>]*>/g, "").replace(/[\u200b\u200c\u200d\ufeff]/g, "");
    const payload = visible.replace(/\s/g, "");
    // English prose also uses the Base64 alphabet. Require a canonical payload
    // and reject ordinary runs of short words before protecting opaque saves.
    return payload.length >= 128 && payload.length % 4 === 0 &&
      /^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(payload) &&
      !/(?:^|\s)[A-Za-z]{1,16}(?:\s+[A-Za-z]{1,16}){5,}(?=\s|$)/.test(visible);
  }

  function setTranslations(exact, partial = {}) {
    dictionary = exact || {};
    stringCache.clear();
    untranslated.clear();
    residual.clear();
    fragments = Object.entries(partial)
      .filter(([source, target]) => source && source !== target)
      .sort((a, b) => b[0].length - a[0].length)
      .map(([source, target]) => {
        const escaped = source.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const left = /^[A-Za-z0-9_]/.test(source) ? "(?<![A-Za-z0-9_])" : "";
        const right = /[A-Za-z0-9_]$/.test(source) ? "(?![A-Za-z0-9_])" : "";
        return [source, String(target), left + escaped + right];
      });
    fragmentTargets = new Map(fragments.map(([source, target]) => [source, target]));
    fragmentPattern = fragments.length ? new RegExp(fragments.map((entry) => entry[2]).join("|"), "g") : null;
  }

  function exactText(source) {
    if (own(dictionary, source)) return dictionary[source];
    const inner = source.trim();
    if (own(dictionary, inner)) {
      return source.slice(0, source.indexOf(inner)) + dictionary[inner] + source.slice(source.indexOf(inner) + inner.length);
    }
    return null;
  }

  function translatePlain(source) {
    const exact = exactText(source);
    if (exact !== null) return exact;
    // Find every replacement in the original input. Multiline descriptions
    // must stay together, and generated Chinese must never be translated again.
    const replacements = [];
    for (const line of source.matchAll(/[^\r\n]+/g)) {
      const translated = exactText(line[0]);
      if (translated !== null) replacements.push({ start: line.index, end: line.index + line[0].length, text: translated });
    }
    if (fragmentPattern) {
      for (const match of source.matchAll(fragmentPattern)) {
        replacements.push({ start: match.index, end: match.index + match[0].length, text: fragmentTargets.get(match[0]) });
      }
    }
    replacements.sort((a, b) => a.start - b.start || b.end - a.end);
    let result = "";
    let cursor = 0;
    for (const replacement of replacements) {
      if (replacement.start < cursor) continue;
      result += source.slice(cursor, replacement.start) + replacement.text;
      cursor = replacement.end;
    }
    return result + source.slice(cursor);
  }

  function resolveText(source) {
    if (isEncodedSave(source)) return source;
    const clock = /^(\d{1,2}:\d{2}) (AM|PM)(\n[\d/]+)?$/.exec(source);
    if (clock) return (clock[2] === "AM" ? "上午 " : "下午 ") + clock[1] + (clock[3] || "");
    const run = /^You've spent ([\d. dhms]+) in this (CPU|SPU)$/.exec(source);
    if (run) {
      const units = { d: " 天", h: " 小时", m: " 分钟", s: " 秒" };
      const elapsed = run[1].replace(/([\d.]+)([dhms])/g, (_, value, unit) => value + units[unit]);
      return "本轮 " + run[2] + " 已用时 " + elapsed;
    }
    const exact = exactText(source);
    if (exact !== null) return exact;
    if (!/[A-Za-z]/.test(source)) return source;
    // Keep TMP attributes and visible URLs / email addresses byte-for-byte.
    const protectedAddress = /((?:https?:\/\/|www\.)[^\s<>]+|(?:mailto:)?[A-Za-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}|\b(?:[A-Za-z0-9-]+\.)+(?:com|org|net|io|dev|app|click|games|cn|uk|de|jp)(?:\/[^\s<>]*)?)/gi;
    return source.split(/(<[^>]*>)/g).map((part) => {
      if (part.startsWith("<")) return part;
      const translated = exactText(part);
      if (translated !== null) return translated;
      return part.split(protectedAddress).map((segment, index) => index % 2 ? segment : translatePlain(segment)).join("");
    }).join("");
  }

  function translateText(source) {
    if (stringCache.has(source)) return stringCache.get(source);
    const result = resolveText(source);
    if (stringCache.size >= CACHE_LIMIT) stringCache.delete(stringCache.keys().next().value);
    stringCache.set(source, result);
    return result;
  }

  function translate(module, pointer) {
    stats.calls++;
    if (!pointer) return pointer;
    try {
      const heap = module.HEAPU16;
      // 32-bit Il2CppString: object header (8), UTF-16 length (4), chars.
      const length = module.HEAP32[(pointer + 8) >>> 2];
      if (length < 0 || length > 20000 || pointer + 12 + length * 2 > heap.byteLength) return pointer;
      const offset = (pointer + 12) >>> 1;
      let source = "";
      for (let start = 0; start < length; start += 4096) {
        source += String.fromCharCode(...heap.subarray(offset + start, offset + Math.min(start + 4096, length)));
      }
      // Save export strings are opaque data, never text or debug diagnostics.
      if (isEncodedSave(source)) return pointer;
      const translated = translateText(source);
      if (debug && typeof translated === "string" && translated !== source && residual.size < 200) {
        const letters = translated.replace(/<[^>]*>|https?:\/\/\S+|\b(?:CPU|DSG|RAM|SC|PC|AP|GHz|KB|MB|GB|TB|K|M|B)\b/gi, "");
        if (/[A-Za-z]{3}/.test(letters)) residual.set(source, { source, translated });
      }
      if (debug && debugExamples++ < 5) {
        console.log("ZH_HOOK_SAMPLE " + JSON.stringify({ pointer, length, source, translated }));
      }
      if (typeof translated !== "string" || translated.length > 50000 || translated === source) {
        if (/[A-Za-z]{2}/.test(source) && untranslated.size < 1000) untranslated.add(source);
        return pointer;
      }
      const allocate = module.asm.gityx_allocate_string;
      const result = allocate(translated.length, 0);
      if (!result) return pointer;
      // Allocation can grow WASM memory, so obtain the current heap afterwards.
      const currentHeap = module.HEAPU16;
      if (result + 14 + translated.length * 2 > currentHeap.byteLength ||
          module.HEAP32[(result + 8) >>> 2] !== translated.length) {
        throw new Error("分配后的托管字符串长度与译文不符");
      }
      const destination = (result + 12) >>> 1;
      for (let index = 0; index < translated.length; index++) {
        currentHeap[destination + index] = translated.charCodeAt(index);
      }
      currentHeap[destination + translated.length] = 0;
      stats.translated++;
      // Never cache managed pointers in JS: IL2CPP's GC cannot trace JS roots.
      return result;
    } catch (error) {
      if (stats.errors++ === 0) console.error("显示汉化入口异常，已保留原文：", error);
      return pointer;
    }
  }

  setTranslations(dictionary, window.GITYX_TRANSLATION_FRAGMENTS || {});
  window.GityxTextLocalization = { translate, translateText, setTranslations, stats, untranslated, residual };
  if (debug) {
    console.log("ZH_HOOK_READY " + JSON.stringify({ exact: Object.keys(dictionary).length, fragments: fragments.length }));
    const reported = new Set();
    const reportedResidual = new Set();
    setInterval(() => {
      const fresh = [...untranslated].filter((source) => !reported.has(source));
      for (const source of fresh) reported.add(source);
      const remaining = [...residual.values()].filter(({ source }) => !reportedResidual.has(source));
      for (const { source } of remaining) reportedResidual.add(source);
      console.log("ZH_HOOK_STATUS " + JSON.stringify({ ...stats, untranslated: fresh, residual: remaining }));
    }, 20000);
  }
})();

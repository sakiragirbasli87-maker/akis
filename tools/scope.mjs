// Kapsam analizi: main ve lazy parçaların üst düzey adlarını ve kullanımlarını çıkarır.
// node scope.mjs main.jsx lazy_body.jsx  →  JSON
import fs from "node:fs";
import { createRequire } from "node:module";
const require = createRequire(process.env.NODE_PATH + "/");
const esbuild = require("esbuild");
const acorn = require("acorn");
const walk = require("acorn-walk");

const toJs = (file) => esbuild.transformSync(fs.readFileSync(file, "utf8"), { loader: "jsx", jsx: "automatic", format: "esm", target: "es2022" }).code;
const parse = (code) => acorn.parse(code, { ecmaVersion: "latest", sourceType: "module" });

function patternNames(p, out) {
  if (!p) return;
  if (p.type === "Identifier") out.add(p.name);
  else if (p.type === "ObjectPattern") p.properties.forEach((q) => patternNames(q.type === "RestElement" ? q.argument : q.value, out));
  else if (p.type === "ArrayPattern") p.elements.forEach((q) => patternNames(q, out));
  else if (p.type === "RestElement") patternNames(p.argument, out);
  else if (p.type === "AssignmentPattern") patternNames(p.left, out);
}
function topLevel(ast) {
  const decls = new Set(), imports = new Set();
  for (const n of ast.body) {
    const d = n.type === "ExportNamedDeclaration" ? n.declaration : n;
    if (!d) continue;
    if (d.type === "ImportDeclaration") d.specifiers.forEach((s) => imports.add(s.local.name));
    else if (d.type === "VariableDeclaration") d.declarations.forEach((v) => patternNames(v.id, decls));
    else if ((d.type === "FunctionDeclaration" || d.type === "ClassDeclaration") && d.id) decls.add(d.id.name);
  }
  return { decls, imports };
}
// serbest (bu dosyada tanımlanmamış) kullanılan adlar: kaba ama güvenli — tüm Identifier referansları
function refs(ast) {
  const used = new Set();
  walk.fullAncestor(ast, (node, _s, anc) => {
    if (node.type !== "Identifier") return;
    const p = anc[anc.length - 2];
    if (p && (p.type === "MemberExpression" && p.property === node && !p.computed)) return;
    if (p && (p.type === "Property" || p.type === "MethodDefinition" || p.type === "PropertyDefinition") && p.key === node && !p.computed && !p.shorthand) return;
    if (p && (p.type === "ImportSpecifier" || p.type === "ExportSpecifier" || p.type === "LabeledStatement" || p.type === "BreakStatement" || p.type === "ContinueStatement")) return;
    used.add(node.name);
  });
  return used;
}
// yerel bağlamalar (fonksiyon parametreleri, blok değişkenleri) — tanımsız ad kontrolünde yanlış alarmı önler
function locals(ast) {
  const s = new Set();
  walk.full(ast, (n) => {
    if (n.type === "VariableDeclarator") patternNames(n.id, s);
    if (/Function/.test(n.type)) { n.params.forEach((p) => patternNames(p, s)); if (n.id) s.add(n.id.name); }
    if (n.type === "CatchClause" && n.param) patternNames(n.param, s);
    if (n.type === "ClassDeclaration" && n.id) s.add(n.id.name);
  });
  return s;
}

const mainAst = parse(toJs(process.argv[2]));
const lazyAst = parse(toJs(process.argv[3]));
const M = topLevel(mainAst), Lz = topLevel(lazyAst);
const lazyRefs = refs(lazyAst), lazyLocals = locals(lazyAst), mainRefs = refs(mainAst), mainLocals = locals(mainAst);
const lazyNeeds = [...lazyRefs].filter((n) => M.decls.has(n) && !Lz.decls.has(n) && !Lz.imports.has(n)).sort();
const G = new Set(Object.getOwnPropertyNames(globalThis).concat(["window", "document", "navigator", "location", "localStorage", "sessionStorage", "indexedDB", "Notification", "CompressionStream", "DecompressionStream", "requestAnimationFrame", "cancelAnimationFrame", "requestIdleCallback", "ResizeObserver", "IntersectionObserver", "MutationObserver", "HTMLElement", "HTMLInputElement", "Blob", "File", "FileReader", "Image", "getComputedStyle", "matchMedia", "innerWidth", "innerHeight", "screen", "history", "alert", "confirm", "caches", "Response", "Request", "Headers", "undefined", "arguments", "this", "addEventListener", "removeEventListener", "scrollTo", "open", "print", "prompt"]));
const lazyUnknown = [...lazyRefs].filter((n) => !M.decls.has(n) && !Lz.decls.has(n) && !Lz.imports.has(n) && !lazyLocals.has(n) && !G.has(n)).sort();
const mainUsesLazy = [...mainRefs].filter((n) => Lz.decls.has(n) && !M.decls.has(n) && !M.imports.has(n) && !mainLocals.has(n)).sort();
process.stdout.write(JSON.stringify({ lazyNeeds, lazyDecls: [...Lz.decls].sort(), lazyUnknown, mainUsesLazy }));

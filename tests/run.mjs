// 🧪 Corre las pruebas de tests/**/*.test.ts: arma cada una con esbuild (con el alias "@/" de la
// app y los dobles de prueba de tests/stubs) y la ejecuta con el runner de Node.
//   npm test                    → todas
//   npm test -- tests/pesos     → solo las de una carpeta
// No necesita base de datos, llaves ni internet: Supabase, Wompi y Telegram son de mentira.
import { spawnSync } from "node:child_process";
import { mkdirSync, readdirSync, rmSync, statSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

// esbuild llega con las dependencias del proyecto (no es directa): si algún día falta, se avisa claro.
let build;
try {
  ({ build } = await import("esbuild"));
} catch {
  console.error("Falta esbuild para armar las pruebas. Instálalo con: npm i -D esbuild --legacy-peer-deps");
  process.exit(1);
}

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const APP = path.join(ROOT, "app");
const STUBS = path.join(ROOT, "tests", "stubs");
// Dentro de node_modules para que "next/server.js" se resuelva desde el proyecto.
const OUT = path.join(ROOT, "node_modules", ".cache", "umbral-tests");

// Módulos de la app que en las pruebas se reemplazan por dobles (sin red ni base de datos).
const DOUBLES = {
  "@/lib/grants": "grants.ts",
  "@/lib/notify": "notify.ts",
  "@/lib/live-server": "live-server.ts",
};

function findTests(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const full = path.join(dir, name);
    if (name === "stubs" || name === "node_modules") continue;
    if (statSync(full).isDirectory()) out.push(...findTests(full));
    else if (name.endsWith(".test.ts")) out.push(full);
  }
  return out;
}

const targets = process.argv.slice(2).map((p) => path.resolve(ROOT, p));
const all = findTests(path.join(ROOT, "tests"));
const files = targets.length ? all.filter((f) => targets.some((t) => f.startsWith(t))) : all;
if (!files.length) {
  console.error("No hay pruebas para correr.");
  process.exit(1);
}

rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const bundles = [];
for (const file of files) {
  const outfile = path.join(OUT, path.relative(path.join(ROOT, "tests"), file).replace(/[\\/]/g, "__").replace(/\.ts$/, ".mjs"));
  await build({
    entryPoints: [file],
    outfile,
    bundle: true,
    platform: "node",
    format: "esm",
    target: "node20",
    external: ["node:*", "@supabase/supabase-js"],
    logLevel: "warning",
    plugins: [
      {
        name: "umbral-alias",
        setup(b) {
          b.onResolve({ filter: /^next\/server$/ }, () => ({ path: "next/server.js", external: true }));
          b.onResolve({ filter: /^@\// }, (a) => {
            if (DOUBLES[a.path]) return { path: path.join(STUBS, DOUBLES[a.path]) };
            const base = path.join(APP, a.path.slice(2));
            for (const ext of [".ts", ".tsx", "/index.ts"]) {
              try {
                if (statSync(base + ext).isFile()) return { path: base + ext };
              } catch {
                /* se prueba la siguiente */
              }
            }
            return { path: base + ".ts" };
          });
        },
      },
    ],
  });
  bundles.push(outfile);
}

const run = spawnSync(process.execPath, ["--test", "--no-warnings", ...bundles], { stdio: "inherit", cwd: ROOT });
process.exit(run.status ?? 1);

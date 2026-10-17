// Recupera el código fuente de Umbral guardado en Vercel.
//
// Uso (en tu computador, con Node 18 o superior):
//   1. Crea un token en https://vercel.com/account/tokens (dale acceso a tu equipo).
//   2. En la terminal, en una carpeta vacía:
//        Windows (PowerShell):  $env:VERCEL_TOKEN="tu_token"; node recuperar-umbral.mjs
//        Mac/Linux:             VERCEL_TOKEN=tu_token node recuperar-umbral.mjs
//   3. El código queda en la carpeta ./umbral-src
//
// El token solo se usa en tu computador; no lo compartas con nadie.

import { mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import path from "node:path";

const DEPLOYMENT_ID = "dpl_4XzDtVoigSvM4SG9UkGMBTHXznZ8"; // último despliegue en producción de umbral.network
const TEAM_ID = "team_smpenKGyOZvw2xL8GN9PviQY";
const OUT_DIR = "umbral-src";
const SKIP_DIRS = new Set(["node_modules", ".next", ".git"]);
const ONLY_SOURCE = !process.argv.includes("--incluir-build"); // por defecto ignora la carpeta "out" (build compilado)

const token = process.env.VERCEL_TOKEN;
if (!token) {
  console.error("Falta la variable VERCEL_TOKEN. Lee las instrucciones al inicio del archivo.");
  process.exit(1);
}

const api = (p) =>
  `https://api.vercel.com${p}${p.includes("?") ? "&" : "?"}teamId=${TEAM_ID}`;

async function get(p) {
  for (let intento = 1; intento <= 4; intento++) {
    const res = await fetch(api(p), { headers: { Authorization: `Bearer ${token}` } });
    if (res.status === 429 || res.status >= 500) {
      await new Promise((r) => setTimeout(r, 1500 * intento));
      continue;
    }
    if (!res.ok) throw new Error(`${res.status} ${await res.text()}`);
    return res;
  }
  throw new Error(`Demasiados reintentos para ${p}`);
}

function collect(nodes, prefix, out) {
  for (const n of nodes) {
    const rel = prefix ? `${prefix}/${n.name}` : n.name;
    if (n.type === "directory") {
      if (SKIP_DIRS.has(n.name)) continue;
      if (ONLY_SOURCE && !prefix && n.name === "out") continue;
      collect(n.children || [], rel, out);
    } else if (n.type === "file") {
      out.push({ rel, uid: n.uid });
    }
  }
}

async function main() {
  console.log("Leyendo la lista de archivos del despliegue...");
  const tree = await (await get(`/v6/deployments/${DEPLOYMENT_ID}/files`)).json();
  const files = [];
  collect(tree, "", files);
  console.log(`${files.length} archivos por descargar.`);

  let ok = 0;
  const fallidos = [];
  const queue = [...files];

  async function worker() {
    while (queue.length) {
      const f = queue.shift();
      try {
        const res = await get(`/v8/deployments/${DEPLOYMENT_ID}/files/${f.uid}`);
        let buf;
        const type = res.headers.get("content-type") || "";
        if (type.includes("application/json")) {
          const body = await res.json();
          buf = Buffer.from(body.data ?? "", "base64");
        } else {
          buf = Buffer.from(await res.arrayBuffer());
        }
        // Vercel identifica cada archivo con el SHA1 de su contenido: sirve para verificar.
        const sha = createHash("sha1").update(buf).digest("hex");
        if (sha !== f.uid) throw new Error("el contenido no coincide con el original");

        // La carpeta "src" de Vercel es la raíz de tu proyecto.
        const destino = path.join(OUT_DIR, f.rel.replace(/^src\//, ""));
        await mkdir(path.dirname(destino), { recursive: true });
        await writeFile(destino, buf);
        ok++;
        if (ok % 25 === 0) console.log(`  ${ok}/${files.length}`);
      } catch (e) {
        fallidos.push(`${f.rel}: ${e.message}`);
      }
    }
  }

  await Promise.all(Array.from({ length: 6 }, worker));

  console.log(`\nListo: ${ok} de ${files.length} archivos recuperados en ./${OUT_DIR}`);
  if (fallidos.length) {
    console.log("No se pudieron recuperar:");
    for (const f of fallidos) console.log("  - " + f);
  }
}

main().catch((e) => {
  console.error("Error:", e.message);
  process.exit(1);
});

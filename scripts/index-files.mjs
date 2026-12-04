// Lists public/files so File Explorer can show it. Runs before every build.
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join } from "node:path";

const ROOT = "public/files";
const out = [];

function walk(rel) {
  for (const e of readdirSync(join(ROOT, rel), { withFileTypes: true })) {
    if (e.name.startsWith(".") || (!rel && e.name === "README.txt")) continue;
    const path = rel ? `${rel}/${e.name}` : e.name;
    if (e.isDirectory()) { out.push({ path, folder: true }); walk(path); continue; }
    if (!e.isFile()) continue;
    const item = { path, size: statSync(join(ROOT, path)).size };
    if (/\.url$/i.test(e.name)) {
      const link = readFileSync(join(ROOT, path), "utf8").match(/^URL=(https:\/\/\S+)/m)?.[1];
      if (link) item.link = link;
    }
    out.push(item);
  }
}

walk("");
out.sort((a, b) => a.path.localeCompare(b.path));
writeFileSync("src/lib/files.generated.json", JSON.stringify(out, null, 2) + "\n");
console.log(`Indexed ${out.length} items from ${ROOT}`);

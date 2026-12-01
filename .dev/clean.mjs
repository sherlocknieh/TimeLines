import { existsSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const removeAll = args.includes("--all");

const targets = ["_dist"];
if (removeAll) targets.push("node_modules");

const removed = [];
for (const target of targets) {
  const path = join(root, target);
  if (!existsSync(path)) continue;
  rmSync(path, { recursive: true, force: true });
  removed.push(target);
}

if (removed.length === 0) {
  console.log("没有需要清理的文件。");
} else {
  console.log(`已清理：${removed.join("、")}`);
}

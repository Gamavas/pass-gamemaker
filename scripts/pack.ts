// Builds dist/GamavasPass-<version>.yymps, the local package GameMaker imports (Tools → Import Local
// Package): the files in package/, plus yymanifest.xml listing each with its MD5, in the layout of
// YoYo Games' own extension packages.
import { createHash } from "node:crypto";
import { mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";

export const PACKAGE_DIR = fileURLToPath(new URL("../package/", import.meta.url));
const MANIFEST = "yymanifest.xml";

/** The package's files, project file and metadata first, with forward slashes. */
export function packageFiles(dir = PACKAGE_DIR) {
  const files: string[] = [];
  const walk = (at: string) => {
    for (const name of readdirSync(at).sort()) {
      const path = join(at, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (name !== MANIFEST && name !== ".DS_Store")
        files.push(relative(dir, path).split("\\").join("/"));
    }
  };
  walk(dir);
  const first = (f: string) => (f.endsWith(".yyp") ? 0 : f === "metadata.json" ? 1 : 2);
  return files.sort((a, b) => first(a) - first(b) || a.localeCompare(b));
}

export function manifest(dir = PACKAGE_DIR) {
  const lines = packageFiles(dir).map((file) => {
    const md5 = createHash("md5")
      .update(readFileSync(join(dir, file)))
      .digest("hex")
      .toUpperCase();
    return `\t<file md5="${md5}">${file.split("/").join("\\")}</file>`;
  });
  return `\uFEFF<?xml version="1.0" encoding="utf-8"?>\r\n<files>\r\n${lines.join("\r\n")}\r\n</files>`;
}

if (import.meta.main) {
  const { version } = JSON.parse(readFileSync(join(PACKAGE_DIR, "metadata.json"), "utf8"));
  const dist = fileURLToPath(new URL("../dist/", import.meta.url));
  mkdirSync(dist, { recursive: true });
  const out = join(dist, `GamavasPass-${version}.yymps`);
  rmSync(out, { force: true });
  writeFileSync(join(PACKAGE_DIR, MANIFEST), manifest());
  try {
    const files = [...packageFiles(), MANIFEST];
    const zip = Bun.spawnSync(["zip", "-X", "-q", out, ...files], {
      cwd: PACKAGE_DIR,
      stderr: "inherit",
    });
    if (zip.exitCode !== 0) throw new Error(`zip failed (${zip.exitCode})`);
    console.log(`dist/GamavasPass-${version}.yymps: ${files.length} files`);
  } finally {
    rmSync(join(PACKAGE_DIR, MANIFEST), { force: true });
  }
}

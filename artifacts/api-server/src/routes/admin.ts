import { Router, type IRouter } from "express";
import { execSync } from "child_process";
import { existsSync } from "fs";
import { resolve, dirname } from "path";
import { createRequire } from "node:module";
import { logger } from "../lib/logger.js";

const _require = createRequire(import.meta.url);
// archiver v8 is ESM-only; require() returns a namespace object containing ZipArchive/TarArchive/etc.
const archiverNs = _require("archiver") as { ZipArchive: new (opts?: Record<string, unknown>) => any };
const ZipArchive = archiverNs.ZipArchive;

const ADMIN_SECRET = process.env.ADMIN_SECRET ?? "xelium_admin_2025";

// Find the monorepo workspace root by walking up from this file until we see pnpm-workspace.yaml.
// This is robust to both source (`src/routes/admin.ts`) and bundled (`dist/index.mjs`) locations.
function findWorkspaceRoot(startDir: string): string {
  let dir = startDir;
  while (true) {
    if (existsSync(resolve(dir, "pnpm-workspace.yaml"))) {
      return dir;
    }
    const parent = dirname(dir);
    if (parent === dir) {
      throw new Error("Could not find workspace root (pnpm-workspace.yaml)");
    }
    dir = parent;
  }
}

const WORKSPACE_ROOT = findWorkspaceRoot(import.meta.dirname);
const WEB_DIST = resolve(WORKSPACE_ROOT, "artifacts/xelium-web/dist/public");

const router: IRouter = Router();

router.post("/admin/build-and-download", async (req, res): Promise<void> => {
  const token = req.headers["x-admin-token"] ?? req.body?.token;
  if (token !== ADMIN_SECRET) {
    res.status(403).json({ error: "Forbidden" });
    return;
  }

  req.log.info("Admin: starting web build");

  let buildOut = "";
  let buildErr = "";
  try {
    // Run the web build
    buildOut = execSync(
      "pnpm --filter @workspace/xelium-web run build",
      {
        cwd: WORKSPACE_ROOT,
        encoding: "utf8",
        timeout: 180_000,
        env: { ...process.env, PORT: "3000", BASE_PATH: "/" },
      },
    );
  } catch (err: any) {
    buildOut = err.stdout?.toString() ?? "";
    buildErr = err.stderr?.toString() ?? err.message ?? "";
    logger.error({ err: buildErr, stdout: buildOut }, "Admin: web build failed");
    res.status(500).json({ error: "Build failed", details: buildErr || buildOut });
    return;
  }

  logger.info({ stdout: buildOut.slice(0, 500), dist: WEB_DIST, exists: existsSync(WEB_DIST) }, "Admin: build completed");

  if (!existsSync(WEB_DIST)) {
    res.status(500).json({ error: "Build output not found", stdout: buildOut });
    return;
  }

  req.log.info("Admin: build succeeded, streaming ZIP");

  res.setHeader("Content-Type", "application/zip");
  res.setHeader("Content-Disposition", 'attachment; filename="xelium-web.zip"');

  const archive = new ZipArchive({ zlib: { level: 6 } });
  archive.pipe(res);
  archive.directory(WEB_DIST, "xelium-web");
  archive.finalize();
});

export default router;

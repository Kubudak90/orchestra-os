import { openPromise } from "yauzl";
import { createHash } from "node:crypto";
import { crc32 } from "node:zlib";
import { accessSync, constants } from "node:fs";
import { open, readdir, lstat, mkdtemp, rm } from "node:fs/promises";
import { join, extname, basename, delimiter, isAbsolute } from "node:path";
import { execFile } from "node:child_process";
import { tmpdir, homedir } from "node:os";
import { promisify } from "node:util";
import type { FastifyInstance } from "fastify";
import type { DatabaseSync } from "node:sqlite";
import type { Delivery } from "./channels.ts";
const run = promisify(execFile);
export async function inspect(file: string) {
  const hash = createHash("sha256");
  const handle = await open(file, constants.O_RDONLY | constants.O_NOFOLLOW);
  for await (const part of handle.createReadStream()) hash.update(part);
  const zip = await openPromise(file, {
    lazyEntries: true,
    autoClose: false,
    strictFileNames: true,
  });
  let bytes = 0,
    count = 0;
  const names = new Set<string>(),
    formats = new Set<string>();
  try {
    if (zip.entryCount > 10000) throw Error("Sınır");
    for await (const entry of zip.eachEntry()) {
      const name = entry.fileName.normalize("NFC").toLowerCase();
      if (
        names.has(name) ||
        name.includes("\\") ||
        /[\x00-\x1f]/.test(name) ||
        name.split("/").includes("..") ||
        name.startsWith("/") ||
        entry.isEncrypted() ||
        ((entry.externalFileAttributes >>> 16) & 0xf000) === 0xa000
      )
        throw Error("Dosya");
      names.add(name);
      if (name.endsWith("/")) continue;
      if ((bytes += entry.uncompressedSize) > 4 * 1024 ** 3)
        throw Error("Boyut");
      let crc = 0;
      for await (const data of await zip.openReadStreamPromise(entry))
        crc = crc32(data, crc);
      if (crc !== entry.crc32) throw Error("CRC");
      count++;
      const ext = extname(name).slice(1);
      if (
        [
          "blend",
          "fbx",
          "obj",
          "glb",
          "png",
          "wav",
          "mp3",
          "svg",
          "unitypackage",
          "gd",
          "cs",
          "py",
          "jpg",
          "tga",
          "mp4",
          "gltf",
          "ogg",
          "zip",
          "pdf",
          "md",
        ].includes(ext)
      )
        formats.add(ext);
    }
    if (!count) throw Error("Boş");
    return {
      sha: hash.digest("hex"),
      summary:
        count +
        " dosya · " +
        bytes +
        " bayt · " +
        Array.from(formats).sort().join(", "),
    };
  } finally {
    zip.close();
  }
}
export function tool(name: "gemini" | "kimi" | "butler") {
  const dirs = [
    ...(process.env.PATH || "").split(delimiter),
    "/opt/homebrew/bin",
    "/usr/local/bin",
    join(homedir(), ".local/bin"),
  ];
  for (const dir of dirs.filter(isAbsolute)) {
    const file = join(dir, name);
    try {
      accessSync(file, constants.X_OK);
      return file;
    } catch {}
  }
}
export type Picker = (mode: "folder" | "file") => Promise<string | undefined>;
export function intake(
  app: FastifyInstance,
  db: DatabaseSync,
  log: (c: number, s: string) => void,
  pick?: Picker,
) {
  db.exec(`CREATE TABLE IF NOT EXISTS depot(id INTEGER PRIMARY KEY,folder TEXT);
 CREATE TABLE IF NOT EXISTS deliveries(sha TEXT PRIMARY KEY,name TEXT,job INTEGER UNIQUE,summary TEXT,gemini TEXT DEFAULT '',kimi TEXT DEFAULT '');`);
  let folder =
    process.env.ORCHESTRA_INBOX ||
    String(
      db.prepare("SELECT folder FROM depot WHERE id=1").get()?.folder || "",
    );
  let issues: string[] = [],
    busy = false,
    closed = false;
  const seen = new Map<string, string>(),
    running = new Set<string>();
  function announce() {
    if (!closed)
      for (const s of app.websocketServer.clients)
        if (s.readyState === 1) s.send("1");
  }
  async function scan(single?: string) {
    if (busy) return;
    busy = true;
    issues = [];
    try {
      const files = single
        ? [single]
        : folder
          ? (await readdir(folder, { withFileTypes: true }))
              .filter(
                (f) =>
                  f.isFile() &&
                  !f.name.startsWith(".") &&
                  /\.zip$/i.test(f.name),
              )
              .map((f) => join(folder, f.name))
          : [];
      for (const file of files) {
        if (closed) break;
        const name = basename(file);
        try {
          const stat = await lstat(file);
          if (
            !stat.isFile() ||
            !name.toLowerCase().endsWith(".zip") ||
            stat.size > 2 * 1024 ** 3
          )
            throw Error();
          const key = stat.ino + ":" + stat.size + ":" + stat.mtimeMs;
          if (!single && seen.get(file) === key) continue;
          if (!single && Date.now() - stat.mtimeMs < 10000) {
            issues.push(name + " · Yazma tamamlanması bekleniyor");
            continue;
          }
          const { sha, summary } = await inspect(file);
          const end = await lstat(file);
          if (key !== end.ino + ":" + end.size + ":" + end.mtimeMs || closed)
            throw Error();
          if (!db.prepare("SELECT sha FROM deliveries WHERE sha=?").get(sha)) {
            db.exec("BEGIN IMMEDIATE");
            try {
              const job = db
                .prepare(
                  "INSERT INTO jobs(c,title,brief,owner,kind,color) VALUES(1,?,?,1,'Manuel','#217a72')",
                )
                .run(
                  name.slice(0, -4),
                  "Babuş teslimi · " +
                    summary +
                    " · SHA-256 " +
                    sha +
                    " · Kaynağı incele, müşteri paketini ayrı hazırla ve gerçek test kanıtını kaydet.",
                ).lastInsertRowid;
              db.prepare(
                "INSERT INTO deliveries(sha,name,job,summary) VALUES(?,?,?,?)",
              ).run(sha, name, job, summary);
              log(1, "Mac Depom · " + name + " · ZIP kontrolü geçti");
              db.exec("COMMIT");
            } catch (e) {
              db.exec("ROLLBACK");
              throw e;
            }
          }
          seen.set(file, key);
        } catch {
          issues.push(
            name + " · Alınamadı. Arşivi, CRC, boyut ve erişimi kontrol et.",
          );
        }
      }
    } catch {
      issues.push("Depo klasörü okunamadı. Erişim izinlerini kontrol et.");
    } finally {
      busy = false;
      announce();
    }
  }
  const timer = setInterval(() => {
    if (folder) void scan();
  }, 30000);
  timer.unref();
  app.addHook("onClose", async () => {
    closed = true;
    clearInterval(timer);
  });
  if (folder) void scan();
  app.get("/inbox", async () => ({
    folder,
    items: db.prepare("SELECT * FROM deliveries ORDER BY job DESC").all(),
    issues,
    native: !!pick,
    busy,
    fromEnv: !!process.env.ORCHESTRA_INBOX,
    tools: {
      gumroad: !!process.env.GUMROAD_ACCESS_TOKEN,
      gemini: !!tool("gemini"),
      kimi: !!tool("kimi"),
      butler: !!tool("butler"),
    },
  }));
  app.post<{ Body: { action: string; sha: string; target: string } }>(
    "/inbox",
    async (req, res) => {
      const { action, sha, target } = req.body || {};
      const fail = (message: string) => res.code(400).send({ message });
      if (["file", "folder", "scan", "stop"].includes(action)) {
        if (busy) return fail("Tarama sürüyor");
        if (action === "scan") {
          seen.clear();
          await scan();
          return { ok: true };
        }
        if (action === "stop") {
          folder = "";
          db.exec("DELETE FROM depot");
          seen.clear();
          issues = [];
          announce();
          return { ok: true };
        }
        if (!pick) return fail("Masaüstü uygulamasını aç");
        const file = await pick(action === "file" ? "file" : "folder");
        if (file && action === "folder") {
          folder = file;
          db.prepare("INSERT OR REPLACE INTO depot VALUES(1,?)").run(folder);
          seen.clear();
        }
        if (file) await scan(action === "file" ? file : undefined);
        return { ok: true };
      }
      if (action === "gumroad") {
        const key = process.env.GUMROAD_ACCESS_TOKEN;
        if (!key) return fail("Gumroad erişimi ayarlanmamış");
        try {
          const r = await fetch("https://api.gumroad.com/v2/products", {
            headers: { Authorization: "Bearer " + key },
            redirect: "error",
            signal: AbortSignal.timeout(15000),
          });
          if (!r.ok) throw Error();
          const data = (await r.json()) as {
            products: { name: string; published: boolean }[];
          };
          return {
            out:
              data.products
                .map(
                  (p) =>
                    String(p.name) +
                    " · " +
                    (p.published ? "Yayında" : "Kapalı"),
                )
                .join("\n") || "Ürün bulunamadı",
          };
        } catch {
          return fail("Katalog alınamadı. Gumroad erişimini kontrol et.");
        }
      }
      if (!["gemini", "kimi", "butler"].includes(action))
        return fail("Bilinmeyen işlem");
      const bin = tool(action as "gemini" | "kimi" | "butler");
      if (!bin) return fail("CLI bulunamadı");
      if (running.has(action)) return fail("Bu araç çalışıyor");
      let args: string[];
      if (action === "butler") {
        if (
          typeof target !== "string" ||
          !/^\w[\w-]{0,63}\/[a-z0-9][a-z0-9-]{0,100}$/i.test(target)
        )
          return fail("kullanıcı/proje gir");
        args = ["status", target];
      } else {
        if (typeof sha !== "string") return fail("Teslim kimliği eksik");
        const d = db
          .prepare("SELECT * FROM deliveries WHERE sha=?")
          .get(sha) as Delivery | undefined;
        if (!d) return fail("Teslim bulunamadı");
        const prompt =
          "Use no tools. Do not access files. Only metadata is available: " +
          d.summary +
          ". " +
          (action === "gemini"
            ? "Write a concise Turkish integration QA checklist. No claimed tests."
            : "Write a short English marketplace listing skeleton with unknown fields marked TBD. Do not infer features, licenses or compatibility.");
        args =
          action === "gemini"
            ? ["--approval-mode", "plan", "-p", prompt]
            : ["--model", "k3.1-pro", "-p", prompt];
      }
      running.add(action);
      const cwd = await mkdtemp(join(tmpdir(), "orchestra-"));
      try {
        const env: NodeJS.ProcessEnv = {};
        for (const k of [
          "HOME",
          "USER",
          "LANG",
          "TMPDIR",
          "PATH",
          "SHELL",
          ...(action === "gemini"
            ? ["GEMINI_API_KEY", "GOOGLE_API_KEY"]
            : action === "kimi"
              ? ["KIMI_API_KEY"]
              : ["BUTLER_API_KEY"]),
        ])
          if (process.env[k]) env[k] = process.env[k];
        const { stdout } = await run(bin, args, {
          cwd,
          env,
          timeout: 120000,
          maxBuffer: 256 * 1024,
        });
        const out = stdout.trim().slice(0, 10000);
        if (!out) throw Error();
        if (action === "butler") return { out };
        db.prepare(
          action === "gemini"
            ? "UPDATE deliveries SET gemini=? WHERE sha=?"
            : "UPDATE deliveries SET kimi=? WHERE sha=?",
        ).run(out, sha);
        log(1, action + " · Taslak hazır · " + sha.slice(0, 10));
        announce();
        return { ok: true };
      } catch {
        return fail(
          "CLI çalışmadı. Sürüm, oturum, model erişimi ve bağlantıyı kontrol et.",
        );
      } finally {
        running.delete(action);
        await rm(cwd, { recursive: true, force: true });
      }
    },
  );
}

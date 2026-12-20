import { DatabaseSync } from "node:sqlite";
import { join, resolve } from "node:path";
import { homedir, tmpdir } from "node:os";
import { lstat, copyFile, mkdtemp, rm } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import { inspect, tool } from "./intake.ts";
import { pathToFileURL } from "node:url";
import { createHash } from "node:crypto";
export async function release(
  args: string[],
  root = process.env.ORCHESTRA_HOME || join(homedir(), ".orchestra-os"),
) {
  const [id, zip, target, version, approval] = args;
  if (
    !/^\d+$/.test(id || "") ||
    !zip?.toLowerCase().endsWith(".zip") ||
    !/^\w[\w-]*\/[\w-]+:[a-z0-9-]+$/i.test(target || "") ||
    !/^\d+\.\d+\.\d+$/.test(version || "")
  )
    throw Error(
      "Görev, müşteri ZIP yolu, kullanıcı/proje:kanal ve sürüm gerekli",
    );
  const db = new DatabaseSync(join(root, "studio.sqlite"), { readOnly: true });
  const cwd = await mkdtemp(join(tmpdir(), "os-release-"));
  try {
    const job = db
      .prepare(
        "SELECT j.title FROM jobs j JOIN deliveries d ON d.job=j.id WHERE j.id=? AND j.c=1 AND j.stage=3 AND j.score>=95",
      )
      .get(Number(id));
    if (!job) throw Error("Teslim için yerel denetim eksik");
    const stat = await lstat(resolve(zip));
    if (!stat.isFile() || stat.size > 2 * 1024 ** 3)
      throw Error("Dosya uygun değil");
    const file = join(cwd, "customer.zip");
    await copyFile(resolve(zip), file);
    const { sha, summary } = await inspect(file);
    if (db.prepare("SELECT 1 FROM deliveries WHERE sha=?").get(sha))
      throw Error("Özel teslim arşivi yüklenemez");
    const key = createHash("sha256")
      .update(JSON.stringify([id, sha, target, version]))
      .digest("hex");
    const confirmation = "--send=" + key;
    if (!approval)
      return {
        product: job.title,
        sha,
        target,
        version,
        summary,
        confirmation,
        warning:
          "Önizleme. Dosyaları, hakları ve hedefi incele. Aynı komuta confirmation değerini eklemek gerçek yüklemedir. Canlı kanalı değiştirebilir.",
      };
    if (approval !== confirmation)
      throw Error("Hedef, sürüm veya dosya eşleşmedi");
    const bin = tool("butler");
    if (!bin) throw Error("Butler bulunamadı");
    execFileSync(bin, ["push", file, target, "--userversion", version], {
      cwd,
      stdio: "inherit",
      env: {
        PATH: process.env.PATH,
        HOME: process.env.HOME,
        BUTLER_API_KEY: process.env.BUTLER_API_KEY,
      },
    });
    return {
      target,
      sha,
      version,
      status: "Butler tamamlandı. Yayın görünürlüğünü panelden doğrula.",
    };
  } finally {
    db.close();
    await rm(cwd, { recursive: true, force: true });
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log(await release(process.argv.slice(2)));

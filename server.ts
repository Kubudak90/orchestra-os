import { intake, type Picker } from "./intake.ts";
import Fastify from "fastify";
import ws from "@fastify/websocket";
import files from "@fastify/static";
import { DatabaseSync } from "node:sqlite";
import { homedir } from "node:os";
import { mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";
import { icon, stages, shapes, type Job } from "./core.ts";
function check(x: unknown, msg: string): asserts x {
  if (!x) throw Object.assign(Error(msg), { statusCode: 400 });
}
function str(x: unknown, length = 120) {
  check(
    typeof x === "string" && x.trim() && x.length <= length,
    "Metin eksik veya uzun",
  );
  return x.trim();
}
export async function createApp(path = ":memory:", pick?: Picker) {
  const app = Fastify({ bodyLimit: 16384 });
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode=WAL;
 CREATE TABLE IF NOT EXISTS companies(id INTEGER PRIMARY KEY,name TEXT UNIQUE);
 CREATE TABLE IF NOT EXISTS jobs(id INTEGER PRIMARY KEY,c INTEGER REFERENCES companies(id),title TEXT,brief TEXT,stage INTEGER DEFAULT 0,rev INTEGER DEFAULT 0,owner INTEGER,kind TEXT,color TEXT,svg TEXT DEFAULT '',score INTEGER,note TEXT DEFAULT '');
 CREATE TABLE IF NOT EXISTS events(id INTEGER PRIMARY KEY,c INTEGER REFERENCES companies(id),at TEXT DEFAULT CURRENT_TIMESTAMP,body TEXT);
 INSERT OR IGNORE INTO companies VALUES(1,'Autonomous Asset Studio');`);
  function log(c: number, body: string) {
    db.prepare("INSERT INTO events(c,body) VALUES(?,?)").run(c, body);
  }
  if (!db.prepare("SELECT id FROM events LIMIT 1").get()) {
    for (const [title, brief, owner] of [
      [
        "Quiet Pop",
        "Unity için altı varyantın temiz proje testi ve oynatım kanıtı.",
        1,
      ],
      [
        "Yelkovan · Peron 03",
        "Statik 3D paket için modül, doku ve dağıtım kapsamını incele.",
        1,
      ],
      ["K-27", "Ses paketi için lisans ve son dinleme kontrolünü planla.", 3],
    ] as const)
      db.prepare(
        "INSERT INTO jobs(c,title,brief,owner,kind,color) VALUES(1,?,?,?,'Manuel','#4b6ef5')",
      ).run(title, brief, owner);
    log(1, "Stüdyo açıldı · 3 başlangıç görevi eklendi");
  }
  app.addHook("onClose", async () => db.close());
  app.addHook("onRequest", async (req) => {
    check(/^127\.0\.0\.1(:\d+)?$/.test(req.host), "Yalnız yerel erişim");
    if (req.headers.origin)
      check(req.headers.origin === "http://" + req.host, "Kaynak reddedildi");
    if (req.method === "POST")
      check(req.headers["x-orchestra"] === "local", "İstek reddedildi");
  });
  await app.register(ws);
  intake(app, db, log, pick);
  app.get("/live", { websocket: true }, (socket) => {
    socket.on("error", () => socket.terminate());
  });
  app.get<{ Params: { id: string } }>("/api/:id", async (req) => {
    const c = Number(req.params.id);
    return {
      companies: db.prepare("SELECT * FROM companies").all(),
      jobs: db.prepare("SELECT * FROM jobs WHERE c=? ORDER BY id DESC").all(c),
      events: db
        .prepare("SELECT * FROM events WHERE c=? ORDER BY id DESC LIMIT 100")
        .all(c),
    };
  });
  app.post<{ Body: Record<string, unknown> }>("/action", async (req) => {
    const b = req.body;
    check(b && typeof b === "object", "İstek eksik");
    let c = Number(b.c);
    db.exec("BEGIN IMMEDIATE");
    try {
      if (b.action === "company") {
        const name = str(b.name, 60);
        check(
          !db.prepare("SELECT id FROM companies WHERE name=?").get(name),
          "Şirket zaten var",
        );
        c = Number(
          db.prepare("INSERT INTO companies(name) VALUES(?)").run(name)
            .lastInsertRowid,
        );
        log(c, "Şirket oluşturuldu");
      } else {
        check(
          db.prepare("SELECT id FROM companies WHERE id=?").get(c),
          "Şirket bulunamadı",
        );
        if (b.action === "add") {
          const title = str(b.title),
            brief = str(b.brief, 1500),
            kind = str(b.kind),
            owner = Number(b.owner);
          check(
            Number.isInteger(owner) && owner >= 0 && owner <= 4 && owner !== 2,
            "Geçersiz sorumlu",
          );
          check(
            kind === "Manuel" || shapes.includes(kind),
            "Üretim türü hatalı",
          );
          const color = str(b.color);
          check(/^#[a-f0-9]{6}$/i.test(color), "Renk geçersiz");
          db.prepare(
            "INSERT INTO jobs(c,title,brief,owner,kind,color) VALUES(?,?,?,?,?,?)",
          ).run(c, title, brief, kind === "Manuel" ? owner : 1, kind, color);
          log(c, title + " · Sıraya alındı");
        } else {
          const j = db
            .prepare("SELECT * FROM jobs WHERE c=? AND id=?")
            .get(c, Number(b.id)) as Job | undefined;
          check(
            j && j.stage === b.stage && j.rev === b.rev,
            "Görev değişmiş, yenileyin",
          );
          let { stage, rev, svg, note, score, color } = j;
          if (b.action === "start" && stage === 0) {
            check(
              !db.prepare("SELECT id FROM jobs WHERE c=? AND stage=1").get(c),
              "Önce açık üretimi tamamlayın",
            );
            stage = 1;
          } else if (b.action === "submit" && stage === 1) {
            if (j.kind === "Manuel") note = str(b.note, 1000);
            else {
              color = str(b.color);
              check(/^#[a-f0-9]{6}$/i.test(color), "Renk geçersiz");
              svg = icon(j.kind, color);
              note = "Yerel SVG üretimi";
            }
            stage = 2;
            score = null;
          } else if (b.action === "review" && stage === 2) {
            check(
              typeof b.score === "number" &&
                Number.isInteger(b.score) &&
                b.score >= 0 &&
                b.score <= 100,
              "Puan hatalı",
            );
            score = b.score;
            note = str(b.note, 1000);
            if (score >= 95 && b.clear === true) stage = 3;
            else if (rev < 3) {
              rev++;
              stage = 0;
            } else stage = 4;
          } else
            throw Object.assign(Error("Geçersiz geçiş"), { statusCode: 400 });
          db.prepare(
            "UPDATE jobs SET stage=?,rev=?,svg=?,note=?,score=?,color=? WHERE id=?",
          ).run(stage, rev, svg, note, score, color, j.id);
          log(
            c,
            j.title +
              " · " +
              stages[stage] +
              (score === null ? "" : " · " + score + "/100") +
              (note ? " · " + note : ""),
          );
        }
      }
      db.exec("COMMIT");
    } catch (e) {
      db.exec("ROLLBACK");
      throw e;
    }
    for (const s of app.websocketServer.clients)
      if (s.readyState === 1) s.send(String(c));
    return { c };
  });
  const root = join(import.meta.dirname, "dist");
  if (existsSync(root)) await app.register(files, { root });
  return app;
}
export async function start(port = 4843, pick?: Picker) {
  const dir = process.env.ORCHESTRA_HOME || join(homedir(), ".orchestra-os");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  const api = await createApp(join(dir, "studio.sqlite"), pick);
  const url = await api.listen({ port, host: "127.0.0.1" });
  return { url, api };
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  console.log((await start()).url);

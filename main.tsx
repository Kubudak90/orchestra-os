import { Inbox } from "./Inbox.tsx";
import { Inbox as Tray, Store } from "lucide-react";
import React, { useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  AudioLines,
  LayoutDashboard,
  Users,
  Layers,
  ShieldCheck,
  History,
  Plus,
  ChevronRight,
  Box,
  Download,
  Building2,
} from "lucide-react";
import { team, stages, shapes, type State, type Job } from "./core.ts";
import { Office, palette } from "./Office.tsx";
import "./style.css";
const pages = [
  "Canlı ofis",
  "Ekip",
  "Üretim",
  "Denetim",
  "Varlıklar",
  "Günlük",
  "Mac Depom",
  "Mağazalar",
];
const icons = [
  LayoutDashboard,
  Users,
  Layers,
  ShieldCheck,
  Box,
  History,
  Tray,
  Store,
];
function App() {
  const [c, company] = useState(1),
    [data, set] = useState<State>({ companies: [], jobs: [], events: [] }),
    [page, go] = useState(0),
    [modal, open] = useState(""),
    [id, pick] = useState(0),
    [err, error] = useState(""),
    [online, connect] = useState(false),
    [busy, wait] = useState(false);
  useEffect(() => {
    let alive = true,
      seq = 0;
    const read = async () => {
      const n = ++seq;
      try {
        const res = await fetch("/api/" + c);
        if (!res.ok) throw Error();
        const v = await res.json();
        if (alive && n === seq) set(v);
      } catch {
        if (alive) error("Yerel sunucuya ulaşılamadı");
      }
    };
    let socket: WebSocket, t: number;
    function start() {
      socket = new WebSocket("ws://" + location.host + "/live");
      socket.onopen = () => {
        connect(true);
        read();
      };
      socket.onmessage = () => read();
      socket.onclose = () => {
        if (alive) {
          connect(false);
          t = window.setTimeout(start, 1800);
        }
      };
    }
    start();
    read();
    return () => {
      alive = false;
      clearTimeout(t);
      socket.close();
    };
  }, [c]);
  const { companies, jobs, events } = data;
  const job = jobs.find((x) => x.id === id);
  function switchTo(n: number) {
    set({ companies, jobs: [], events: [] });
    company(n);
    go(0);
    open("");
  }
  async function send(action: string, args: object) {
    wait(true);
    error("");
    try {
      const r = await fetch("/action", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Orchestra": "local" },
        body: JSON.stringify({ action, c, ...args }),
      });
      const v = await r.json();
      if (!r.ok) throw Error(v.message);
      if (v.c !== c) switchTo(v.c);
      else set(await (await fetch("/api/" + c)).json());
      open("");
    } catch (e) {
      error(String(e));
    } finally {
      wait(false);
    }
  }
  function show(type: string, n = 0) {
    pick(n);
    error("");
    open(type);
  }
  const list = (items: Job[]) => (
    <>
      {items.map((j) => (
        <button key={j.id} className="row" onClick={() => show("job", j.id)}>
          <i
            style={{
              background: palette[j.owner] + "20",
              color: palette[j.owner],
            }}
          >
            <Box size={19} />
          </i>
          <span>
            <b>{j.title}</b>
            <small>
              {team[j.owner][0]} · {j.kind === "Manuel" ? "Manuel" : "SVG"} · R
              {j.rev}
            </small>
          </span>
          <em className={"s" + j.stage}>{stages[j.stage]}</em>
          <ChevronRight size={16} />
        </button>
      ))}
      {!items.length && <p>Bu bölümde henüz kayıt yok.</p>}
    </>
  );
  const feed = (n: number) => (
    <>
      {events.slice(0, n).map((e) => (
        <div className="event" key={e.id}>
          <small>
            {new Date(e.at.replace(" ", "T") + "Z").toLocaleString("tr-TR", {
              day: "numeric",
              month: "short",
              hour: "2-digit",
              minute: "2-digit",
            })}
          </small>
          {e.body}
        </div>
      ))}
    </>
  );
  const preview = (j: Job) => (
    <a
      className="download"
      href={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(j.svg)}
      download={"asset-" + j.id + ".svg"}
    >
      <img
        src={"data:image/svg+xml;charset=utf-8," + encodeURIComponent(j.svg)}
      />
      {j.title}
      <Download size={17} />
    </a>
  );
  return (
    <>
      <aside>
        <h2>
          <AudioLines size={30} /> Orchestra <u>OS</u>
        </h2>
        <label>ŞİRKET</label>
        <select
          aria-label="Şirket"
          value={c}
          onChange={(e) => switchTo(+e.target.value)}
        >
          {companies.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
        <button onClick={() => show("company")}>
          <Building2 size={17} />
          Şirket ekle
        </button>
        <label>ÇALIŞMA ALANI</label>
        <nav>
          {pages.map((p, i) => {
            const I = icons[i];
            if (i > 5 && c !== 1) return null;
            return (
              <button
                key={i}
                className={page === i ? "active" : ""}
                onClick={() => go(i)}
              >
                <I size={18} />
                {p}
              </button>
            );
          })}
        </nav>
        <footer>
          <i>OS</i>Stüdyo yöneticisi
        </footer>
      </aside>
      <main>
        <header>
          <div>
            <small>{companies.find((x) => x.id === c)?.name}</small>
            <h1>{pages[page]}</h1>
          </div>
          <button className="primary" onClick={() => show("add")}>
            <Plus size={18} />
            Yeni görev
          </button>
        </header>
        {err && !modal && <p>{err}</p>}
        {page > 5 && c === 1 ? (
          <Inbox
            key={page}
            jobs={jobs}
            market={page === 7}
            view={(id) => show("job", id)}
          />
        ) : page === 0 ? (
          <div className="grid">
            <div>
              <section className="map">
                <h3>
                  Stüdyo katı{" "}
                  <em className={online ? "s3" : ""}>
                    ● {online ? "Bağlı" : "Bağlanıyor"}
                  </em>
                </h3>
                <Office jobs={jobs} select={(i) => show("seat", i)} />
                <div className="legend">
                  ● Görev bekliyor　 <strong>● Aktif görev</strong>
                </div>
              </section>
              <section>
                <h3>
                  Üretim kuyruğu
                  <button onClick={() => go(2)}>
                    Tümü <ChevronRight size={15} />
                  </button>
                </h3>
                {list(jobs.filter((j) => j.stage < 3).slice(0, 5))}
              </section>
            </div>
            <div>
              <section>
                <h3>İş durumu</h3>
                {stages.map((s, i) => (
                  <button
                    className="stat"
                    key={s}
                    onClick={() => show("stage", i)}
                  >
                    <em className={"s" + i}>{s}</em>
                    <b>{jobs.filter((j) => j.stage === i).length}</b>
                  </button>
                ))}
              </section>
              <section>
                <h3>Son hareketler</h3>
                {feed(5)}
              </section>
              <p>
                Yerel çalışma · v0.2
                <br />
                Ajanlar isteğe bağlı · Otomatik yayın kapalı.
              </p>
            </div>
          </div>
        ) : (
          <section>
            {page === 1 ? (
              team.map(([n, r], i) => (
                <button className="row" key={n} onClick={() => show("seat", i)}>
                  <i style={{ background: palette[i] }}>{n[0]}</i>
                  <span>
                    {n}
                    <small>{r}</small>
                  </span>
                  <ChevronRight />
                </button>
              ))
            ) : page === 2 ? (
              list(jobs)
            ) : page === 3 ? (
              list(jobs.filter((j) => j.stage === 2))
            ) : page === 4 ? (
              <>
                {jobs
                  .filter((j) => j.svg && j.stage === 3)
                  .map((j) => (
                    <div key={j.id}>{preview(j)}</div>
                  ))}
                {!jobs.some((j) => j.svg && j.stage === 3) && (
                  <p>Onaylanan SVG çıktıları burada görünür.</p>
                )}
              </>
            ) : (
              feed(100)
            )}
          </section>
        )}
      </main>
      {modal && (
        <div
          className="shade"
          onMouseDown={(e) => e.target === e.currentTarget && open("")}
        >
          <article role="dialog">
            <button
              className="close"
              aria-label="Kapat"
              onClick={() => open("")}
            >
              ×
            </button>
            {modal === "seat" ? (
              <>
                <h2>
                  {team[id][0]} · {team[id][1]}
                </h2>
                <p>{team[id][2]} · Yerel rol</p>
                {list(
                  jobs.filter((j) =>
                    id === 2 ? j.stage === 2 : j.owner === id,
                  ),
                )}
              </>
            ) : modal === "stage" ? (
              <>
                <h2>{stages[id]}</h2>
                {list(jobs.filter((j) => j.stage === id))}
              </>
            ) : modal === "job" && job ? (
              <>
                <h2>{job.title}</h2>
                <em>
                  {stages[job.stage]} · R{job.rev}
                </em>
                <p>{job.brief}</p>
                {job.note && <p>{job.note}</p>}
                {job.svg && preview(job)}
                {job.stage < 3 && (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      const v = new FormData(e.currentTarget);
                      send(["start", "submit", "review"][job.stage], {
                        id,
                        stage: job.stage,
                        rev: job.rev,
                        note: v.get("note"),
                        score: Number(v.get("score")),
                        clear: v.has("clear"),
                        color: v.get("color"),
                      });
                    }}
                  >
                    {job.stage === 1 &&
                      (job.kind === "Manuel" ? (
                        <textarea
                          name="note"
                          placeholder="Çıktı ve kanıt yolu"
                          required
                        />
                      ) : (
                        <label>
                          İkon rengi
                          <input
                            type="color"
                            name="color"
                            defaultValue={job.color}
                          />
                        </label>
                      ))}
                    {job.stage === 2 && (
                      <>
                        <p>
                          Manuel denetim · 95 puan ve kontrol onayı gerekir.
                        </p>
                        <input
                          type="number"
                          name="score"
                          min="0"
                          max="100"
                          required
                          placeholder="Puan"
                        />
                        <textarea
                          name="note"
                          required
                          placeholder="Denetim sonucu ve gerekçe"
                        />
                        <label>
                          <input type="checkbox" name="clear" /> Kanıtları
                          kontrol ettim, kritik engel yok.
                        </label>
                      </>
                    )}
                    <button disabled={busy} className="primary">
                      {
                        [
                          "Üretime al",
                          job.kind === "Manuel"
                            ? "Denetime ilet"
                            : "SVG üret ve denetime ilet",
                          "Kararı kaydet",
                        ][job.stage]
                      }
                    </button>
                  </form>
                )}
              </>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(
                    modal,
                    Object.fromEntries(new FormData(e.currentTarget)),
                  );
                }}
              >
                <h2>{modal === "add" ? "Yeni görev" : "Şirket ekle"}</h2>
                {modal === "add" ? (
                  <>
                    <input
                      name="title"
                      maxLength={120}
                      required
                      placeholder="Görev adı"
                    />
                    <textarea
                      name="brief"
                      maxLength={1500}
                      required
                      placeholder="Hedef ve kabul ölçütleri"
                    />
                    <label>
                      Üretim yöntemi
                      <select name="kind">
                        {["Manuel", ...shapes].map((s) => (
                          <option value={s} key={s}>
                            {s === "Manuel" ? s : "SVG · " + s}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Manuel görev sorumlusu
                      <select name="owner" defaultValue="1">
                        {team.map(
                          ([n], i) =>
                            i !== 2 && (
                              <option key={i} value={i}>
                                {n}
                              </option>
                            ),
                        )}
                      </select>
                    </label>
                    <input type="hidden" name="color" value="#665ae9" />
                  </>
                ) : (
                  <input
                    name="name"
                    required
                    maxLength={60}
                    placeholder="Şirket adı"
                  />
                )}
                <button disabled={busy} className="primary">
                  Oluştur
                </button>
              </form>
            )}
            {err && <p role="alert">{err}</p>}
          </article>
        </div>
      )}
    </>
  );
}
createRoot(document.getElementById("root")!).render(<App />);

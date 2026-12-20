import React, { useState, useEffect } from "react";
import { markets, type Feed } from "./channels.ts";
import type { Job } from "./core.ts";
export function Inbox({
  jobs,
  view,
  market,
}: {
  jobs: Job[];
  view: (id: number) => void;
  market: boolean;
}) {
  const [feed, set] = useState<Feed>(),
    [msg, display] = useState(""),
    [waiting, wait] = useState(false),
    [target, update] = useState("");
  async function refresh() {
    try {
      const r = await fetch("/inbox");
      if (r.ok) set(await r.json());
    } catch {
      display("Sunucuya ulaşılamadı");
    }
  }
  useEffect(() => {
    void refresh();
    const timer = setInterval(refresh, 8000);
    return () => clearInterval(timer);
  }, []);
  async function act(action: string, sha = "") {
    display("");
    wait(true);
    try {
      const r = await fetch("/inbox", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Orchestra": "local" },
        body: JSON.stringify({ action, sha, target }),
      });
      const v = await r.json();
      display(v.out || v.message || "İşlem tamamlandı");
      await refresh();
    } catch {
      display("Sunucuya ulaşılamadı");
    } finally {
      wait(false);
    }
  }
  if (!feed) return <p>{msg || "Bağlantılar kontrol ediliyor…"}</p>;
  const status = (
    <div className="links">
      {["gemini", "kimi", "butler"].map((k, i) => (
        <em key={k} className={feed.tools[k] ? "s3" : ""}>
          {["Gemini", "Kimi K3.1 Pro", "Butler"][i]} ·{" "}
          {feed.tools[k] ? "CLI bulundu" : "CLI yok"}
        </em>
      ))}
    </div>
  );
  return (
    <div className="delivery">
      {market ? (
        <>
          <section>
            <h3>Mağaza bağlantıları</h3>
            {status}
            <p>
              itch.io · Mevcut proje kanallarını sorgular. Satışa dosya
              göndermez.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                act("butler");
              }}
            >
              <input
                placeholder="kullanıcı/proje"
                value={target}
                onChange={(e) => update(e.target.value)}
                required
              />
              <button
                className="primary"
                disabled={waiting || !feed.tools.butler}
              >
                Kanal durumunu getir
              </button>
            </form>
            <p>
              Gumroad ·{" "}
              {feed.tools.gumroad
                ? "Erişim anahtarı tanımlı"
                : "GUMROAD_ACCESS_TOKEN ayarlanmamış"}
            </p>
            <button
              disabled={waiting || !feed.tools.gumroad}
              onClick={() => act("gumroad")}
            >
              Ürün listesini getir
            </button>
            <pre>{waiting ? "Sorgulanıyor…" : msg}</pre>
          </section>
          <section>
            <h3>Yayıncı panelleri</h3>
            <p>
              Bağlantılar tarayıcıda açılır. Oturum ve yükleme panelden
              yönetilir.
            </p>
            {Object.values(markets).map(([name, url, desc]) => (
              <a
                className="row"
                key={name}
                href={url}
                target="_blank"
                rel="noreferrer"
              >
                <span>
                  <b>{name} ↗</b>
                  <small>{desc}</small>
                </span>
              </a>
            ))}
          </section>
        </>
      ) : (
        <>
          <section>
            <h3>
              Babuş → Mac Depom → Orchestra OS
              <em className={feed.folder ? "s3" : ""}>
                {feed.busy
                  ? "Taranıyor"
                  : feed.folder
                    ? "İzleniyor"
                    : "Beklemede"}
              </em>
            </h3>
            <p>
              {feed.folder ||
                "Sadece gelen ürünlere ayrılmış klasörü seç. ZIP dosyaları her 30 saniyede kontrol edilir."}
            </p>
            <div className="links">
              {feed.native ? (
                <>
                  <button
                    disabled={waiting || feed.busy}
                    className="primary"
                    onClick={() => act("folder")}
                  >
                    Klasör seç
                  </button>
                  <button
                    disabled={waiting || feed.busy}
                    onClick={() => act("file")}
                  >
                    Tek ZIP al
                  </button>
                </>
              ) : (
                <p>
                  Tarayıcıda ORCHESTRA_INBOX ayarını kullan. Klasör seçimi
                  masaüstü uygulamasındadır.
                </p>
              )}
              {feed.folder && (
                <>
                  <button
                    disabled={waiting || feed.busy}
                    onClick={() => act("scan")}
                  >
                    Tekrar tara
                  </button>
                  <button
                    disabled={waiting || feed.busy}
                    onClick={() => act("stop")}
                  >
                    İzlemeyi durdur
                  </button>
                </>
              )}
            </div>
            {feed.issues.map((s, i) => (
              <p key={i}>{s}</p>
            ))}
          </section>
          <section>
            <h3>Yerel CLI bağlantıları</h3>
            {status}
            <p>
              Ajan düğmeleri, sayı, bayt ve format özetini sağlayıcıya iletir ve
              kotanı kullanabilir. Dosyalar ve adları isteme eklenmez. Taslaklar
              insan incelemesi gerektirir.
            </p>
            <pre role="status">{waiting ? "İşleniyor…" : msg}</pre>
          </section>
          {!feed.items.length && <section>Henüz teslim alınmadı.</section>}
          {feed.items.map((d) => {
            const j = jobs.find((x) => x.id === d.job);
            const packet = [
              "# " + d.name,
              "SHA-256 " + d.sha,
              d.summary,
              "## Kontrol listesi",
              d.gemini || "Bekliyor",
              "## İlan taslağı",
              d.kimi || "Bekliyor",
              "## Görev notu",
              j?.note || "Bekliyor",
              "Dahili inceleme belgesi. Müşteri paketi değildir.",
            ].join("\n\n");
            return (
              <section key={d.sha}>
                <h3>
                  {d.name}
                  <button onClick={() => view(d.job)}>Görev #{d.job} →</button>
                </h3>
                <p>{d.summary}</p>
                <small>SHA-256 · {d.sha}</small>
                <div className="links">
                  <button
                    disabled={!feed.tools.gemini || waiting}
                    onClick={() => act("gemini", d.sha)}
                  >
                    Gemini · Test listesi
                  </button>
                  <button
                    disabled={!feed.tools.kimi || waiting}
                    onClick={() => act("kimi", d.sha)}
                  >
                    Kimi · İlan taslağı
                  </button>
                  <a
                    href={
                      "data:text/plain;charset=utf-8," +
                      encodeURIComponent(packet)
                    }
                    download={"inceleme-" + d.job + ".md"}
                  >
                    Devir notunu indir
                  </a>
                </div>
                {d.gemini && <pre>{d.gemini}</pre>}
                {d.kimi && <pre>{d.kimi}</pre>}
              </section>
            );
          })}
        </>
      )}
    </div>
  );
}

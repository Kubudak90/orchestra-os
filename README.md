# Orchestra OS

Yerel çok şirketli çalışma alanı • v0.1

İlk şirket **Autonomous Asset Studio**. Var olan Orkestra IDE veya Remote kurulumu gerekmez. Uygulama bu projelerin dosyalarına ve hesaplarına erişmez.

## Mac üzerinde çalıştırma

Node.js 24.14+ ve npm kurulu bir terminalde proje klasöründe çalıştırın.

```sh
npm ci
npm test
npm run build
npm start
```

Tarayıcıdan http://127.0.0.1:4843 adresini açın. Durdurmak için Ctrl+C kullanın. Masaüstü geliştirme sürümünü denemek için sunucuyu kapatıp aynı klasörde `npm run desktop` çalıştırın. Electron ilk açılışta platform ikilisini indirebilir. Bu sürüm imzalı bir macOS dağıtımı içermez.

## İlk beş dakika

1. Ada, Atlas, Vera, Mira veya Aras masasına tıklayın. Adlar görev rolleridir. Kurulu model veya aktif yapay zekâ oturumu anlamına gelmez.
2. Yeni görevde bir ad ve kabul ölçütü yazın. Üretim yöntemini SVG · Elmas olarak seçin. Oluşturduktan sonra görev satırını açıp üretime alın.
3. Aktif görevi tekrar açın. Renk seçip SVG üretin. Yerel çizici üç sabit geometriden seçileni kullanır. Serbest metin talimatlarını yorumlamaz.
4. Denetimde SVG dosyasını inceleyin. Puan, gerekçe ve kontrol kararı verin. 95 altı veya eksik onay revizyona döner. İlk teslimi takip eden üç düzeltme de başarısızsa kayıt beklemeye alınır.
5. Kabul edilen SVG dosyasını Varlıklar bölümünden indirin. Manuel görevlerde çıktı yolu veya kanıt metni kaydedilir. Dosya kendiliğinden okunmaz.
6. İkinci tarayıcı sekmesinde aynı adresi açarak değişikliklerin canlı yansımasını izleyin. Yeni şirket eklediğinizde ayrı bir kuyruk ve olay geçmişi açılır.

## Veri ve sınırlar

- Node.js, Fastify, WebSocket, SQLite, React, TypeScript ve Electron. İlk açılışta üç manuel planlama kartı eklenir. Gerçek pilot dosyaları pakette bulunmaz.
- Veritabanı varsayılan olarak kullanıcının ev dizinindeki .orchestra-os/studio.sqlite dosyasındadır. ORCHESTRA_HOME ayarıyla başka klasör seçilebilir. Yedeklemek için tüm uygulama süreçlerini kapatıp veri klasörünü kopyalayın.
- Tek kullanıcı ve tek yerel sunucu için geliştirilmiştir. Şirket ayrımı mantıksaldır. Ayrı kullanıcı doğrulaması yoktur. Denetim kararı manuel beyana dayanır. Yerel hazır durumu satışa veya yayına izin vermez.
- Başlangıçta şirket başına aynı anda tek üretim işi vardır. Terminal, ücretli model, mağaza, telefon erişimi ve otomatik yayın kapalıdır. Sunucuyu internete açmayın.
- Devam planı, ayrı izinlerle çalışan CLI işçileri, dosya bazlı kanıtlar, bağımsız inceleyici doğrulaması ve mobil köprüdür.

## Doğrulama

`npm test` geçici veritabanında şirket sınırlarını, durum geçişlerini, revizyonu, SVG üretimini ve yeniden açmayı kontrol eder. `npm run build` tür kontrolünü ve istemci derlemesini yapar.

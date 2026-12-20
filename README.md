# Orchestra OS

Yerel çok şirketli çalışma alanı • v0.2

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
- Başlangıçta şirket başına aynı anda tek üretim işi vardır. Telefon erişimi ve otomatik yayın kapalıdır. Ajan ve mağaza işlemleri aşağıdaki bağlantılarla sınırlıdır. Sunucuyu internete açmayın.
- Testler için sistemde zip komutu bulunmalıdır. Gerçek CLI ve mağaza anahtarları testler için gerekli değildir.

## Doğrulama

`npm test` geçici veritabanında şirket sınırlarını, durum geçişlerini, revizyonu, SVG üretimini ve yeniden açmayı kontrol eder. `npm run build` tür kontrolünü ve istemci derlemesini yapar.

## Babuş teslimi ve Mac Depom

Babuş pazar araştırması ile kaynak üretimini tamamlar. Her teslimi ayrı, sürümlü ZIP olarak, mümkünse bitene kadar .part uzantısıyla yalnız bu işe ayrılmış bir klasöre yazar. Araştırma özeti, kullanım hakları, test raporu ve müşteri dosyaları için kapsam listesi devirde saklanmalıdır. Orchestra OS iç notları yorumlamaz ve bunları otomatik olarak satış kanallarına taşımaz.

- Git ile kurulmuş masaüstü kopyasında yerel değişiklikleri koruyarak güncelleyin. Uygulamayı kapatın. Proje dizininde git pull --ff-only, npm ci, npm run build ve npm run desktop çalıştırın. ZIP kopyasında temiz kaynak klasörü kullanın. Yerel veritabanı korunur.
- Autonomous Asset Studio → Mac Depom → Klasör seç. Bu klasörün Mac üzerinde erişilebilen gerçek bir dizin olması gerekir. Web adresi veya parola girmeyin. Yalnız web erişimi varsa dosyayı indirip Tek ZIP al seçeneğini kullanın. Uzak sunucuyla eşitleme bu sürümün dışında.
- Tarayıcı sürümünde ORCHESTRA_INBOX başlangıç ayarıyla bir tam klasör yolu verilebilir. Bu ayar sonraki açılışta kayıtlı masaüstü tercihini geçersiz kılar. Kalıcı durdurma için ortam değişkenini kaldırın.
- Uygulama açıkken ilk seviyedeki ZIP’ler 30 saniyede bir kontrol edilir. Son 10 saniyede değişmiş otomatik girdiler bekler. Tek dosya seçiminde bekleme yoktur. Üst sınırlar 2 GiB ZIP, 4 GiB toplam açılmış içerik ve 10.000 giriş. SHA-256 aynıysa tekrar görev oluşmaz. Çok parçalı ürünlerin ayrı ZIP’leri ayrı kayıttır.
- Bütünlük kontrolü bir güvenlik veya hak onayı değildir. Dosyalar çıkarılmaz, çalıştırılmaz ve taşınmaz. İncelemeyi ve temiz müşteri paketi oluşturmayı görev kartında takip edin. Kaynak değişirse yeni teslim alın.

## Bağlantılar ve yetkiler

Mac üzerinde çalışan CLI, modeli sağlayıcıda çalıştırabilir. Ajan kullanımı hesap kotası veya maliyet doğurabilir. PATH, Homebrew ve ~/.local/bin içindeki yürütülebilirler aranır. Bulunması oturum veya abonelik doğrulaması değildir. Araçlar güvenilir bir kurulum ve geçerli oturum gerektirir. İnceleme isteği yalnız dosya sayısı, toplam boyut ve tanınan uzantıları kullanır. Araçların kendi hesap ve izin ayarları geçerlidir. Boş geçici dizin işletim sistemi korumalı alanı sağlamaz.

| Araç | İşlem |
| --- | --- |
| [Gemini CLI](https://geminicli.com/docs/cli/tutorials/automation/) | gemini --approval-mode plan -p ile Türkçe test planı. Bir motor testi gerçekleştirmez. |
| [Kimi Code CLI](https://www.kimi.com/code/docs/en/kimi-code-cli/reference/kimi-command) | kimi --model k3.1-pro -p ile İngilizce ilan iskeleti. Model adı yerel yapılandırmada bulunmalı. |
| [itch.io](https://itch.io/docs/butler/pushing.html) | Mağazalar sekmesinden butler status. Gerçek yükleme yalnız aşağıdaki komutla. |
| [Gumroad](https://gumroad.com/api) | GUMROAD_ACCESS_TOKEN süreç ortamında verilirse ürünlerin ad ve yayın durumunu istek üzerine gösterir. Token’ı kaynak koda yazmayın. |
| [Unity](https://publisher.unity.com/) ve [Fab](https://www.fab.com/portal) | Yayıncı paneli bağlantıları. Unity için Publishing Tools ve gerçek proje testi, Fab için manuel aktivasyon önerilir. |
| Superhive ve CGTrader | Panel bağlantısı. Hesap veya API entegrasyonu yok. |

### İsteğe bağlı gerçek itch.io yüklemesi

Mevcut proje ve yetkilendirilmiş Butler gerektirir. Önce müşteri için ayrı bir ZIP hazırlayın. Kaynak ZIP'in kopyası reddedilir. İçerik benzerliğini, özel notların çıkarıldığını ve yükleme haklarını kendiniz doğrulayın. Görev numarası Mac Depom ekranında görünür. Önizleme komutu örneği aşağıdadır.

```sh
npm run itch -- 4 ./customer.zip studio/project:assets 1.0.0
```

İlk çağrı yüklemez. Onaylı görev, dosya özeti, kanal ve sürüm doğruysa yalnız açık yayın yetkisiyle aynı komutun sonuna çıktıda yazan --send=… değerini eklemek gerçek Butler yüklemesini başlatır. Bu değer işlem eşleştirmesi sağlar, kimlik doğrulaması değildir. Kanal canlı olabilir. Yanıt belirsizse durumu kontrol etmeden komutu yinelemeyin.

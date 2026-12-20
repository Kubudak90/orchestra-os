export const markets = {
  itch: [
    "itch.io",
    "https://itch.io/dashboard",
    "Butler ile kanal durumunu sorgula. Yükleme ayrı onaylı terminal komutudur.",
  ],
  fab: [
    "Fab",
    "https://www.fab.com/portal",
    "3D paket, görseller ve format bilgisi. İncelemede manuel etkinleştirme seç.",
  ],
  unity: [
    "Unity Asset Store",
    "https://publisher.unity.com/",
    "Temiz Unity projesinde doğrula ve Asset Store Publishing Tools ile yükle.",
  ],
  gumroad: [
    "Gumroad",
    "https://app.gumroad.com/products",
    "Ürün dosyalarını ve lisans metnini panelde ekle.",
  ],
  blender: [
    "Superhive",
    "https://superhivemarket.com/",
    "Blender sürümü, kaynak ve bağımlılıklar.",
  ],
  cg: [
    "CGTrader",
    "https://www.cgtrader.com/",
    "Model, formatlar, geometri ve doku bilgileri.",
  ],
} as const;
export type Delivery = {
  sha: string;
  name: string;
  job: number;
  summary: string;
  gemini: string;
  kimi: string;
};
export type Feed = {
  folder: string;
  items: Delivery[];
  issues: string[];
  native: boolean;
  tools: Record<string, boolean>;
  busy: boolean;
};

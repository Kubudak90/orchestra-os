export const stages = [
  "Sırada",
  "Üretimde",
  "Denetimde",
  "Yerel hazır",
  "Beklemede",
];
export const team = [
  ["Ada", "Stüdyo yönetimi", "Görev planı ve öncelikler"],
  ["Atlas", "Üretim", "Vektör ikonları ve görsel tasarım"],
  ["Vera", "Kalite", "Bağımsız değerlendirme ve revizyon"],
  ["Mira", "Pazarlama", "Mağaza metinleri ve kampanya hazırlığı"],
  ["Aras", "Finans", "Bütçe ve kaynak takibi"],
];
export type Job = {
  id: number;
  title: string;
  brief: string;
  stage: number;
  rev: number;
  owner: number;
  kind: string;
  color: string;
  svg: string;
  score: number | null;
  note: string;
};
export type State = {
  companies: { id: number; name: string }[];
  jobs: Job[];
  events: { id: number; at: string; body: string }[];
};
export const shapes = ["Elmas", "Yıldız", "Kristal"];
export function icon(kind: string, color: string) {
  const polygons = [
    [
      "6,23 18,10 46,10 58,23 32,56",
      "6,23 58,23 32,56 21,23 32,10 43,23 32,56",
    ],
    [
      "32,5 40,22 59,25 45,39 49,58 32,49 15,58 19,39 5,25 24,22",
      "32,5 32,33 59,25 32,33 15,58 32,33 49,58 32,33 5,25",
    ],
    [
      "32,4 49,18 49,46 32,60 15,46 15,18",
      "32,4 24,22 24,42 32,60 40,42 40,22 32,4 15,18 24,22 40,22 49,18",
    ],
  ][shapes.indexOf(kind)];
  if (!polygons || !/^#[a-f0-9]{6}$/i.test(color)) throw Error("Geçersiz ikon");
  return (
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="256" height="256"><polygon fill="' +
    color +
    '" stroke="#18233c" stroke-width="3" stroke-linejoin="round" points="' +
    polygons[0] +
    '"/><polyline fill="none" stroke="white" opacity=".65" stroke-width="2" points="' +
    polygons[1] +
    '"/></svg>'
  );
}

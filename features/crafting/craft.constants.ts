import type { CraftRecipe } from './craft.types';

export const CRAFT_RECIPES: CraftRecipe[] = [
  {
    id: 'compost_brick',
    emoji: '🟫',
    label: {
      ru: 'Компост-брикет',
      de: 'Kompost-Brikett',
      uk: 'Компост-брикет',
      ar: 'قالب سماد',
      en: 'Compost brick',
    },
    description: {
      ru: 'Удобрение для редких цветов.',
      de: 'Dünger für seltene Blumen.',
      uk: 'Добриво для рідкісних квітів.',
      ar: 'سماد للزهور النادرة.',
      en: 'Fertilizer for rare flowers.',
    },
    cost: [{ type: 'bio', amount: 6 }],
  },
  {
    id: 'eco_seed',
    emoji: '🌰',
    label: {
      ru: 'Эко-семя',
      de: 'Öko-Saatgut',
      uk: 'Еко-насіння',
      ar: 'بذرة بيئية',
      en: 'Eco-seed',
    },
    description: {
      ru: 'Семя для редкого растения.',
      de: 'Samen für eine seltene Pflanze.',
      uk: 'Насіння для рідкісної рослини.',
      ar: 'بذرة لنبتة نادرة.',
      en: 'Seed for a rare plant.',
    },
    cost: [
      { type: 'paper', amount: 3 },
      { type: 'bio', amount: 4 },
    ],
  },
  {
    id: 'flowerpot',
    emoji: '🪴',
    label: {
      ru: 'Горшок',
      de: 'Blumentopf',
      uk: 'Горщик',
      ar: 'إناء زهور',
      en: 'Flowerpot',
    },
    description: {
      ru: 'Из переплавленного пластика.',
      de: 'Aus eingeschmolzenem Plastik.',
      uk: 'З переплавленого пластику.',
      ar: 'من البلاستيك المعاد تدويره.',
      en: 'From melted plastic.',
    },
    cost: [
      { type: 'plastic', amount: 5 },
      { type: 'bio', amount: 2 },
    ],
  },
  {
    id: 'paper_lantern',
    emoji: '🏮',
    label: {
      ru: 'Бумажный фонарик',
      de: 'Papierlaterne',
      uk: 'Паперовий ліхтарик',
      ar: 'فانوس ورقي',
      en: 'Paper lantern',
    },
    description: {
      ru: 'Декор для дома.',
      de: 'Dekoration fürs Zuhause.',
      uk: 'Декор для дому.',
      ar: 'زينة للمنزل.',
      en: 'Home decoration.',
    },
    cost: [
      { type: 'paper', amount: 8 },
      { type: 'glass', amount: 2 },
    ],
  },
  {
    id: 'mosaic_tile',
    emoji: '🔷',
    label: {
      ru: 'Мозаичная плитка',
      de: 'Mosaikfliese',
      uk: 'Мозаїчна плитка',
      ar: 'بلاطة فسيفسائية',
      en: 'Mosaic tile',
    },
    description: {
      ru: 'Задел под кинцуги-крафт.',
      de: 'Vorbereitung für Kintsugi.',
      uk: 'Задаток для кінцуґі.',
      ar: 'تمهيد لحرفة الكينتسوغي.',
      en: 'Foundation for kintsugi craft.',
    },
    cost: [{ type: 'glass', amount: 4 }],
  },
  {
    id: 'galleys_tail',
    emoji: '🌠',
    label: {
      ru: 'Хвост Галлеи',
      de: 'Schweif der Galley',
      uk: 'Хвіст Галлеї',
      ar: 'ذيل المجرة',
      en: "Galley's tail",
    },
    description: {
      ru: '15 мин: сбор ресурсов и корма без дистанции.',
      de: '15 Min: Ressourcen und Futter ohne Distanz.',
      uk: '15 хв: збір ресурсів і корму без дистанції.',
      ar: '15 د: جمع الموارد والعلف بلا مسافة.',
      en: '15 min: collect resources and feed without distance.',
    },
    cost: [
      { type: 'plastic', amount: 3 },
      { type: 'paper', amount: 2 },
      { type: 'glass', amount: 1 },
    ],
  },
  {
    id: 'flora_drone',
    emoji: '🛸',
    label: {
      ru: 'Дрон Флоры',
      de: 'Flora-Drohne',
      uk: 'Дрон Флори',
      ar: 'طائرة فلورا',
      en: 'Flora drone',
    },
    description: {
      ru: '15 мин: уход за существами без дистанции.',
      de: '15 Min: Kreaturenpflege ohne Distanz.',
      uk: '15 хв: догляд за істотами без дистанції.',
      ar: '15 د: رعاية المخلوقات بلا مسافة.',
      en: '15 min: creature care without distance.',
    },
    cost: [
      { type: 'bio', amount: 5 },
      { type: 'paper', amount: 3 },
    ],
  },
];

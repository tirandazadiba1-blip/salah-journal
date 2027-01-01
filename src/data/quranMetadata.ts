// Verified static catalog of all 114 Surahs and 30 Juz (6,236 Ayahs total)
// Source: Quran.com Public API v4 (api.quran.com/api/v4/chapters & /juzs)
// Bundled locally for instant offline navigation without rehosting copyrighted media.

export interface SurahMeta {
  id: number;
  nameArabic: string;
  nameSimple: string;
  nameComplex: string;
  englishName: string;
  revelationPlace: 'makkah' | 'madinah';
  revelationOrder: number;
  bismillahPre: boolean;
  versesCount: number;
  pages: [number, number];
}

export interface JuzMeta {
  juzNumber: number;
  versesCount: number;
  firstVerseId: number;
  lastVerseId: number;
  /** Map of surahNumber (as string) -> ayah range (e.g. '1-7' or '1-141') */
  verseMapping: Record<string, string>;
}

export const TOTAL_QURAN_SURAHS = 114;
export const TOTAL_QURAN_JUZS = 30;
export const TOTAL_QURAN_AYAHS = 6236;

export const SURAH_LIST: SurahMeta[] = [
  {
    "id": 1,
    "nameArabic": "الفاتحة",
    "nameSimple": "Al-Fatihah",
    "nameComplex": "Al-Fātiĥah",
    "englishName": "The Opener",
    "revelationPlace": "makkah",
    "revelationOrder": 5,
    "bismillahPre": false,
    "versesCount": 7,
    "pages": [
      1,
      1
    ]
  },
  {
    "id": 2,
    "nameArabic": "البقرة",
    "nameSimple": "Al-Baqarah",
    "nameComplex": "Al-Baqarah",
    "englishName": "The Cow",
    "revelationPlace": "madinah",
    "revelationOrder": 87,
    "bismillahPre": true,
    "versesCount": 286,
    "pages": [
      2,
      49
    ]
  },
  {
    "id": 3,
    "nameArabic": "آل عمران",
    "nameSimple": "Ali 'Imran",
    "nameComplex": "Āli `Imrān",
    "englishName": "Family of Imran",
    "revelationPlace": "madinah",
    "revelationOrder": 89,
    "bismillahPre": true,
    "versesCount": 200,
    "pages": [
      50,
      76
    ]
  },
  {
    "id": 4,
    "nameArabic": "النساء",
    "nameSimple": "An-Nisa",
    "nameComplex": "An-Nisā",
    "englishName": "The Women",
    "revelationPlace": "madinah",
    "revelationOrder": 92,
    "bismillahPre": true,
    "versesCount": 176,
    "pages": [
      77,
      106
    ]
  },
  {
    "id": 5,
    "nameArabic": "المائدة",
    "nameSimple": "Al-Ma'idah",
    "nameComplex": "Al-Mā'idah",
    "englishName": "The Table Spread",
    "revelationPlace": "madinah",
    "revelationOrder": 112,
    "bismillahPre": true,
    "versesCount": 120,
    "pages": [
      106,
      127
    ]
  },
  {
    "id": 6,
    "nameArabic": "الأنعام",
    "nameSimple": "Al-An'am",
    "nameComplex": "Al-'An`ām",
    "englishName": "The Cattle",
    "revelationPlace": "makkah",
    "revelationOrder": 55,
    "bismillahPre": true,
    "versesCount": 165,
    "pages": [
      128,
      150
    ]
  },
  {
    "id": 7,
    "nameArabic": "الأعراف",
    "nameSimple": "Al-A'raf",
    "nameComplex": "Al-'A`rāf",
    "englishName": "The Heights",
    "revelationPlace": "makkah",
    "revelationOrder": 39,
    "bismillahPre": true,
    "versesCount": 206,
    "pages": [
      151,
      176
    ]
  },
  {
    "id": 8,
    "nameArabic": "الأنفال",
    "nameSimple": "Al-Anfal",
    "nameComplex": "Al-'Anfāl",
    "englishName": "The Spoils of War",
    "revelationPlace": "madinah",
    "revelationOrder": 88,
    "bismillahPre": true,
    "versesCount": 75,
    "pages": [
      177,
      186
    ]
  },
  {
    "id": 9,
    "nameArabic": "التوبة",
    "nameSimple": "At-Tawbah",
    "nameComplex": "At-Tawbah",
    "englishName": "The Repentance",
    "revelationPlace": "madinah",
    "revelationOrder": 113,
    "bismillahPre": false,
    "versesCount": 129,
    "pages": [
      187,
      207
    ]
  },
  {
    "id": 10,
    "nameArabic": "يونس",
    "nameSimple": "Yunus",
    "nameComplex": "Yūnus",
    "englishName": "Jonah",
    "revelationPlace": "makkah",
    "revelationOrder": 51,
    "bismillahPre": true,
    "versesCount": 109,
    "pages": [
      208,
      221
    ]
  },
  {
    "id": 11,
    "nameArabic": "هود",
    "nameSimple": "Hud",
    "nameComplex": "Hūd",
    "englishName": "Hud",
    "revelationPlace": "makkah",
    "revelationOrder": 52,
    "bismillahPre": true,
    "versesCount": 123,
    "pages": [
      221,
      235
    ]
  },
  {
    "id": 12,
    "nameArabic": "يوسف",
    "nameSimple": "Yusuf",
    "nameComplex": "Yūsuf",
    "englishName": "Joseph",
    "revelationPlace": "makkah",
    "revelationOrder": 53,
    "bismillahPre": true,
    "versesCount": 111,
    "pages": [
      235,
      248
    ]
  },
  {
    "id": 13,
    "nameArabic": "الرعد",
    "nameSimple": "Ar-Ra'd",
    "nameComplex": "Ar-Ra`d",
    "englishName": "The Thunder",
    "revelationPlace": "madinah",
    "revelationOrder": 96,
    "bismillahPre": true,
    "versesCount": 43,
    "pages": [
      249,
      255
    ]
  },
  {
    "id": 14,
    "nameArabic": "ابراهيم",
    "nameSimple": "Ibrahim",
    "nameComplex": "Ibrāhīm",
    "englishName": "Abraham",
    "revelationPlace": "makkah",
    "revelationOrder": 72,
    "bismillahPre": true,
    "versesCount": 52,
    "pages": [
      255,
      261
    ]
  },
  {
    "id": 15,
    "nameArabic": "الحجر",
    "nameSimple": "Al-Hijr",
    "nameComplex": "Al-Ĥijr",
    "englishName": "The Rocky Tract",
    "revelationPlace": "makkah",
    "revelationOrder": 54,
    "bismillahPre": true,
    "versesCount": 99,
    "pages": [
      262,
      267
    ]
  },
  {
    "id": 16,
    "nameArabic": "النحل",
    "nameSimple": "An-Nahl",
    "nameComplex": "An-Naĥl",
    "englishName": "The Bee",
    "revelationPlace": "makkah",
    "revelationOrder": 70,
    "bismillahPre": true,
    "versesCount": 128,
    "pages": [
      267,
      281
    ]
  },
  {
    "id": 17,
    "nameArabic": "الإسراء",
    "nameSimple": "Al-Isra",
    "nameComplex": "Al-'Isrā",
    "englishName": "The Night Journey",
    "revelationPlace": "makkah",
    "revelationOrder": 50,
    "bismillahPre": true,
    "versesCount": 111,
    "pages": [
      282,
      293
    ]
  },
  {
    "id": 18,
    "nameArabic": "الكهف",
    "nameSimple": "Al-Kahf",
    "nameComplex": "Al-Kahf",
    "englishName": "The Cave",
    "revelationPlace": "makkah",
    "revelationOrder": 69,
    "bismillahPre": true,
    "versesCount": 110,
    "pages": [
      293,
      304
    ]
  },
  {
    "id": 19,
    "nameArabic": "مريم",
    "nameSimple": "Maryam",
    "nameComplex": "Maryam",
    "englishName": "Mary",
    "revelationPlace": "makkah",
    "revelationOrder": 44,
    "bismillahPre": true,
    "versesCount": 98,
    "pages": [
      305,
      312
    ]
  },
  {
    "id": 20,
    "nameArabic": "طه",
    "nameSimple": "Taha",
    "nameComplex": "Ţāhā",
    "englishName": "Ta-Ha",
    "revelationPlace": "makkah",
    "revelationOrder": 45,
    "bismillahPre": true,
    "versesCount": 135,
    "pages": [
      312,
      321
    ]
  },
  {
    "id": 21,
    "nameArabic": "الأنبياء",
    "nameSimple": "Al-Anbya",
    "nameComplex": "Al-'Anbyā",
    "englishName": "The Prophets",
    "revelationPlace": "makkah",
    "revelationOrder": 73,
    "bismillahPre": true,
    "versesCount": 112,
    "pages": [
      322,
      331
    ]
  },
  {
    "id": 22,
    "nameArabic": "الحج",
    "nameSimple": "Al-Hajj",
    "nameComplex": "Al-Ĥajj",
    "englishName": "The Pilgrimage",
    "revelationPlace": "madinah",
    "revelationOrder": 103,
    "bismillahPre": true,
    "versesCount": 78,
    "pages": [
      332,
      341
    ]
  },
  {
    "id": 23,
    "nameArabic": "المؤمنون",
    "nameSimple": "Al-Mu'minun",
    "nameComplex": "Al-Mu'minūn",
    "englishName": "The Believers",
    "revelationPlace": "makkah",
    "revelationOrder": 74,
    "bismillahPre": true,
    "versesCount": 118,
    "pages": [
      342,
      349
    ]
  },
  {
    "id": 24,
    "nameArabic": "النور",
    "nameSimple": "An-Nur",
    "nameComplex": "An-Nūr",
    "englishName": "The Light",
    "revelationPlace": "madinah",
    "revelationOrder": 102,
    "bismillahPre": true,
    "versesCount": 64,
    "pages": [
      350,
      359
    ]
  },
  {
    "id": 25,
    "nameArabic": "الفرقان",
    "nameSimple": "Al-Furqan",
    "nameComplex": "Al-Furqān",
    "englishName": "The Criterion",
    "revelationPlace": "makkah",
    "revelationOrder": 42,
    "bismillahPre": true,
    "versesCount": 77,
    "pages": [
      359,
      366
    ]
  },
  {
    "id": 26,
    "nameArabic": "الشعراء",
    "nameSimple": "Ash-Shu'ara",
    "nameComplex": "Ash-Shu`arā",
    "englishName": "The Poets",
    "revelationPlace": "makkah",
    "revelationOrder": 47,
    "bismillahPre": true,
    "versesCount": 227,
    "pages": [
      367,
      376
    ]
  },
  {
    "id": 27,
    "nameArabic": "النمل",
    "nameSimple": "An-Naml",
    "nameComplex": "An-Naml",
    "englishName": "The Ant",
    "revelationPlace": "makkah",
    "revelationOrder": 48,
    "bismillahPre": true,
    "versesCount": 93,
    "pages": [
      377,
      385
    ]
  },
  {
    "id": 28,
    "nameArabic": "القصص",
    "nameSimple": "Al-Qasas",
    "nameComplex": "Al-Qaşaş",
    "englishName": "The Stories",
    "revelationPlace": "makkah",
    "revelationOrder": 49,
    "bismillahPre": true,
    "versesCount": 88,
    "pages": [
      385,
      396
    ]
  },
  {
    "id": 29,
    "nameArabic": "العنكبوت",
    "nameSimple": "Al-'Ankabut",
    "nameComplex": "Al-`Ankabūt",
    "englishName": "The Spider",
    "revelationPlace": "makkah",
    "revelationOrder": 85,
    "bismillahPre": true,
    "versesCount": 69,
    "pages": [
      396,
      404
    ]
  },
  {
    "id": 30,
    "nameArabic": "الروم",
    "nameSimple": "Ar-Rum",
    "nameComplex": "Ar-Rūm",
    "englishName": "The Romans",
    "revelationPlace": "makkah",
    "revelationOrder": 84,
    "bismillahPre": true,
    "versesCount": 60,
    "pages": [
      404,
      410
    ]
  },
  {
    "id": 31,
    "nameArabic": "لقمان",
    "nameSimple": "Luqman",
    "nameComplex": "Luqmān",
    "englishName": "Luqman",
    "revelationPlace": "makkah",
    "revelationOrder": 57,
    "bismillahPre": true,
    "versesCount": 34,
    "pages": [
      411,
      414
    ]
  },
  {
    "id": 32,
    "nameArabic": "السجدة",
    "nameSimple": "As-Sajdah",
    "nameComplex": "As-Sajdah",
    "englishName": "The Prostration",
    "revelationPlace": "makkah",
    "revelationOrder": 75,
    "bismillahPre": true,
    "versesCount": 30,
    "pages": [
      415,
      417
    ]
  },
  {
    "id": 33,
    "nameArabic": "الأحزاب",
    "nameSimple": "Al-Ahzab",
    "nameComplex": "Al-'Aĥzāb",
    "englishName": "The Combined Forces",
    "revelationPlace": "madinah",
    "revelationOrder": 90,
    "bismillahPre": true,
    "versesCount": 73,
    "pages": [
      418,
      427
    ]
  },
  {
    "id": 34,
    "nameArabic": "سبإ",
    "nameSimple": "Saba",
    "nameComplex": "Saba",
    "englishName": "Sheba",
    "revelationPlace": "makkah",
    "revelationOrder": 58,
    "bismillahPre": true,
    "versesCount": 54,
    "pages": [
      428,
      434
    ]
  },
  {
    "id": 35,
    "nameArabic": "فاطر",
    "nameSimple": "Fatir",
    "nameComplex": "Fāţir",
    "englishName": "Originator",
    "revelationPlace": "makkah",
    "revelationOrder": 43,
    "bismillahPre": true,
    "versesCount": 45,
    "pages": [
      434,
      440
    ]
  },
  {
    "id": 36,
    "nameArabic": "يس",
    "nameSimple": "Ya-Sin",
    "nameComplex": "Yā-Sīn",
    "englishName": "Ya Sin",
    "revelationPlace": "makkah",
    "revelationOrder": 41,
    "bismillahPre": true,
    "versesCount": 83,
    "pages": [
      440,
      445
    ]
  },
  {
    "id": 37,
    "nameArabic": "الصافات",
    "nameSimple": "As-Saffat",
    "nameComplex": "Aş-Şāffāt",
    "englishName": "Those who set the Ranks",
    "revelationPlace": "makkah",
    "revelationOrder": 56,
    "bismillahPre": true,
    "versesCount": 182,
    "pages": [
      446,
      452
    ]
  },
  {
    "id": 38,
    "nameArabic": "ص",
    "nameSimple": "Sad",
    "nameComplex": "Şād",
    "englishName": "The Letter \"Saad\"",
    "revelationPlace": "makkah",
    "revelationOrder": 38,
    "bismillahPre": true,
    "versesCount": 88,
    "pages": [
      453,
      458
    ]
  },
  {
    "id": 39,
    "nameArabic": "الزمر",
    "nameSimple": "Az-Zumar",
    "nameComplex": "Az-Zumar",
    "englishName": "The Troops",
    "revelationPlace": "makkah",
    "revelationOrder": 59,
    "bismillahPre": true,
    "versesCount": 75,
    "pages": [
      458,
      467
    ]
  },
  {
    "id": 40,
    "nameArabic": "غافر",
    "nameSimple": "Ghafir",
    "nameComplex": "Ghāfir",
    "englishName": "The Forgiver",
    "revelationPlace": "makkah",
    "revelationOrder": 60,
    "bismillahPre": true,
    "versesCount": 85,
    "pages": [
      467,
      476
    ]
  },
  {
    "id": 41,
    "nameArabic": "فصلت",
    "nameSimple": "Fussilat",
    "nameComplex": "Fuşşilat",
    "englishName": "Explained in Detail",
    "revelationPlace": "makkah",
    "revelationOrder": 61,
    "bismillahPre": true,
    "versesCount": 54,
    "pages": [
      477,
      482
    ]
  },
  {
    "id": 42,
    "nameArabic": "الشورى",
    "nameSimple": "Ash-Shuraa",
    "nameComplex": "Ash-Shūraá",
    "englishName": "The Consultation",
    "revelationPlace": "makkah",
    "revelationOrder": 62,
    "bismillahPre": true,
    "versesCount": 53,
    "pages": [
      483,
      489
    ]
  },
  {
    "id": 43,
    "nameArabic": "الزخرف",
    "nameSimple": "Az-Zukhruf",
    "nameComplex": "Az-Zukhruf",
    "englishName": "The Ornaments of Gold",
    "revelationPlace": "makkah",
    "revelationOrder": 63,
    "bismillahPre": true,
    "versesCount": 89,
    "pages": [
      489,
      495
    ]
  },
  {
    "id": 44,
    "nameArabic": "الدخان",
    "nameSimple": "Ad-Dukhan",
    "nameComplex": "Ad-Dukhān",
    "englishName": "The Smoke",
    "revelationPlace": "makkah",
    "revelationOrder": 64,
    "bismillahPre": true,
    "versesCount": 59,
    "pages": [
      496,
      498
    ]
  },
  {
    "id": 45,
    "nameArabic": "الجاثية",
    "nameSimple": "Al-Jathiyah",
    "nameComplex": "Al-Jāthiyah",
    "englishName": "The Crouching",
    "revelationPlace": "makkah",
    "revelationOrder": 65,
    "bismillahPre": true,
    "versesCount": 37,
    "pages": [
      499,
      502
    ]
  },
  {
    "id": 46,
    "nameArabic": "الأحقاف",
    "nameSimple": "Al-Ahqaf",
    "nameComplex": "Al-'Aĥqāf",
    "englishName": "The Wind-Curved Sandhills",
    "revelationPlace": "makkah",
    "revelationOrder": 66,
    "bismillahPre": true,
    "versesCount": 35,
    "pages": [
      502,
      506
    ]
  },
  {
    "id": 47,
    "nameArabic": "محمد",
    "nameSimple": "Muhammad",
    "nameComplex": "Muĥammad",
    "englishName": "Muhammad",
    "revelationPlace": "madinah",
    "revelationOrder": 95,
    "bismillahPre": true,
    "versesCount": 38,
    "pages": [
      507,
      510
    ]
  },
  {
    "id": 48,
    "nameArabic": "الفتح",
    "nameSimple": "Al-Fath",
    "nameComplex": "Al-Fatĥ",
    "englishName": "The Victory",
    "revelationPlace": "madinah",
    "revelationOrder": 111,
    "bismillahPre": true,
    "versesCount": 29,
    "pages": [
      511,
      515
    ]
  },
  {
    "id": 49,
    "nameArabic": "الحجرات",
    "nameSimple": "Al-Hujurat",
    "nameComplex": "Al-Ĥujurāt",
    "englishName": "The Rooms",
    "revelationPlace": "madinah",
    "revelationOrder": 106,
    "bismillahPre": true,
    "versesCount": 18,
    "pages": [
      515,
      517
    ]
  },
  {
    "id": 50,
    "nameArabic": "ق",
    "nameSimple": "Qaf",
    "nameComplex": "Qāf",
    "englishName": "The Letter \"Qaf\"",
    "revelationPlace": "makkah",
    "revelationOrder": 34,
    "bismillahPre": true,
    "versesCount": 45,
    "pages": [
      518,
      520
    ]
  },
  {
    "id": 51,
    "nameArabic": "الذاريات",
    "nameSimple": "Adh-Dhariyat",
    "nameComplex": "Adh-Dhāriyāt",
    "englishName": "The Winnowing Winds",
    "revelationPlace": "makkah",
    "revelationOrder": 67,
    "bismillahPre": true,
    "versesCount": 60,
    "pages": [
      520,
      523
    ]
  },
  {
    "id": 52,
    "nameArabic": "الطور",
    "nameSimple": "At-Tur",
    "nameComplex": "Aţ-Ţūr",
    "englishName": "The Mount",
    "revelationPlace": "makkah",
    "revelationOrder": 76,
    "bismillahPre": true,
    "versesCount": 49,
    "pages": [
      523,
      525
    ]
  },
  {
    "id": 53,
    "nameArabic": "النجم",
    "nameSimple": "An-Najm",
    "nameComplex": "An-Najm",
    "englishName": "The Star",
    "revelationPlace": "makkah",
    "revelationOrder": 23,
    "bismillahPre": true,
    "versesCount": 62,
    "pages": [
      526,
      528
    ]
  },
  {
    "id": 54,
    "nameArabic": "القمر",
    "nameSimple": "Al-Qamar",
    "nameComplex": "Al-Qamar",
    "englishName": "The Moon",
    "revelationPlace": "makkah",
    "revelationOrder": 37,
    "bismillahPre": true,
    "versesCount": 55,
    "pages": [
      528,
      531
    ]
  },
  {
    "id": 55,
    "nameArabic": "الرحمن",
    "nameSimple": "Ar-Rahman",
    "nameComplex": "Ar-Raĥmān",
    "englishName": "The Beneficent",
    "revelationPlace": "madinah",
    "revelationOrder": 97,
    "bismillahPre": true,
    "versesCount": 78,
    "pages": [
      531,
      534
    ]
  },
  {
    "id": 56,
    "nameArabic": "الواقعة",
    "nameSimple": "Al-Waqi'ah",
    "nameComplex": "Al-Wāqi`ah",
    "englishName": "The Inevitable",
    "revelationPlace": "makkah",
    "revelationOrder": 46,
    "bismillahPre": true,
    "versesCount": 96,
    "pages": [
      534,
      537
    ]
  },
  {
    "id": 57,
    "nameArabic": "الحديد",
    "nameSimple": "Al-Hadid",
    "nameComplex": "Al-Ĥadīd",
    "englishName": "The Iron",
    "revelationPlace": "madinah",
    "revelationOrder": 94,
    "bismillahPre": true,
    "versesCount": 29,
    "pages": [
      537,
      541
    ]
  },
  {
    "id": 58,
    "nameArabic": "المجادلة",
    "nameSimple": "Al-Mujadila",
    "nameComplex": "Al-Mujādila",
    "englishName": "The Pleading Woman",
    "revelationPlace": "madinah",
    "revelationOrder": 105,
    "bismillahPre": true,
    "versesCount": 22,
    "pages": [
      542,
      545
    ]
  },
  {
    "id": 59,
    "nameArabic": "الحشر",
    "nameSimple": "Al-Hashr",
    "nameComplex": "Al-Ĥashr",
    "englishName": "The Exile",
    "revelationPlace": "madinah",
    "revelationOrder": 101,
    "bismillahPre": true,
    "versesCount": 24,
    "pages": [
      545,
      548
    ]
  },
  {
    "id": 60,
    "nameArabic": "الممتحنة",
    "nameSimple": "Al-Mumtahanah",
    "nameComplex": "Al-Mumtaĥanah",
    "englishName": "She that is to be examined",
    "revelationPlace": "madinah",
    "revelationOrder": 91,
    "bismillahPre": true,
    "versesCount": 13,
    "pages": [
      549,
      551
    ]
  },
  {
    "id": 61,
    "nameArabic": "الصف",
    "nameSimple": "As-Saf",
    "nameComplex": "Aş-Şaf",
    "englishName": "The Ranks",
    "revelationPlace": "madinah",
    "revelationOrder": 109,
    "bismillahPre": true,
    "versesCount": 14,
    "pages": [
      551,
      552
    ]
  },
  {
    "id": 62,
    "nameArabic": "الجمعة",
    "nameSimple": "Al-Jumu'ah",
    "nameComplex": "Al-Jumu`ah",
    "englishName": "The Congregation, Friday",
    "revelationPlace": "madinah",
    "revelationOrder": 110,
    "bismillahPre": true,
    "versesCount": 11,
    "pages": [
      553,
      554
    ]
  },
  {
    "id": 63,
    "nameArabic": "المنافقون",
    "nameSimple": "Al-Munafiqun",
    "nameComplex": "Al-Munāfiqūn",
    "englishName": "The Hypocrites",
    "revelationPlace": "madinah",
    "revelationOrder": 104,
    "bismillahPre": true,
    "versesCount": 11,
    "pages": [
      554,
      555
    ]
  },
  {
    "id": 64,
    "nameArabic": "التغابن",
    "nameSimple": "At-Taghabun",
    "nameComplex": "At-Taghābun",
    "englishName": "The Mutual Disillusion",
    "revelationPlace": "madinah",
    "revelationOrder": 108,
    "bismillahPre": true,
    "versesCount": 18,
    "pages": [
      556,
      557
    ]
  },
  {
    "id": 65,
    "nameArabic": "الطلاق",
    "nameSimple": "At-Talaq",
    "nameComplex": "Aţ-Ţalāq",
    "englishName": "The Divorce",
    "revelationPlace": "madinah",
    "revelationOrder": 99,
    "bismillahPre": true,
    "versesCount": 12,
    "pages": [
      558,
      559
    ]
  },
  {
    "id": 66,
    "nameArabic": "التحريم",
    "nameSimple": "At-Tahrim",
    "nameComplex": "At-Taĥrīm",
    "englishName": "The Prohibition",
    "revelationPlace": "madinah",
    "revelationOrder": 107,
    "bismillahPre": true,
    "versesCount": 12,
    "pages": [
      560,
      561
    ]
  },
  {
    "id": 67,
    "nameArabic": "الملك",
    "nameSimple": "Al-Mulk",
    "nameComplex": "Al-Mulk",
    "englishName": "The Sovereignty",
    "revelationPlace": "makkah",
    "revelationOrder": 77,
    "bismillahPre": true,
    "versesCount": 30,
    "pages": [
      562,
      564
    ]
  },
  {
    "id": 68,
    "nameArabic": "القلم",
    "nameSimple": "Al-Qalam",
    "nameComplex": "Al-Qalam",
    "englishName": "The Pen",
    "revelationPlace": "makkah",
    "revelationOrder": 2,
    "bismillahPre": true,
    "versesCount": 52,
    "pages": [
      564,
      566
    ]
  },
  {
    "id": 69,
    "nameArabic": "الحاقة",
    "nameSimple": "Al-Haqqah",
    "nameComplex": "Al-Ĥāqqah",
    "englishName": "The Reality",
    "revelationPlace": "makkah",
    "revelationOrder": 78,
    "bismillahPre": true,
    "versesCount": 52,
    "pages": [
      566,
      568
    ]
  },
  {
    "id": 70,
    "nameArabic": "المعارج",
    "nameSimple": "Al-Ma'arij",
    "nameComplex": "Al-Ma`ārij",
    "englishName": "The Ascending Stairways",
    "revelationPlace": "makkah",
    "revelationOrder": 79,
    "bismillahPre": true,
    "versesCount": 44,
    "pages": [
      568,
      570
    ]
  },
  {
    "id": 71,
    "nameArabic": "نوح",
    "nameSimple": "Nuh",
    "nameComplex": "Nūĥ",
    "englishName": "Noah",
    "revelationPlace": "makkah",
    "revelationOrder": 71,
    "bismillahPre": true,
    "versesCount": 28,
    "pages": [
      570,
      571
    ]
  },
  {
    "id": 72,
    "nameArabic": "الجن",
    "nameSimple": "Al-Jinn",
    "nameComplex": "Al-Jinn",
    "englishName": "The Jinn",
    "revelationPlace": "makkah",
    "revelationOrder": 40,
    "bismillahPre": true,
    "versesCount": 28,
    "pages": [
      572,
      573
    ]
  },
  {
    "id": 73,
    "nameArabic": "المزمل",
    "nameSimple": "Al-Muzzammil",
    "nameComplex": "Al-Muzzammil",
    "englishName": "The Enshrouded One",
    "revelationPlace": "makkah",
    "revelationOrder": 3,
    "bismillahPre": true,
    "versesCount": 20,
    "pages": [
      574,
      575
    ]
  },
  {
    "id": 74,
    "nameArabic": "المدثر",
    "nameSimple": "Al-Muddaththir",
    "nameComplex": "Al-Muddaththir",
    "englishName": "The Cloaked One",
    "revelationPlace": "makkah",
    "revelationOrder": 4,
    "bismillahPre": true,
    "versesCount": 56,
    "pages": [
      575,
      577
    ]
  },
  {
    "id": 75,
    "nameArabic": "القيامة",
    "nameSimple": "Al-Qiyamah",
    "nameComplex": "Al-Qiyāmah",
    "englishName": "The Resurrection",
    "revelationPlace": "makkah",
    "revelationOrder": 31,
    "bismillahPre": true,
    "versesCount": 40,
    "pages": [
      577,
      578
    ]
  },
  {
    "id": 76,
    "nameArabic": "الانسان",
    "nameSimple": "Al-Insan",
    "nameComplex": "Al-'Insān",
    "englishName": "The Man",
    "revelationPlace": "madinah",
    "revelationOrder": 98,
    "bismillahPre": true,
    "versesCount": 31,
    "pages": [
      578,
      580
    ]
  },
  {
    "id": 77,
    "nameArabic": "المرسلات",
    "nameSimple": "Al-Mursalat",
    "nameComplex": "Al-Mursalāt",
    "englishName": "The Emissaries",
    "revelationPlace": "makkah",
    "revelationOrder": 33,
    "bismillahPre": true,
    "versesCount": 50,
    "pages": [
      580,
      581
    ]
  },
  {
    "id": 78,
    "nameArabic": "النبإ",
    "nameSimple": "An-Naba",
    "nameComplex": "An-Naba",
    "englishName": "The Tidings",
    "revelationPlace": "makkah",
    "revelationOrder": 80,
    "bismillahPre": true,
    "versesCount": 40,
    "pages": [
      582,
      583
    ]
  },
  {
    "id": 79,
    "nameArabic": "النازعات",
    "nameSimple": "An-Nazi'at",
    "nameComplex": "An-Nāzi`āt",
    "englishName": "Those who drag forth",
    "revelationPlace": "makkah",
    "revelationOrder": 81,
    "bismillahPre": true,
    "versesCount": 46,
    "pages": [
      583,
      584
    ]
  },
  {
    "id": 80,
    "nameArabic": "عبس",
    "nameSimple": "'Abasa",
    "nameComplex": "`Abasa",
    "englishName": "He Frowned",
    "revelationPlace": "makkah",
    "revelationOrder": 24,
    "bismillahPre": true,
    "versesCount": 42,
    "pages": [
      585,
      585
    ]
  },
  {
    "id": 81,
    "nameArabic": "التكوير",
    "nameSimple": "At-Takwir",
    "nameComplex": "At-Takwīr",
    "englishName": "The Overthrowing",
    "revelationPlace": "makkah",
    "revelationOrder": 7,
    "bismillahPre": true,
    "versesCount": 29,
    "pages": [
      586,
      586
    ]
  },
  {
    "id": 82,
    "nameArabic": "الإنفطار",
    "nameSimple": "Al-Infitar",
    "nameComplex": "Al-'Infiţār",
    "englishName": "The Cleaving",
    "revelationPlace": "makkah",
    "revelationOrder": 82,
    "bismillahPre": true,
    "versesCount": 19,
    "pages": [
      587,
      587
    ]
  },
  {
    "id": 83,
    "nameArabic": "المطففين",
    "nameSimple": "Al-Mutaffifin",
    "nameComplex": "Al-Muţaffifīn",
    "englishName": "The Defrauding",
    "revelationPlace": "makkah",
    "revelationOrder": 86,
    "bismillahPre": true,
    "versesCount": 36,
    "pages": [
      587,
      589
    ]
  },
  {
    "id": 84,
    "nameArabic": "الإنشقاق",
    "nameSimple": "Al-Inshiqaq",
    "nameComplex": "Al-'Inshiqāq",
    "englishName": "The Sundering",
    "revelationPlace": "makkah",
    "revelationOrder": 83,
    "bismillahPre": true,
    "versesCount": 25,
    "pages": [
      589,
      589
    ]
  },
  {
    "id": 85,
    "nameArabic": "البروج",
    "nameSimple": "Al-Buruj",
    "nameComplex": "Al-Burūj",
    "englishName": "The Mansions of the Stars",
    "revelationPlace": "makkah",
    "revelationOrder": 27,
    "bismillahPre": true,
    "versesCount": 22,
    "pages": [
      590,
      590
    ]
  },
  {
    "id": 86,
    "nameArabic": "الطارق",
    "nameSimple": "At-Tariq",
    "nameComplex": "Aţ-Ţāriq",
    "englishName": "The Nightcommer",
    "revelationPlace": "makkah",
    "revelationOrder": 36,
    "bismillahPre": true,
    "versesCount": 17,
    "pages": [
      591,
      591
    ]
  },
  {
    "id": 87,
    "nameArabic": "الأعلى",
    "nameSimple": "Al-A'la",
    "nameComplex": "Al-'A`lá",
    "englishName": "The Most High",
    "revelationPlace": "makkah",
    "revelationOrder": 8,
    "bismillahPre": true,
    "versesCount": 19,
    "pages": [
      591,
      592
    ]
  },
  {
    "id": 88,
    "nameArabic": "الغاشية",
    "nameSimple": "Al-Ghashiyah",
    "nameComplex": "Al-Ghāshiyah",
    "englishName": "The Overwhelming",
    "revelationPlace": "makkah",
    "revelationOrder": 68,
    "bismillahPre": true,
    "versesCount": 26,
    "pages": [
      592,
      592
    ]
  },
  {
    "id": 89,
    "nameArabic": "الفجر",
    "nameSimple": "Al-Fajr",
    "nameComplex": "Al-Fajr",
    "englishName": "The Dawn",
    "revelationPlace": "makkah",
    "revelationOrder": 10,
    "bismillahPre": true,
    "versesCount": 30,
    "pages": [
      593,
      594
    ]
  },
  {
    "id": 90,
    "nameArabic": "البلد",
    "nameSimple": "Al-Balad",
    "nameComplex": "Al-Balad",
    "englishName": "The City",
    "revelationPlace": "makkah",
    "revelationOrder": 35,
    "bismillahPre": true,
    "versesCount": 20,
    "pages": [
      594,
      594
    ]
  },
  {
    "id": 91,
    "nameArabic": "الشمس",
    "nameSimple": "Ash-Shams",
    "nameComplex": "Ash-Shams",
    "englishName": "The Sun",
    "revelationPlace": "makkah",
    "revelationOrder": 26,
    "bismillahPre": true,
    "versesCount": 15,
    "pages": [
      595,
      595
    ]
  },
  {
    "id": 92,
    "nameArabic": "الليل",
    "nameSimple": "Al-Layl",
    "nameComplex": "Al-Layl",
    "englishName": "The Night",
    "revelationPlace": "makkah",
    "revelationOrder": 9,
    "bismillahPre": true,
    "versesCount": 21,
    "pages": [
      595,
      596
    ]
  },
  {
    "id": 93,
    "nameArabic": "الضحى",
    "nameSimple": "Ad-Duhaa",
    "nameComplex": "Ađ-Đuĥaá",
    "englishName": "The Morning Hours",
    "revelationPlace": "makkah",
    "revelationOrder": 11,
    "bismillahPre": true,
    "versesCount": 11,
    "pages": [
      596,
      596
    ]
  },
  {
    "id": 94,
    "nameArabic": "الشرح",
    "nameSimple": "Ash-Sharh",
    "nameComplex": "Ash-Sharĥ",
    "englishName": "The Relief",
    "revelationPlace": "makkah",
    "revelationOrder": 12,
    "bismillahPre": true,
    "versesCount": 8,
    "pages": [
      596,
      596
    ]
  },
  {
    "id": 95,
    "nameArabic": "التين",
    "nameSimple": "At-Tin",
    "nameComplex": "At-Tīn",
    "englishName": "The Fig",
    "revelationPlace": "makkah",
    "revelationOrder": 28,
    "bismillahPre": true,
    "versesCount": 8,
    "pages": [
      597,
      597
    ]
  },
  {
    "id": 96,
    "nameArabic": "العلق",
    "nameSimple": "Al-'Alaq",
    "nameComplex": "Al-`Alaq",
    "englishName": "The Clot",
    "revelationPlace": "makkah",
    "revelationOrder": 1,
    "bismillahPre": true,
    "versesCount": 19,
    "pages": [
      597,
      597
    ]
  },
  {
    "id": 97,
    "nameArabic": "القدر",
    "nameSimple": "Al-Qadr",
    "nameComplex": "Al-Qadr",
    "englishName": "The Power",
    "revelationPlace": "makkah",
    "revelationOrder": 25,
    "bismillahPre": true,
    "versesCount": 5,
    "pages": [
      598,
      598
    ]
  },
  {
    "id": 98,
    "nameArabic": "البينة",
    "nameSimple": "Al-Bayyinah",
    "nameComplex": "Al-Bayyinah",
    "englishName": "The Clear Proof",
    "revelationPlace": "madinah",
    "revelationOrder": 100,
    "bismillahPre": true,
    "versesCount": 8,
    "pages": [
      598,
      599
    ]
  },
  {
    "id": 99,
    "nameArabic": "الزلزلة",
    "nameSimple": "Az-Zalzalah",
    "nameComplex": "Az-Zalzalah",
    "englishName": "The Earthquake",
    "revelationPlace": "madinah",
    "revelationOrder": 93,
    "bismillahPre": true,
    "versesCount": 8,
    "pages": [
      599,
      599
    ]
  },
  {
    "id": 100,
    "nameArabic": "العاديات",
    "nameSimple": "Al-'Adiyat",
    "nameComplex": "Al-`Ādiyāt",
    "englishName": "The Courser",
    "revelationPlace": "makkah",
    "revelationOrder": 14,
    "bismillahPre": true,
    "versesCount": 11,
    "pages": [
      599,
      600
    ]
  },
  {
    "id": 101,
    "nameArabic": "القارعة",
    "nameSimple": "Al-Qari'ah",
    "nameComplex": "Al-Qāri`ah",
    "englishName": "The Calamity",
    "revelationPlace": "makkah",
    "revelationOrder": 30,
    "bismillahPre": true,
    "versesCount": 11,
    "pages": [
      600,
      600
    ]
  },
  {
    "id": 102,
    "nameArabic": "التكاثر",
    "nameSimple": "At-Takathur",
    "nameComplex": "At-Takāthur",
    "englishName": "The Rivalry in world increase",
    "revelationPlace": "makkah",
    "revelationOrder": 16,
    "bismillahPre": true,
    "versesCount": 8,
    "pages": [
      600,
      600
    ]
  },
  {
    "id": 103,
    "nameArabic": "العصر",
    "nameSimple": "Al-'Asr",
    "nameComplex": "Al-`Aşr",
    "englishName": "The Declining Day",
    "revelationPlace": "makkah",
    "revelationOrder": 13,
    "bismillahPre": true,
    "versesCount": 3,
    "pages": [
      601,
      601
    ]
  },
  {
    "id": 104,
    "nameArabic": "الهمزة",
    "nameSimple": "Al-Humazah",
    "nameComplex": "Al-Humazah",
    "englishName": "The Traducer",
    "revelationPlace": "makkah",
    "revelationOrder": 32,
    "bismillahPre": true,
    "versesCount": 9,
    "pages": [
      601,
      601
    ]
  },
  {
    "id": 105,
    "nameArabic": "الفيل",
    "nameSimple": "Al-Fil",
    "nameComplex": "Al-Fīl",
    "englishName": "The Elephant",
    "revelationPlace": "makkah",
    "revelationOrder": 19,
    "bismillahPre": true,
    "versesCount": 5,
    "pages": [
      601,
      601
    ]
  },
  {
    "id": 106,
    "nameArabic": "قريش",
    "nameSimple": "Quraysh",
    "nameComplex": "Quraysh",
    "englishName": "Quraysh",
    "revelationPlace": "makkah",
    "revelationOrder": 29,
    "bismillahPre": true,
    "versesCount": 4,
    "pages": [
      602,
      602
    ]
  },
  {
    "id": 107,
    "nameArabic": "الماعون",
    "nameSimple": "Al-Ma'un",
    "nameComplex": "Al-Mā`ūn",
    "englishName": "The Small kindnesses",
    "revelationPlace": "makkah",
    "revelationOrder": 17,
    "bismillahPre": true,
    "versesCount": 7,
    "pages": [
      602,
      602
    ]
  },
  {
    "id": 108,
    "nameArabic": "الكوثر",
    "nameSimple": "Al-Kawthar",
    "nameComplex": "Al-Kawthar",
    "englishName": "The Abundance",
    "revelationPlace": "makkah",
    "revelationOrder": 15,
    "bismillahPre": true,
    "versesCount": 3,
    "pages": [
      602,
      602
    ]
  },
  {
    "id": 109,
    "nameArabic": "الكافرون",
    "nameSimple": "Al-Kafirun",
    "nameComplex": "Al-Kāfirūn",
    "englishName": "The Disbelievers",
    "revelationPlace": "makkah",
    "revelationOrder": 18,
    "bismillahPre": true,
    "versesCount": 6,
    "pages": [
      603,
      603
    ]
  },
  {
    "id": 110,
    "nameArabic": "النصر",
    "nameSimple": "An-Nasr",
    "nameComplex": "An-Naşr",
    "englishName": "The Divine Support",
    "revelationPlace": "madinah",
    "revelationOrder": 114,
    "bismillahPre": true,
    "versesCount": 3,
    "pages": [
      603,
      603
    ]
  },
  {
    "id": 111,
    "nameArabic": "المسد",
    "nameSimple": "Al-Masad",
    "nameComplex": "Al-Masad",
    "englishName": "The Palm Fiber",
    "revelationPlace": "makkah",
    "revelationOrder": 6,
    "bismillahPre": true,
    "versesCount": 5,
    "pages": [
      603,
      603
    ]
  },
  {
    "id": 112,
    "nameArabic": "الإخلاص",
    "nameSimple": "Al-Ikhlas",
    "nameComplex": "Al-'Ikhlāş",
    "englishName": "The Sincerity",
    "revelationPlace": "makkah",
    "revelationOrder": 22,
    "bismillahPre": true,
    "versesCount": 4,
    "pages": [
      604,
      604
    ]
  },
  {
    "id": 113,
    "nameArabic": "الفلق",
    "nameSimple": "Al-Falaq",
    "nameComplex": "Al-Falaq",
    "englishName": "The Daybreak",
    "revelationPlace": "makkah",
    "revelationOrder": 20,
    "bismillahPre": true,
    "versesCount": 5,
    "pages": [
      604,
      604
    ]
  },
  {
    "id": 114,
    "nameArabic": "الناس",
    "nameSimple": "An-Nas",
    "nameComplex": "An-Nās",
    "englishName": "Mankind",
    "revelationPlace": "makkah",
    "revelationOrder": 21,
    "bismillahPre": true,
    "versesCount": 6,
    "pages": [
      604,
      604
    ]
  }
];

export const JUZ_LIST: JuzMeta[] = [
  {
    "juzNumber": 1,
    "versesCount": 148,
    "firstVerseId": 1,
    "lastVerseId": 148,
    "verseMapping": {
      "1": "1-7",
      "2": "1-141"
    }
  },
  {
    "juzNumber": 2,
    "versesCount": 111,
    "firstVerseId": 149,
    "lastVerseId": 259,
    "verseMapping": {
      "2": "142-252"
    }
  },
  {
    "juzNumber": 3,
    "versesCount": 126,
    "firstVerseId": 260,
    "lastVerseId": 385,
    "verseMapping": {
      "2": "253-286",
      "3": "1-92"
    }
  },
  {
    "juzNumber": 4,
    "versesCount": 131,
    "firstVerseId": 386,
    "lastVerseId": 516,
    "verseMapping": {
      "3": "93-200",
      "4": "1-23"
    }
  },
  {
    "juzNumber": 5,
    "versesCount": 124,
    "firstVerseId": 517,
    "lastVerseId": 640,
    "verseMapping": {
      "4": "24-147"
    }
  },
  {
    "juzNumber": 6,
    "versesCount": 110,
    "firstVerseId": 641,
    "lastVerseId": 750,
    "verseMapping": {
      "4": "148-176",
      "5": "1-81"
    }
  },
  {
    "juzNumber": 7,
    "versesCount": 149,
    "firstVerseId": 751,
    "lastVerseId": 899,
    "verseMapping": {
      "5": "82-120",
      "6": "1-110"
    }
  },
  {
    "juzNumber": 8,
    "versesCount": 142,
    "firstVerseId": 900,
    "lastVerseId": 1041,
    "verseMapping": {
      "6": "111-165",
      "7": "1-87"
    }
  },
  {
    "juzNumber": 9,
    "versesCount": 159,
    "firstVerseId": 1042,
    "lastVerseId": 1200,
    "verseMapping": {
      "7": "88-206",
      "8": "1-40"
    }
  },
  {
    "juzNumber": 10,
    "versesCount": 127,
    "firstVerseId": 1201,
    "lastVerseId": 1327,
    "verseMapping": {
      "8": "41-75",
      "9": "1-92"
    }
  },
  {
    "juzNumber": 11,
    "versesCount": 151,
    "firstVerseId": 1328,
    "lastVerseId": 1478,
    "verseMapping": {
      "9": "93-129",
      "10": "1-109",
      "11": "1-5"
    }
  },
  {
    "juzNumber": 12,
    "versesCount": 170,
    "firstVerseId": 1479,
    "lastVerseId": 1648,
    "verseMapping": {
      "11": "6-123",
      "12": "1-52"
    }
  },
  {
    "juzNumber": 13,
    "versesCount": 154,
    "firstVerseId": 1649,
    "lastVerseId": 1802,
    "verseMapping": {
      "12": "53-111",
      "13": "1-43",
      "14": "1-52"
    }
  },
  {
    "juzNumber": 14,
    "versesCount": 227,
    "firstVerseId": 1803,
    "lastVerseId": 2029,
    "verseMapping": {
      "15": "1-99",
      "16": "1-128"
    }
  },
  {
    "juzNumber": 15,
    "versesCount": 185,
    "firstVerseId": 2030,
    "lastVerseId": 2214,
    "verseMapping": {
      "17": "1-111",
      "18": "1-74"
    }
  },
  {
    "juzNumber": 16,
    "versesCount": 269,
    "firstVerseId": 2215,
    "lastVerseId": 2483,
    "verseMapping": {
      "18": "75-110",
      "19": "1-98",
      "20": "1-135"
    }
  },
  {
    "juzNumber": 17,
    "versesCount": 190,
    "firstVerseId": 2484,
    "lastVerseId": 2673,
    "verseMapping": {
      "21": "1-112",
      "22": "1-78"
    }
  },
  {
    "juzNumber": 18,
    "versesCount": 202,
    "firstVerseId": 2674,
    "lastVerseId": 2875,
    "verseMapping": {
      "23": "1-118",
      "24": "1-64",
      "25": "1-20"
    }
  },
  {
    "juzNumber": 19,
    "versesCount": 339,
    "firstVerseId": 2876,
    "lastVerseId": 3214,
    "verseMapping": {
      "25": "21-77",
      "26": "1-227",
      "27": "1-55"
    }
  },
  {
    "juzNumber": 20,
    "versesCount": 171,
    "firstVerseId": 3215,
    "lastVerseId": 3385,
    "verseMapping": {
      "27": "56-93",
      "28": "1-88",
      "29": "1-45"
    }
  },
  {
    "juzNumber": 21,
    "versesCount": 178,
    "firstVerseId": 3386,
    "lastVerseId": 3563,
    "verseMapping": {
      "29": "46-69",
      "30": "1-60",
      "31": "1-34",
      "32": "1-30",
      "33": "1-30"
    }
  },
  {
    "juzNumber": 22,
    "versesCount": 169,
    "firstVerseId": 3564,
    "lastVerseId": 3732,
    "verseMapping": {
      "33": "31-73",
      "34": "1-54",
      "35": "1-45",
      "36": "1-27"
    }
  },
  {
    "juzNumber": 23,
    "versesCount": 357,
    "firstVerseId": 3733,
    "lastVerseId": 4089,
    "verseMapping": {
      "36": "28-83",
      "37": "1-182",
      "38": "1-88",
      "39": "1-31"
    }
  },
  {
    "juzNumber": 24,
    "versesCount": 175,
    "firstVerseId": 4090,
    "lastVerseId": 4264,
    "verseMapping": {
      "39": "32-75",
      "40": "1-85",
      "41": "1-46"
    }
  },
  {
    "juzNumber": 25,
    "versesCount": 246,
    "firstVerseId": 4265,
    "lastVerseId": 4510,
    "verseMapping": {
      "41": "47-54",
      "42": "1-53",
      "43": "1-89",
      "44": "1-59",
      "45": "1-37"
    }
  },
  {
    "juzNumber": 26,
    "versesCount": 195,
    "firstVerseId": 4511,
    "lastVerseId": 4705,
    "verseMapping": {
      "46": "1-35",
      "47": "1-38",
      "48": "1-29",
      "49": "1-18",
      "50": "1-45",
      "51": "1-30"
    }
  },
  {
    "juzNumber": 27,
    "versesCount": 399,
    "firstVerseId": 4706,
    "lastVerseId": 5104,
    "verseMapping": {
      "51": "31-60",
      "52": "1-49",
      "53": "1-62",
      "54": "1-55",
      "55": "1-78",
      "56": "1-96",
      "57": "1-29"
    }
  },
  {
    "juzNumber": 28,
    "versesCount": 137,
    "firstVerseId": 5105,
    "lastVerseId": 5241,
    "verseMapping": {
      "58": "1-22",
      "59": "1-24",
      "60": "1-13",
      "61": "1-14",
      "62": "1-11",
      "63": "1-11",
      "64": "1-18",
      "65": "1-12",
      "66": "1-12"
    }
  },
  {
    "juzNumber": 29,
    "versesCount": 431,
    "firstVerseId": 5242,
    "lastVerseId": 5672,
    "verseMapping": {
      "67": "1-30",
      "68": "1-52",
      "69": "1-52",
      "70": "1-44",
      "71": "1-28",
      "72": "1-28",
      "73": "1-20",
      "74": "1-56",
      "75": "1-40",
      "76": "1-31",
      "77": "1-50"
    }
  },
  {
    "juzNumber": 30,
    "versesCount": 564,
    "firstVerseId": 5673,
    "lastVerseId": 6236,
    "verseMapping": {
      "78": "1-40",
      "79": "1-46",
      "80": "1-42",
      "81": "1-29",
      "82": "1-19",
      "83": "1-36",
      "84": "1-25",
      "85": "1-22",
      "86": "1-17",
      "87": "1-19",
      "88": "1-26",
      "89": "1-30",
      "90": "1-20",
      "91": "1-15",
      "92": "1-21",
      "93": "1-11",
      "94": "1-8",
      "95": "1-8",
      "96": "1-19",
      "97": "1-5",
      "98": "1-8",
      "99": "1-8",
      "100": "1-11",
      "101": "1-11",
      "102": "1-8",
      "103": "1-3",
      "104": "1-9",
      "105": "1-5",
      "106": "1-4",
      "107": "1-7",
      "108": "1-3",
      "109": "1-6",
      "110": "1-3",
      "111": "1-5",
      "112": "1-4",
      "113": "1-5",
      "114": "1-6"
    }
  }
];

export const SURAH_MAP: Record<number, SurahMeta> = Object.fromEntries(
  SURAH_LIST.map((s) => [s.id, s])
);

export function getSurahMeta(surahNumber: number): SurahMeta | undefined {
  return SURAH_MAP[surahNumber];
}

export function getJuzForAyah(surahNumber: number, ayahNumber: number): number {
  const key = String(surahNumber);
  for (const juz of JUZ_LIST) {
    const range = juz.verseMapping[key];
    if (!range) continue;
    const [startStr, endStr] = range.split('-');
    const start = Number(startStr);
    const end = Number(endStr ?? startStr);
    if (ayahNumber >= start && ayahNumber <= end) {
      return juz.juzNumber;
    }
  }
  return 1;
}

export function getJuzStartAyah(juzNumber: number): { surahNumber: number; ayahNumber: number } {
  const juz = JUZ_LIST.find((j) => j.juzNumber === juzNumber) ?? JUZ_LIST[0]!;
  const entries = Object.entries(juz.verseMapping)
    .map(([s, r]) => ({ surah: Number(s), start: Number(r.split('-')[0]) }))
    .sort((a, b) => a.surah - b.surah);
  return { surahNumber: entries[0]!.surah, ayahNumber: entries[0]!.start };
}

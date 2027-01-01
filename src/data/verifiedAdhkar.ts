import type {
  AdhkarCategory,
  AdhkarSubcategory,
  VerifiedAdhkarItem,
} from '../domain/types';

export interface AdhkarSubcategoryMeta {
  id: AdhkarSubcategory;
  parentCategory: AdhkarCategory;
  title: string;
  subtitle: string;
}

export interface AdhkarCategoryMeta {
  id: AdhkarCategory;
  title: string;
  subtitle: string;
  subcategories?: AdhkarSubcategoryMeta[];
}

export const PROTECTION_SUBCATEGORIES: AdhkarSubcategoryMeta[] = [
  {
    id: 'protection-evil',
    parentCategory: 'protection',
    title: 'Protection from Evil',
    subtitle: 'Seeking refuge in Allah from the evil of creation',
  },
  {
    id: 'protection-sihr',
    parentCategory: 'protection',
    title: 'Protection from Sihr (Magic)',
    subtitle: 'Quranic refuge from those who blow in knots and Prophetic Mu‘awwidhat',
  },
  {
    id: 'protection-shaytan',
    parentCategory: 'protection',
    title: 'Protection from Shaytan',
    subtitle: 'Quranic verses and Sahih remembrances guarding against Shaytan',
  },
  {
    id: 'protection-harm',
    parentCategory: 'protection',
    title: 'Protection from Harm & Calamities',
    subtitle: 'Prophetic supplications seeking refuge from severe trials and harm',
  },
  {
    id: 'protection-evil-eye',
    parentCategory: 'protection',
    title: 'Protection from the Evil Eye',
    subtitle: 'Authentic refuge from the envious and every harmful eye',
  },
];

export const ADHKAR_CATEGORIES: AdhkarCategoryMeta[] = [
  {
    id: 'morning',
    title: 'Morning Adhkar',
    subtitle: 'Verified morning remembrances from Sahih al-Bukhari & Sahih Muslim',
  },
  {
    id: 'evening',
    title: 'Evening Adhkar',
    subtitle: 'Verified evening remembrances from Sahih al-Bukhari & Sahih Muslim',
  },
  {
    id: 'after-salah',
    title: 'After Salah',
    subtitle: 'Authentic remembrances recited after obligatory prayers',
  },
  {
    id: 'before-sleep',
    title: 'Before Sleeping',
    subtitle: 'Sunnah supplications and Quranic recitations before rest',
  },
  {
    id: 'after-waking',
    title: 'After Waking Up',
    subtitle: 'Authentic supplications upon waking from sleep',
  },
  {
    id: 'protection',
    title: 'Protection',
    subtitle: 'Verified Quranic & Prophetic supplications seeking Allah’s protection',
    subcategories: PROTECTION_SUBCATEGORIES,
  },
  {
    id: 'rizq',
    title: 'Rizq & Provision',
    subtitle: 'Asking Allah for lawful sustenance, sufficiency, and good provision',
  },
  {
    id: 'knowledge',
    title: 'Knowledge & Wisdom',
    subtitle: 'Seeking beneficial knowledge, understanding, and clarity',
  },
  {
    id: 'imaan',
    title: 'Strengthening Imaan',
    subtitle: 'Asking Allah for steadfastness of heart and firm faith',
  },
  {
    id: 'forgiveness',
    title: 'Forgiveness & Repentance',
    subtitle: 'Verified Istighfar and supplications of sincere repentance',
  },
  {
    id: 'gratitude',
    title: 'Gratitude',
    subtitle: 'Praising Allah and asking for a grateful heart',
  },
  {
    id: 'patience',
    title: 'Patience During Hardship',
    subtitle: 'Steadfastness and prophetic words when facing trials or loss',
  },
  {
    id: 'distress',
    title: 'Relief from Distress',
    subtitle: 'Verified supplications recited in times of grief and distress',
  },
  {
    id: 'health',
    title: 'Health & Well-Being',
    subtitle: 'Authentic Prophetic supplications for healing and relief from pain',
  },
  {
    id: 'guidance',
    title: 'Guidance',
    subtitle: 'Asking Allah for the Straight Path and uprightness in all affairs',
  },
  {
    id: 'family',
    title: 'Family & Loved Ones',
    subtitle: 'Quranic supplications for parents, spouses, and righteous offspring',
  },
  {
    id: 'general',
    title: 'General Remembrance of Allah',
    subtitle: 'Verified everyday remembrances and comprehensive Prophetic Duas',
  },
];

/**
 * STRICT RELIGIOUS ACCURACY CATALOG:
 * Every single built-in item below is sourced EXCLUSIVELY from:
 *   1. The Quran
 *   2. Sahih al-Bukhari
 *   3. Sahih Muslim
 * No other Hadith collections are included.
 * Repetition counts strictly reflect what is supported by the cited source.
 */
export const VERIFIED_ADHKAR: VerifiedAdhkarItem[] = [
  // ========================
  // 1. MORNING ADHKAR
  // ========================
  {
    id: 'morning-sayyidul-istighfar',
    category: 'morning',
    title: 'Sayyidul Istighfar (Chief Supplication for Forgiveness)',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي، لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      "Allāhumma Anta Rabbī, lā ilāha illā Anta, khalaqtanī wa anā 'abduka, wa anā 'alā 'ahdika wa wa'dika māstaṭa'tu, a'ūdhu bika min sharri mā ṣana'tu, abū'u laka bini'matika 'alayya wa abū'u laka bidhanbī, faghfir lī, fa-innahu lā yaghfirudh-dhunūba illā Anta.",
    translation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sins except You.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6306',
    sourceUrl: 'https://sunnah.com/bukhari:6306',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited during the day (morning) with firm conviction.',
  },
  {
    id: 'morning-asbahna',
    category: 'morning',
    title: 'Entering the Morning in Allah’s Dominion',
    arabic:
      'أَصْبَحْنَا وَأَصْبَحَ الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذَا الْيَوْمِ وَخَيْرَ مَا بَعْدَهُ، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذَا الْيَوْمِ وَشَرِّ مَا بَعْدَهُ، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    transliteration:
      "Aṣbaḥnā wa aṣbaḥal-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr. Rabbi as'aluka khayra mā fī hādhal-yawmi wa khayra mā ba'dahu, wa a'ūdhu bika min sharri mā fī hādhal-yawmi wa sharri mā ba'dahu. Rabbi a'ūdhu bika minal-kasali wa sū'il-kibar. Rabbi a'ūdhu bika min 'adhābin fin-nāri wa 'adhābin fil-qabr.",
    translation:
      'We have entered upon morning and the whole kingdom of Allah has entered upon morning. Praise is due to Allah. None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and praise, and He is Omnipotent over all things. My Lord, I ask You for the good of this day and the good that follows it, and I seek refuge in You from the evil of this day and the evil that follows it. My Lord, I seek refuge in You from laziness and the misery of old age. My Lord, I seek refuge in You from torment in the Fire and punishment in the grave.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2723a',
    sourceUrl: 'https://sunnah.com/muslim:2723a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited when morning arrives.',
  },
  {
    id: 'morning-subhanallah-100',
    category: 'morning',
    title: 'SubhanAllahi wa Bihamdihi (Morning)',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa biḥamdih.',
    translation: 'Glory be to Allah and praise be to Him.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2692',
    sourceUrl: 'https://sunnah.com/muslim:2692',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Narrated specifically as 100 times in the morning and 100 times in the evening.',
  },

  // ========================
  // 2. EVENING ADHKAR
  // ========================
  {
    id: 'evening-sayyidul-istighfar',
    category: 'evening',
    title: 'Sayyidul Istighfar (Evening)',
    arabic:
      'اللَّهُمَّ أَنْتَ رَبِّي، لَا إِلَهَ إِلَّا أَنْتَ، خَلَقْتَنِي وَأَنَا عَبْدُكَ، وَأَنَا عَلَى عَهْدِكَ وَوَعْدِكَ مَا اسْتَطَعْتُ، أَعُوذُ بِكَ مِنْ شَرِّ مَا صَنَعْتُ، أَبُوءُ لَكَ بِنِعْمَتِكَ عَلَيَّ وَأَبُوءُ لَكَ بِذَنْبِي، فَاغْفِرْ لِي، فَإِنَّهُ لَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ',
    transliteration:
      "Allāhumma Anta Rabbī, lā ilāha illā Anta, khalaqtanī wa anā 'abduka, wa anā 'alā 'ahdika wa wa'dika māstaṭa'tu, a'ūdhu bika min sharri mā ṣana'tu, abū'u laka bini'matika 'alayya wa abū'u laka bidhanbī, faghfir lī, fa-innahu lā yaghfirudh-dhunūba illā Anta.",
    translation:
      'O Allah, You are my Lord, none has the right to be worshipped except You. You created me and I am Your servant, and I abide by Your covenant and promise as best I can. I seek refuge in You from the evil of what I have done. I acknowledge Your favor upon me and I acknowledge my sin, so forgive me, for verily none can forgive sins except You.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6306',
    sourceUrl: 'https://sunnah.com/bukhari:6306',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited at night (evening) with firm conviction.',
  },
  {
    id: 'evening-amsayna',
    category: 'evening',
    title: 'Entering the Evening in Allah’s Dominion',
    arabic:
      'أَمْسَيْنَا وَأَمْسَى الْمُلْكُ لِلَّهِ، وَالْحَمْدُ لِلَّهِ، لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، رَبِّ أَسْأَلُكَ خَيْرَ مَا فِي هَذِهِ اللَّيْلَةِ وَخَيْرَ مَا بَعْدَهَا، وَأَعُوذُ بِكَ مِنْ شَرِّ مَا فِي هَذِهِ اللَّيْلَةِ وَشَرِّ مَا بَعْدَهَا، رَبِّ أَعُوذُ بِكَ مِنَ الْكَسَلِ وَسُوءِ الْكِبَرِ، رَبِّ أَعُوذُ بِكَ مِنْ عَذَابٍ فِي النَّارِ وَعَذَابٍ فِي الْقَبْرِ',
    transliteration:
      "Amsaynā wa amsal-mulku lillāh, wal-ḥamdu lillāh, lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr. Rabbi as'aluka khayra mā fī hādhihil-laylati wa khayra mā ba'dahā, wa a'ūdhu bika min sharri mā fī hādhihil-laylati wa sharri mā ba'dahā. Rabbi a'ūdhu bika minal-kasali wa sū'il-kibar. Rabbi a'ūdhu bika min 'adhābin fin-nāri wa 'adhābin fil-qabr.",
    translation:
      'We have entered upon evening and the whole kingdom of Allah has entered upon evening. Praise is due to Allah. None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and praise, and He is Omnipotent over all things. My Lord, I ask You for the good of this night and the good that follows it, and I seek refuge in You from the evil of this night and the evil that follows it. My Lord, I seek refuge in You from laziness and the misery of old age. My Lord, I seek refuge in You from torment in the Fire and punishment in the grave.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2723a',
    sourceUrl: 'https://sunnah.com/muslim:2723a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited when evening approaches.',
  },
  {
    id: 'evening-protection-words',
    category: 'evening',
    title: 'Seeking Refuge in the Perfect Words of Allah',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliteration: "A'ūdhu bikalimātillāhit-tāmmāti min sharri mā khalaq.",
    translation: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2709a',
    sourceUrl: 'https://sunnah.com/muslim:2709a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Narrated for evening protection (Sahih Muslim 2709a; also when stopping at a place in Sahih Muslim 2708a).',
  },
  {
    id: 'evening-subhanallah-100',
    category: 'evening',
    title: 'SubhanAllahi wa Bihamdihi (Evening)',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa biḥamdih.',
    translation: 'Glory be to Allah and praise be to Him.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2692',
    sourceUrl: 'https://sunnah.com/muslim:2692',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Narrated specifically as 100 times in the morning and 100 times in the evening.',
  },

  // ========================
  // 3. ADHKAR AFTER SALAH
  // ========================
  {
    id: 'salah-astaghfirullah-3',
    category: 'after-salah',
    title: 'Seeking Forgiveness Immediately After Taslim',
    arabic: 'أَسْتَغْفِرُ اللَّهَ',
    transliteration: 'Astaghfirullāh.',
    translation: 'I seek the forgiveness of Allah.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '591',
    sourceUrl: 'https://sunnah.com/muslim:591',
    prescribedCount: 3,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited three times immediately upon finishing obligatory Salah.',
  },
  {
    id: 'salah-antas-salam',
    category: 'after-salah',
    title: 'Allahumma Antas-Salam',
    arabic: 'اللَّهُمَّ أَنْتَ السَّلَامُ، وَمِنْكَ السَّلَامُ، تَبَارَكْتَ يَا ذَا الْجَلَالِ وَالْإِكْرَامِ',
    transliteration: 'Allāhumma Antas-Salāmu, wa minkas-Salāmu, tabārakta yā Dhal-Jalāli wal-Ikrām.',
    translation:
      'O Allah, You are Peace and from You comes peace. Blessed are You, O Possessor of majesty and honor.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '591',
    sourceUrl: 'https://sunnah.com/muslim:591',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited directly after seeking forgiveness three times following Salah.',
  },
  {
    id: 'salah-la-mania',
    category: 'after-salah',
    title: 'Declaration of Allah’s Sovereignty After Salah',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، اللَّهُمَّ لَا مَانِعَ لِمَا أَعْطَيْتَ، وَلَا مُعْطِيَ لِمَا مَنَعْتَ، وَلَا يَنْفَعُ ذَا الْجَدِّ مِنْكَ الْجَدُّ',
    transliteration:
      "Lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr. Allāhumma lā māni'a limā a'ṭayta, wa lā mu'ṭiya limā mana'ta, wa lā yanfa'u dhal-jaddi minkal-jadd.",
    translation:
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs dominion and praise, and He is Omnipotent over all things. O Allah, none can withhold what You give, and none can give what You withhold, and no wealth or majesty can benefit anyone against You.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '844',
    sourceUrl: 'https://sunnah.com/bukhari:844',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Also recorded in Sahih Muslim 593.',
  },
  {
    id: 'salah-subhanallah-33',
    category: 'after-salah',
    title: 'Tasbih After Salah — SubhanAllah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥānallāh.',
    translation: 'Glory be to Allah.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '597a',
    sourceUrl: 'https://sunnah.com/muslim:597a',
    prescribedCount: 33,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited 33 times after every obligatory prayer.',
  },
  {
    id: 'salah-alhamdulillah-33',
    category: 'after-salah',
    title: 'Tahmid After Salah — Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh.',
    translation: 'All praise is due to Allah.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '597a',
    sourceUrl: 'https://sunnah.com/muslim:597a',
    prescribedCount: 33,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited 33 times after every obligatory prayer.',
  },
  {
    id: 'salah-allahuakbar-33',
    category: 'after-salah',
    title: 'Takbir After Salah — Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar.',
    translation: 'Allah is the Greatest.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '597a',
    sourceUrl: 'https://sunnah.com/muslim:597a',
    prescribedCount: 33,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited 33 times after every obligatory prayer.',
  },
  {
    id: 'salah-tahlil-100th',
    category: 'after-salah',
    title: 'Completing the Hundred After Salah',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration:
      "Lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr.",
    translation:
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and all praise, and He is Omnipotent over all things.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '597a',
    sourceUrl: 'https://sunnah.com/muslim:597a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited once to complete the 100 remembrances after each obligatory prayer.',
  },

  // ========================
  // 4. BEFORE SLEEPING
  // ========================
  {
    id: 'sleep-ayat-al-kursi',
    category: 'before-sleep',
    title: 'Ayat al-Kursi (Verse of the Throne)',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      "Allāhu lā ilāha illā Huwal-Ḥayyul-Qayyūm, lā ta'khudhuhu sinatun wa lā nawm, lahu mā fis-samāwāti wa mā fil-arḍ, man dhal-ladhī yashfa'u 'indahu illā bi-idhnih, ya'lamu mā bayna aydīhim wa mā khalfahum, wa lā yuḥīṭūna bishay'in min 'ilmihi illā bimā shā', wasi'a Kursiyyuhus-samāwāti wal-arḍ, wa lā ya'ūduhu ḥifẓuhumā, wa Huwal-'Aliyyul-'Aẓīm.",
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence. Neither drowsiness overtakes Him nor sleep. To Him belongs whatever is in the heavens and whatever is on the earth. Who is it that can intercede with Him except by His permission? He knows what is presently before them and what will be after them, and they encompass not a thing of His knowledge except for what He wills. His Kursi extends over the heavens and the earth, and their preservation tires Him not. And He is the Most High, the Most Great.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '2311',
    sourceUrl: 'https://sunnah.com/bukhari:2311',
    quranReference: 'Surah Al-Baqarah 2:255',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited upon going to bed (also Sahih al-Bukhari 5010).',
  },
  {
    id: 'sleep-three-quls',
    category: 'before-sleep',
    title: 'Surah Al-Ikhlas, Al-Falaq & An-Nas',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ هُوَ اللَّهُ أَحَدٌ ۝ اللَّهُ الصَّمَدُ ۝ لَمْ يَلِدْ وَلَمْ يُولَدْ ۝ وَلَمْ يَكُن لَّهُ كُفُوًا أَحَدٌ\n\nبِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ\n\nبِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration:
      "Qul Huwallāhu Aḥad, Allāhuṣ-Ṣamad, lam yalid wa lam yūlad, wa lam yakun lahu kufuwan aḥad. — Qul a'ūdhu birabbil-falaq, min sharri mā khalaq, wa min sharri ghāsiqin idhā waqab, wa min sharrin-naffāthāti fil-'uqad, wa min sharri ḥāsidin idhā ḥasad. — Qul a'ūdhu birabbin-nās, malikin-nās, ilāhin-nās, min sharril-waswāsil-khannās, alladhī yuwaswisu fī ṣudūrin-nās, minal-jinnati wan-nās.",
    translation:
      'Say: He is Allah, the One. Allah, the Eternal Refuge. He neither begets nor is born, nor is there to Him any equivalent. — Say: I seek refuge in the Lord of daybreak, from the evil of that which He created, and from the evil of darkness when it settles, and from the evil of the blowers in knots, and from the evil of an envier when he envies. — Say: I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind, from the evil of the retreating whisperer, who whispers into the breasts of mankind, from among the jinn and mankind.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '5017',
    sourceUrl: 'https://sunnah.com/bukhari:5017',
    quranReference: 'Surahs 112, 113 & 114',
    prescribedCount: 3,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Cup palms, recite the three Surahs, blow gently, and wipe over the body — 3 times before sleep.',
  },
  {
    id: 'sleep-bismika',
    category: 'before-sleep',
    title: 'In Your Name I Die and Live',
    arabic: 'بِاسْمِكَ اللَّهُمَّ أَمُوتُ وَأَحْيَا',
    transliteration: 'Bismika Allāhumma amūtu wa aḥyā.',
    translation: 'In Your name, O Allah, I die and I live.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6324',
    sourceUrl: 'https://sunnah.com/bukhari:6324',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited when lying down to sleep (also Sahih al-Bukhari 6312 & 6314).',
  },
  {
    id: 'sleep-subhanallah-33',
    category: 'before-sleep',
    title: 'Tasbih Before Sleep — SubhanAllah',
    arabic: 'سُبْحَانَ اللَّهِ',
    transliteration: 'Subḥānallāh.',
    translation: 'Glory be to Allah.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3705',
    sourceUrl: 'https://sunnah.com/bukhari:3705',
    prescribedCount: 33,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Part of the bedtime remembrance taught to Fatimah and Ali (also Sahih Muslim 2727).',
  },
  {
    id: 'sleep-alhamdulillah-33',
    category: 'before-sleep',
    title: 'Tahmid Before Sleep — Alhamdulillah',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh.',
    translation: 'All praise is due to Allah.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3705',
    sourceUrl: 'https://sunnah.com/bukhari:3705',
    prescribedCount: 33,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited 33 times upon going to bed (also Sahih Muslim 2727).',
  },
  {
    id: 'sleep-allahuakbar-34',
    category: 'before-sleep',
    title: 'Takbir Before Sleep — Allahu Akbar',
    arabic: 'اللَّهُ أَكْبَرُ',
    transliteration: 'Allāhu Akbar.',
    translation: 'Allah is the Greatest.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3705',
    sourceUrl: 'https://sunnah.com/bukhari:3705',
    prescribedCount: 34,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Recited 34 times upon going to bed (also Sahih Muslim 2727).',
  },

  // ========================
  // 5. AFTER WAKING UP
  // ========================
  {
    id: 'waking-alhamdulillah',
    category: 'after-waking',
    title: 'Praise Upon Waking Up',
    arabic: 'الْحَمْدُ لِلَّهِ الَّذِي أَحْيَانَا بَعْدَ مَا أَمَاتَنَا وَإِلَيْهِ النُّشُورُ',
    transliteration: "Al-ḥamdu lillāhil-ladhī aḥyānā ba'da mā amātanā wa ilayhin-nushūr.",
    translation:
      'All praise is for Allah Who gave us life after having taken it from us (in sleep), and unto Him is the Resurrection.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6324',
    sourceUrl: 'https://sunnah.com/bukhari:6324',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited upon waking up from sleep (also Sahih al-Bukhari 6312 & 6314).',
  },
  {
    id: 'waking-night-remembrance',
    category: 'after-waking',
    title: 'Remembrance When Waking During the Night',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ، الْحَمْدُ لِلَّهِ، وَسُبْحَانَ اللَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ، وَلَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ، اللَّهُمَّ اغْفِرْ لِي',
    transliteration:
      "Lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr. Al-ḥamdu lillāh, wa subḥānallāh, wa lā ilāha illallāh, wallāhu Akbar, wa lā ḥawla wa lā quwwata illā billāh. Allāhummaghfir lī.",
    translation:
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and praise, and He is Omnipotent over all things. All praise is for Allah, glory be to Allah, none has the right to be worshipped except Allah, Allah is the Greatest, and there is neither might nor power except with Allah. O Allah, forgive me.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '1154',
    sourceUrl: 'https://sunnah.com/bukhari:1154',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Recited when awakening during the night.',
  },

  // ========================
  // 6. PROTECTION — SUBCATEGORIES
  // ========================
  // 6a. Protection from Evil
  {
    id: 'prot-evil-perfect-words',
    category: 'protection',
    subcategory: 'protection-evil',
    title: 'Refuge in the Perfect Words of Allah from Evil',
    arabic: 'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّاتِ مِنْ شَرِّ مَا خَلَقَ',
    transliteration: "A'ūdhu bikalimātillāhit-tāmmāti min sharri mā khalaq.",
    translation: 'I seek refuge in the Perfect Words of Allah from the evil of what He has created.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2708a',
    sourceUrl: 'https://sunnah.com/muslim:2708a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Narrated for seeking protection when stopping at a place or entering evening.',
  },
  {
    id: 'prot-evil-al-falaq',
    category: 'protection',
    subcategory: 'protection-evil',
    title: 'Surah Al-Falaq (Refuge from Evil of Creation)',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration:
      "Qul a'ūdhu birabbil-falaq, min sharri mā khalaq, wa min sharri ghāsiqin idhā waqab, wa min sharrin-naffāthāti fil-'uqad, wa min sharri ḥāsidin idhā ḥasad.",
    translation:
      'Say, "I seek refuge in the Lord of daybreak, from the evil of that which He created, and from the evil of darkness when it settles, and from the evil of the blowers in knots, and from the evil of an envier when he envies."',
    sourceCollection: 'The Quran',
    referenceNumber: '113:1–5',
    sourceUrl: 'https://quran.com/113',
    quranReference: 'Surah Al-Falaq 113:1–5',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'One of the two Surahs of refuge (Al-Mu‘awwidhatayn) revealed for seeking protection in Allah (Sahih Muslim 814a).',
  },
  {
    id: 'prot-evil-an-nas',
    category: 'protection',
    subcategory: 'protection-evil',
    title: 'Surah An-Nas (Refuge in the Lord of Mankind)',
    arabic:
      'بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ ۝ قُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration:
      "Qul a'ūdhu birabbin-nās, malikin-nās, ilāhin-nās, min sharril-waswāsil-khannās, alladhī yuwaswisu fī ṣudūrin-nās, minal-jinnati wan-nās.",
    translation:
      'Say, "I seek refuge in the Lord of mankind, the Sovereign of mankind, the God of mankind, from the evil of the retreating whisperer, who whispers into the breasts of mankind, from among the jinn and mankind."',
    sourceCollection: 'The Quran',
    referenceNumber: '114:1–6',
    sourceUrl: 'https://quran.com/114',
    quranReference: 'Surah An-Nas 114:1–6',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'One of the two Surahs of refuge (Al-Mu‘awwidhatayn) cited in Sahih Muslim 814a.',
  },

  // 6b. Protection from Sihr (Magic)
  {
    id: 'prot-sihr-falaq-knots',
    category: 'protection',
    subcategory: 'protection-sihr',
    title: 'Refuge from Those Who Blow in Knots (Surah Al-Falaq)',
    arabic:
      'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration:
      "Qul a'ūdhu birabbil-falaq, min sharri mā khalaq, wa min sharri ghāsiqin idhā waqab, wa min sharrin-naffāthāti fil-'uqad, wa min sharri ḥāsidin idhā ḥasad.",
    translation:
      'Say, "I seek refuge in the Lord of daybreak, from the evil of that which He created, and from the evil of darkness when it settles, and from the evil of the blowers in knots, and from the evil of an envier when he envies."',
    sourceCollection: 'The Quran',
    referenceNumber: '113:1–5',
    sourceUrl: 'https://quran.com/113',
    quranReference: 'Surah Al-Falaq 113:1–5',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Explicitly seeks refuge from practitioners of magic who blow upon knots (113:4).',
  },
  {
    id: 'prot-sihr-muawwidhat',
    category: 'protection',
    subcategory: 'protection-sihr',
    title: 'Prophetic Recitation of Al-Mu‘awwidhat for Protection',
    arabic:
      'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ\n\nقُلْ أَعُوذُ بِرَبِّ النَّاسِ ۝ مَلِكِ النَّاسِ ۝ إِلَٰهِ النَّاسِ ۝ مِن شَرِّ الْوَسْوَاسِ الْخَنَّاسِ ۝ الَّذِي يُوَسْوِسُ فِي صُدُورِ النَّاسِ ۝ مِنَ الْجِنَّةِ وَالنَّاسِ',
    transliteration:
      "Qul a'ūdhu birabbil-falaq, min sharri mā khalaq, wa min sharri ghāsiqin idhā waqab, wa min sharrin-naffāthāti fil-'uqad, wa min sharri ḥāsidin idhā ḥasad. — Qul a'ūdhu birabbin-nās, malikin-nās, ilāhin-nās, min sharril-waswāsil-khannās, alladhī yuwaswisu fī ṣudūrin-nās, minal-jinnati wan-nās.",
    translation:
      'Surah Al-Falaq and Surah An-Nas — seeking complete refuge in Allah from the blowers in knots, envy, and hidden whisperings.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2192',
    sourceUrl: 'https://sunnah.com/muslim:2192',
    quranReference: 'Surahs 113 & 114',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Aishah (RA) reported that whenever the Prophet (ﷺ) felt unwell or sought protection, he recited Al-Mu‘awwidhat and blew over himself (also Sahih al-Bukhari 5016).',
  },

  // 6c. Protection from Shaytan
  {
    id: 'prot-shaytan-hamazat',
    category: 'protection',
    subcategory: 'protection-shaytan',
    title: 'Seeking Refuge from the Suggestions of Devils',
    arabic: 'رَّبِّ أَعُوذُ بِكَ مِنْ هَمَزَاتِ الشَّيَاطِينِ ۝ وَأَعُوذُ بِكَ رَبِّ أَن يَحْضُرُونِ',
    transliteration: "Rabbi a'ūdhu bika min hamazātish-shayāṭīn, wa a'ūdhu bika Rabbi an yaḥḍurūn.",
    translation:
      'My Lord, I seek refuge in You from the incitements of the devils, and I seek refuge in You, my Lord, lest they be present with me.',
    sourceCollection: 'The Quran',
    referenceNumber: '23:97–98',
    sourceUrl: 'https://quran.com/23/97-98',
    quranReference: 'Surah Al-Mu’minun 23:97–98',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication directly commanding believers to seek refuge from Shaytan’s whisperings.',
  },
  {
    id: 'prot-shaytan-istiaadhah',
    category: 'protection',
    subcategory: 'protection-shaytan',
    title: 'Seeking Refuge from the Accursed Shaytan',
    arabic: 'أَعُوذُ بِاللَّهِ مِنَ الشَّيْطَانِ الرَّجِيمِ',
    transliteration: "A'ūdhu billāhi minash-Shayṭānir-rajīm.",
    translation: 'I seek refuge in Allah from Shaytan, the accursed.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3282',
    sourceUrl: 'https://sunnah.com/bukhari:3282',
    quranReference: 'Surah An-Nahl 16:98',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Recited when experiencing anger, evil whisperings, or before reciting the Quran (also Sahih Muslim 2610).',
  },
  {
    id: 'prot-shaytan-tahlil-100',
    category: 'protection',
    subcategory: 'protection-shaytan',
    title: 'Daily Shield Against Shaytan (100 Times)',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration:
      "Lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr.",
    translation:
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and all praise, and He is Omnipotent over all things.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3293',
    sourceUrl: 'https://sunnah.com/bukhari:3293',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Narrated specifically as 100 times in a day, providing protection from Shaytan that day until evening (also Sahih Muslim 2691).',
  },
  {
    id: 'prot-shaytan-ayat-kursi',
    category: 'protection',
    subcategory: 'protection-shaytan',
    title: 'Ayat al-Kursi (Guard Against Shaytan at Night)',
    arabic:
      'اللَّهُ لَا إِلَٰهَ إِلَّا هُوَ الْحَيُّ الْقَيُّومُ ۚ لَا تَأْخُذُهُ سِنَةٌ وَلَا نَوْمٌ ۚ لَّهُ مَا فِي السَّمَاوَاتِ وَمَا فِي الْأَرْضِ ۗ مَن ذَا الَّذِي يَشْفَعُ عِندَهُ إِلَّا بِإِذْنِهِ ۚ يَعْلَمُ مَا بَيْنَ أَيْدِيهِمْ وَمَا خَلْفَهُمْ ۖ وَلَا يُحِيطُونَ بِشَيْءٍ مِّنْ عِلْمِهِ إِلَّا بِمَا شَاءَ ۚ وَسِعَ كُرْسِيُّهُ السَّمَاوَاتِ وَالْأَرْضَ ۖ وَلَا يَئُودُهُ حِفْظُهُمَا ۚ وَهُوَ الْعَلِيُّ الْعَظِيمُ',
    transliteration:
      "Allāhu lā ilāha illā Huwal-Ḥayyul-Qayyūm, lā ta'khudhuhu sinatun wa lā nawm, lahu mā fis-samāwāti wa mā fil-arḍ, man dhal-ladhī yashfa'u 'indahu illā bi-idhnih, ya'lamu mā bayna aydīhim wa mā khalfahum, wa lā yuḥīṭūna bishay'in min 'ilmihi illā bimā shā', wasi'a Kursiyyuhus-samāwāti wal-arḍ, wa lā ya'ūduhu ḥifẓuhumā, wa Huwal-'Aliyyul-'Aẓīm.",
    translation:
      'Allah — there is no deity except Him, the Ever-Living, the Sustainer of all existence...',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '2311',
    sourceUrl: 'https://sunnah.com/bukhari:2311',
    quranReference: 'Surah Al-Baqarah 2:255',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: true,
    contextNote: 'Narrated in Sahih al-Bukhari 2311 that reciting it upon going to bed appoints a guardian from Allah and no devil approaches until morning.',
  },

  // 6d. Protection from Harm & Calamities
  {
    id: 'prot-harm-calamity',
    category: 'protection',
    subcategory: 'protection-harm',
    title: 'Refuge from Severe Calamity & Evil Decree',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ جَهْدِ الْبَلَاءِ، وَدَرَكِ الشَّقَاءِ، وَسُوءِ الْقَضَاءِ، وَشَمَاتَةِ الْأَعْدَاءِ',
    transliteration:
      "Allāhumma innī a'ūdhu bika min jahdil-balā'i, wa darakish-shaqā'i, wa sū'il-qaḍā'i, wa shamātatil-a'dā'.",
    translation:
      'O Allah, I seek refuge in You from the hardship of calamity, from being overtaken by misery, from an evil decree, and from the malicious joy of enemies.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6347',
    sourceUrl: 'https://sunnah.com/bukhari:6347',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Also recorded in Sahih Muslim 2707.',
  },
  {
    id: 'prot-harm-blessings',
    category: 'protection',
    subcategory: 'protection-harm',
    title: 'Refuge from Loss of Blessings & Sudden Punishment',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ زَوَالِ نِعْمَتِكَ، وَتَحَوُّلِ عَافِيَتِكَ، وَفُجَاءَةِ نِقْمَتِكَ، وَجَمِيعِ سَخَطِكَ',
    transliteration:
      "Allāhumma innī a'ūdhu bika min zawāli ni'matika, wa taḥawwuli 'āfiyatika, wa fujā'ati niqmatika, wa jamī'i sakhaṭik.",
    translation:
      'O Allah, I seek refuge in You from the withdrawal of Your blessing, the change of Your protection and well-being, Your sudden wrath, and all of Your displeasure.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2739',
    sourceUrl: 'https://sunnah.com/muslim:2739',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Abdullah ibn Umar (RA) from the Prophet (ﷺ).',
  },
  {
    id: 'prot-harm-worry-debt',
    category: 'protection',
    subcategory: 'protection-harm',
    title: 'Refuge from Worry, Grief, Incapacity & Debt',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنَ الْهَمِّ وَالْحَزَنِ، وَالْعَجْزِ وَالْكَسَلِ، وَالْجُبْنِ وَالْبُخْلِ، وَضَلَعِ الدَّيْنِ، وَغَلَبَةِ الرِّجَالِ',
    transliteration:
      "Allāhumma innī a'ūdhu bika minal-hammi wal-ḥazani, wal-'ajzi wal-kasali, wal-jubni wal-bukhli, wa ḍala'id-dayni, wa ghalabatir-rijāl.",
    translation:
      'O Allah, I seek refuge in You from worry and grief, from incapacity and laziness, from cowardice and miserliness, from the burden of debt, and from being overpowered by men.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6369',
    sourceUrl: 'https://sunnah.com/bukhari:6369',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Anas ibn Malik (RA) as a frequent supplication of the Prophet (ﷺ).',
  },

  // 6e. Protection from the Evil Eye
  {
    id: 'prot-evil-eye-ruqyah',
    category: 'protection',
    subcategory: 'protection-evil-eye',
    title: 'Prophetic Refuge from Every Devil, Pest & Evil Eye',
    arabic:
      'أَعُوذُ بِكَلِمَاتِ اللَّهِ التَّامَّةِ، مِنْ كُلِّ شَيْطَانٍ وَهَامَّةٍ، وَمِنْ كُلِّ عَيْنٍ لَامَّةٍ',
    transliteration:
      "A'ūdhu bikalimātillāhit-tāmmati, min kulli shayṭānin wa hāmmah, wa min kulli 'aynin lāmmah.",
    translation:
      'I seek refuge in the Perfect Words of Allah from every devil and every poisonous pest, and from every harmful, envious eye.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3371',
    sourceUrl: 'https://sunnah.com/bukhari:3371',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Used by Prophet Ibrahim (AS) for Isma‘il & Ishaq and by Prophet Muhammad (ﷺ) for Al-Hasan & Al-Husayn (using "U‘idhukuma" when reciting over two children, or "U‘idhuka/U‘idhuki" for one).',
  },
  {
    id: 'prot-evil-eye-hasid',
    category: 'protection',
    subcategory: 'protection-evil-eye',
    title: 'Seeking Refuge from the Envier When He Envies',
    arabic:
      'قُلْ أَعُوذُ بِرَبِّ الْفَلَقِ ۝ مِن شَرِّ مَا خَلَقَ ۝ وَمِن شَرِّ غَاسِقٍ إِذَا وَقَبَ ۝ وَمِن شَرِّ النَّفَّاثَاتِ فِي الْعُقَدِ ۝ وَمِن شَرِّ حَاسِدٍ إِذَا حَسَدَ',
    transliteration:
      "Qul a'ūdhu birabbil-falaq, min sharri mā khalaq, wa min sharri ghāsiqin idhā waqab, wa min sharrin-naffāthāti fil-'uqad, wa min sharri ḥāsidin idhā ḥasad.",
    translation:
      'Say, "I seek refuge in the Lord of daybreak... and from the evil of an envier when he envies."',
    sourceCollection: 'The Quran',
    referenceNumber: '113:1–5',
    sourceUrl: 'https://quran.com/113',
    quranReference: 'Surah Al-Falaq 113:1–5',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Directly seeks refuge in Allah from the harm of envy (hasad) in Ayah 5.',
  },

  // ========================
  // 7. RIZQ & PROVISION
  // ========================
  {
    id: 'rizq-huda-ghina',
    category: 'rizq',
    title: 'Asking for Guidance, Piety, Chastity & Self-Sufficiency',
    arabic: 'اللَّهُمَّ إِنِّي أَسْأَلُكَ الْهُدَى وَالتُّقَى وَالْعَفَافَ وَالْغِنَى',
    transliteration: "Allāhumma innī as'alukal-hudā wat-tuqā wal-'afāfa wal-ghinā.",
    translation: 'O Allah, I ask You for guidance, piety, chastity, and self-sufficiency.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2721',
    sourceUrl: 'https://sunnah.com/muslim:2721',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Abdullah ibn Mas‘ud (RA) from the Prophet (ﷺ).',
  },
  {
    id: 'rizq-five-petitions',
    category: 'rizq',
    title: 'Supplication for Forgiveness, Mercy, Guidance, Well-Being & Provision',
    arabic: 'اللَّهُمَّ اغْفِرْ لِي، وَارْحَمْنِي، وَاهْدِنِي، وَعَافِنِي، وَارْزُقْنِي',
    transliteration: "Allāhummaghfir lī, warḥamnī, wahdinī, wa 'āfinī, warzuqnī.",
    translation:
      'O Allah, forgive me, have mercy upon me, guide me, grant me well-being, and provide for me.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2697b',
    sourceUrl: 'https://sunnah.com/muslim:2697b',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Taught by the Prophet (ﷺ) as words combining the good of this world and the Hereafter (also Sahih Muslim 2697c).',
  },
  {
    id: 'rizq-musa-khayr',
    category: 'rizq',
    title: 'Supplication of Prophet Musa (AS) for Good Provision',
    arabic: 'رَبِّ إِنِّي لِمَا أَنزَلْتَ إِلَيَّ مِنْ خَيْرٍ فَقِيرٌ',
    transliteration: 'Rabbi innī limā anzalta ilayya min khayrin faqīr.',
    translation: 'My Lord, indeed I am, for whatever good You would send down to me, in need.',
    sourceCollection: 'The Quran',
    referenceNumber: '28:24',
    sourceUrl: 'https://quran.com/28/24',
    quranReference: 'Surah Al-Qasas 28:24',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of Prophet Musa (AS) expressing complete reliance upon Allah for provision and good.',
  },

  // ========================
  // 8. KNOWLEDGE & WISDOM
  // ========================
  {
    id: 'knowledge-rabbi-zidni',
    category: 'knowledge',
    title: 'Asking Allah to Increase Knowledge',
    arabic: 'رَّبِّ زِدْنِي عِلْمًا',
    transliteration: "Rabbi zidnī 'ilmā.",
    translation: 'My Lord, increase me in knowledge.',
    sourceCollection: 'The Quran',
    referenceNumber: '20:114',
    sourceUrl: 'https://quran.com/20/114',
    quranReference: 'Surah Ta-Ha 20:114',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication directly commanded in Surah Ta-Ha 20:114.',
  },
  {
    id: 'knowledge-refuge-useless',
    category: 'knowledge',
    title: 'Seeking Refuge from Knowledge That Does Not Benefit',
    arabic:
      'اللَّهُمَّ إِنِّي أَعُوذُ بِكَ مِنْ عِلْمٍ لَا يَنْفَعُ، وَمِنْ قَلْبٍ لَا يَخْشَعُ، وَمِنْ نَفْسٍ لَا تَشْبَعُ، وَمِنْ دَعْوَةٍ لَا يُسْتَجَابُ لَهَا',
    transliteration:
      "Allāhumma innī a'ūdhu bika min 'ilmin lā yanfa'u, wa min qalbin lā yakhsha'u, wa min nafsin lā tashba'u, wa min da'watin lā yustajābu lahā.",
    translation:
      'O Allah, I seek refuge in You from knowledge that does not benefit, from a heart that is not humble, from a soul that is never satisfied, and from a supplication that is not answered.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2722',
    sourceUrl: 'https://sunnah.com/muslim:2722',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Zayd ibn Arqam (RA) from the supplications of the Prophet (ﷺ).',
  },
  {
    id: 'knowledge-musa-clarity',
    category: 'knowledge',
    title: 'Asking for Ease, Openness of Heart & Clarity',
    arabic:
      'رَبِّ اشْرَحْ لِي صَدْرِي ۝ وَيَسِّرْ لِي أَمْرِي ۝ وَاحْلُلْ عُقْدَةً مِّن لِّسَانِي ۝ يَفْقَهُوا قَوْلِي',
    transliteration:
      "Rabbishraḥ lī ṣadrī, wa yassir lī amrī, waḥlul 'uqdatan min lisānī, yafqahū qawlī.",
    translation:
      'My Lord, expand for me my breast, and ease for me my task, and untie the knot from my tongue that they may understand my speech.',
    sourceCollection: 'The Quran',
    referenceNumber: '20:25–28',
    sourceUrl: 'https://quran.com/20/25-28',
    quranReference: 'Surah Ta-Ha 20:25–28',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of Prophet Musa (AS) for clarity of heart, ease, and understanding.',
  },

  // ========================
  // 9. STRENGTHENING IMAAN
  // ========================
  {
    id: 'imaan-turner-of-hearts',
    category: 'imaan',
    title: 'Turning Our Hearts Firmly to Allah’s Obedience',
    arabic: 'اللَّهُمَّ مُصَرِّفَ الْقُلُوبِ صَرِّفْ قُلُوبَنَا عَلَى طَاعَتِكَ',
    transliteration: "Allāhumma muṣarrifal-qulūbi ṣarrif qulūbanā 'alā ṭā'atik.",
    translation: 'O Allah, Turner of the hearts, direct our hearts to Your obedience.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2655',
    sourceUrl: 'https://sunnah.com/muslim:2655',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Abdullah ibn Amr ibn al-As (RA) from the Prophet (ﷺ).',
  },
  {
    id: 'imaan-steadfast-hearts',
    category: 'imaan',
    title: 'Asking Allah Not to Let Our Hearts Deviate',
    arabic:
      'رَبَّنَا لَا تُزِغْ قُلُوبَنَا بَعْدَ إِذْ هَدَيْتَنَا وَهَبْ لَنَا مِن لَّدُنكَ رَحْمَةً ۚ إِنَّكَ أَنتَ الْوَهَّابُ',
    transliteration:
      "Rabbanā lā tuzigh qulūbanā ba'da idh hadaytanā wa hab lanā min ladunka raḥmah, innaka Antal-Wahhāb.",
    translation:
      'Our Lord, let not our hearts deviate after You have guided us and grant us from Yourself mercy. Indeed, You are the Bestower.',
    sourceCollection: 'The Quran',
    referenceNumber: '3:8',
    sourceUrl: 'https://quran.com/3/8',
    quranReference: 'Surah Ali ‘Imran 3:8',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of those firmly grounded in knowledge asking for steadfast faith.',
  },
  {
    id: 'imaan-believers-call',
    category: 'imaan',
    title: 'Supplication of Believers for Firm Faith & Forgiveness',
    arabic:
      'رَّبَّنَا إِنَّنَا سَمِعْنَا مُنَادِيًا يُنَادِي لِلْإِيمَانِ أَنْ آمِنُوا بِرَبِّكُمْ فَآمَنَّا ۚ رَبَّنَا فَاغْفِرْ لَنَا ذُنُوبَنَا وَكَفِّرْ عَنَّا سَيِّئَاتِنَا وَتَوَفَّنَا مَعَ الْأَبْرَارِ',
    transliteration:
      "Rabbanā innanā sami'nā munādiyan yunādī lil-īmāni an āminū birabbikum fa-āmannā, Rabbanā faghfir lanā dhunūbanā wa kaffir 'annā sayyi'ātinā wa tawaffanā ma'al-abrār.",
    translation:
      'Our Lord, indeed we have heard a caller calling to faith, saying, "Believe in your Lord," and we have believed. Our Lord, so forgive us our sins and remove from us our misdeeds and cause us to die with the righteous.',
    sourceCollection: 'The Quran',
    referenceNumber: '3:193',
    sourceUrl: 'https://quran.com/3/193',
    quranReference: 'Surah Ali ‘Imran 3:193',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication affirming faith and asking for a righteous end.',
  },

  // ========================
  // 10. FORGIVENESS & REPENTANCE
  // ========================
  {
    id: 'forgiveness-abu-bakr',
    category: 'forgiveness',
    title: 'Supplication of Forgiveness Taught to Abu Bakr (RA)',
    arabic:
      'اللَّهُمَّ إِنِّي ظَلَمْتُ نَفْسِي ظُلْمًا كَثِيرًا، وَلَا يَغْفِرُ الذُّنُوبَ إِلَّا أَنْتَ، فَاغْفِرْ لِي مَغْفِرَةً مِنْ عِنْدِكَ، وَارْحَمْنِي، إِنَّكَ أَنْتَ الْغَفُورُ الرَّحِيمُ',
    transliteration:
      "Allāhumma innī ẓalamtu nafsī ẓulman kathīrā, wa lā yaghfirudh-dhunūba illā Anta, faghfir lī maghfiratan min 'indika, warḥamnī, innaka Antal-Ghafūrur-Raḥīm.",
    translation:
      'O Allah, I have greatly wronged myself, and none forgives sins except You. So grant me forgiveness from Yourself and have mercy upon me. Indeed, You are the Most Forgiving, the Most Merciful.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6326',
    sourceUrl: 'https://sunnah.com/bukhari:6326',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Taught by the Prophet (ﷺ) to Abu Bakr as-Siddiq (RA) to recite in his prayer (also Sahih Muslim 2705).',
  },
  {
    id: 'forgiveness-astaghfirullah-tawbah',
    category: 'forgiveness',
    title: 'Seeking Forgiveness & Turning in Repentance',
    arabic: 'أَسْتَغْفِرُ اللَّهَ وَأَتُوبُ إِلَيْهِ',
    transliteration: 'Astaghfirullāha wa atūbu ilayh.',
    translation: 'I seek the forgiveness of Allah and turn to Him in repentance.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6307',
    sourceUrl: 'https://sunnah.com/bukhari:6307',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'The Prophet (ﷺ) said he sought Allah’s forgiveness and repented more than 70 times a day (Sahih al-Bukhari 6307) and 100 times a day (Sahih Muslim 2702b). You may set a personal repetition goal in your routine.',
  },
  {
    id: 'forgiveness-adam',
    category: 'forgiveness',
    title: 'Supplication of Repentance (Surah Al-A‘raf)',
    arabic:
      'رَبَّنَا ظَلَمْنَا أَنفُسَنَا وَإِن لَّمْ تَغْفِرْ لَنَا وَتَرْحَمْنَا لَنَكُونَنَّ مِنَ الْخَاسِرِينَ',
    transliteration:
      'Rabbanā ẓalamnā anfusanā wa in lam taghfir lanā wa tarḥamnā lanakūnanna minal-khāsirīn.',
    translation:
      'Our Lord, we have wronged ourselves, and if You do not forgive us and have mercy upon us, we will surely be among the losers.',
    sourceCollection: 'The Quran',
    referenceNumber: '7:23',
    sourceUrl: 'https://quran.com/7/23',
    quranReference: 'Surah Al-A‘raf 7:23',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Words of repentance uttered by Adam and Hawwa (AS).',
  },
  {
    id: 'forgiveness-comprehensive',
    category: 'forgiveness',
    title: 'Comprehensive Prophetic Supplication for Forgiveness',
    arabic:
      'رَبِّ اغْفِرْ لِي خَطِيئَتِي وَجَهْلِي، وَإِسْرَافِي فِي أَمْرِي كُلِّهِ، وَمَا أَنْتَ أَعْلَمُ بِهِ مِنِّي، اللَّهُمَّ اغْفِرْ لِي خَطَايَايَ، وَعَمْدِي وَجَهْلِي وَهَزْلِي، وَكُلُّ ذَلِكَ عِنْدِي',
    transliteration:
      "Rabbighfir lī khaṭī'atī wa jahlī, wa isrāfī fī amrī kullihi, wa mā Anta a'lamu bihi minnī. Allāhummaghfir lī khaṭāyāya, wa 'amdī wa jahlī wa hazlī, wa kullu dhālika 'indī.",
    translation:
      'My Lord, forgive me my sin, my ignorance, my excess in all my affairs, and whatever You know better than I. O Allah, forgive my mistakes, what I did deliberately, in ignorance, and in jest — and all of that is with me.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6398',
    sourceUrl: 'https://sunnah.com/bukhari:6398',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Abu Musa al-Ash‘ari (RA); also recorded in Sahih Muslim 2719.',
  },

  // ========================
  // 11. GRATITUDE
  // ========================
  {
    id: 'gratitude-sulayman',
    category: 'gratitude',
    title: 'Asking Allah to Inspire Gratitude for His Favors',
    arabic:
      'رَبِّ أَوْزِعْنِي أَنْ أَشْكُرَ نِعْمَتَكَ الَّتِي أَنْعَمْتَ عَلَيَّ وَعَلَىٰ وَالِدَيَّ وَأَنْ أَعْمَلَ صَالِحًا تَرْضَاهُ وَأَدْخِلْنِي بِرَحْمَتِكَ فِي عِبَادِكَ الصَّالِحِينَ',
    transliteration:
      "Rabbi awzi'nī an ashkura ni'matakal-latī an'amta 'alayya wa 'alā wālidayya wa an a'mala ṣāliḥan tarḍāhu wa adkhilnī biraḥmatika fī 'ibādikaṣ-ṣāliḥīn.",
    translation:
      'My Lord, enable me to be grateful for Your favor which You have bestowed upon me and upon my parents and to do righteousness of which You approve. And admit me by Your mercy into the ranks of Your righteous servants.',
    sourceCollection: 'The Quran',
    referenceNumber: '27:19',
    sourceUrl: 'https://quran.com/27/19',
    quranReference: 'Surah An-Naml 27:19',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of Prophet Sulayman (AS) expressing gratitude for Allah’s blessings.',
  },
  {
    id: 'gratitude-alhamdulillah-food',
    category: 'gratitude',
    title: 'Praising Allah Upon Eating or Drinking',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh.',
    translation: 'All praise is due to Allah.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2734a',
    sourceUrl: 'https://sunnah.com/muslim:2734a',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Narrated by Anas ibn Malik (RA): Allah is pleased with His servant who eats a morsel or takes a drink and praises Him for it.',
  },
  {
    id: 'gratitude-alhamdulillah-scales',
    category: 'gratitude',
    title: 'Praise That Fills the Scale (Alhamdulillah)',
    arabic: 'الْحَمْدُ لِلَّهِ',
    transliteration: 'Al-ḥamdu lillāh.',
    translation: 'All praise is due to Allah.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '223',
    sourceUrl: 'https://sunnah.com/muslim:223',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Narrated by Abu Malik al-Ash‘ari (RA): "Al-hamdu lillah fills the scale."',
  },

  // ========================
  // 12. PATIENCE DURING HARDSHIP
  // ========================
  {
    id: 'patience-calamity-muslim',
    category: 'patience',
    title: 'Prophetic Words When Afflicted by Hardship or Loss',
    arabic:
      'إِنَّا لِلَّهِ وَإِنَّا إِلَيْهِ رَاجِعُونَ، اللَّهُمَّ أْجُرْنِي فِي مُصِيبَتِي وَأَخْلِفْ لِي خَيْرًا مِنْهَا',
    transliteration:
      "Innā lillāhi wa innā ilayhi rāji'ūn, Allāhumma'jurnī fī muṣībatī wa akhlif lī khayran minhā.",
    translation:
      'Indeed we belong to Allah, and indeed to Him we will return. O Allah, reward me in my affliction and replace it for me with something better.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '918b',
    sourceUrl: 'https://sunnah.com/muslim:918b',
    quranReference: 'Surah Al-Baqarah 2:156',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Umm Salamah (RA) from the Prophet (ﷺ) regarding what to say when struck by a calamity.',
  },
  {
    id: 'patience-pour-steadfastness',
    category: 'patience',
    title: 'Asking Allah to Pour Out Patience & Steadfastness',
    arabic:
      'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَثَبِّتْ أَقْدَامَنَا وَانصُرْنَا عَلَى الْقَوْمِ الْكَافِرِينَ',
    transliteration:
      "Rabbanā afrigh 'alaynā ṣabran wa thabbit aqdāmanā wanṣurnā 'alal-qawmil-kāfirīn.",
    translation:
      'Our Lord, pour upon us patience and plant firmly our feet and give us victory over the disbelieving people.',
    sourceCollection: 'The Quran',
    referenceNumber: '2:250',
    sourceUrl: 'https://quran.com/2/250',
    quranReference: 'Surah Al-Baqarah 2:250',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication for patience and firmness when facing overwhelming difficulty.',
  },
  {
    id: 'patience-die-muslims',
    category: 'patience',
    title: 'Asking for Patience & Steadfast Submission',
    arabic: 'رَبَّنَا أَفْرِغْ عَلَيْنَا صَبْرًا وَتَوَفَّنَا مُسْلِمِينَ',
    transliteration: "Rabbanā afrigh 'alaynā ṣabran wa tawaffanā muslimīn.",
    translation: 'Our Lord, pour upon us patience and let us die as Muslims (in submission to You).',
    sourceCollection: 'The Quran',
    referenceNumber: '7:126',
    sourceUrl: 'https://quran.com/7/126',
    quranReference: 'Surah Al-A‘raf 7:126',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication for perseverance in faith during severe trial.',
  },

  // ========================
  // 13. RELIEF FROM DISTRESS
  // ========================
  {
    id: 'distress-bukhari-6346',
    category: 'distress',
    title: 'Prophetic Supplication at Times of Distress',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ الْعَظِيمُ الْحَلِيمُ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ الْعَرْشِ الْعَظِيمِ، لَا إِلَهَ إِلَّا اللَّهُ رَبُّ السَّمَاوَاتِ وَرَبُّ الْأَرْضِ، وَرَبُّ الْعَرْشِ الْكَرِيمِ',
    transliteration:
      "Lā ilāha illallāhul-'Aẓīmul-Ḥalīm, lā ilāha illallāhu Rabbul-'Arshil-'Aẓīm, lā ilāha illallāhu Rabbus-samāwāti wa Rabbul-arḍi wa Rabbul-'Arshil-Karīm.",
    translation:
      'There is no deity worthy of worship except Allah, the Magnificent, the Forbearing. There is no deity except Allah, Lord of the Magnificent Throne. There is no deity except Allah, Lord of the heavens, Lord of the earth, and Lord of the Noble Throne.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6346',
    sourceUrl: 'https://sunnah.com/bukhari:6346',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Ibn Abbas (RA) as the supplication the Prophet (ﷺ) recited in times of distress (also Sahih Muslim 2730).',
  },
  {
    id: 'distress-yunus',
    category: 'distress',
    title: 'Supplication of Prophet Yunus (AS) in Distress',
    arabic: 'لَّا إِلَٰهَ إِلَّا أَنتَ سُبْحَانَكَ إِنِّي كُنتُ مِنَ الظَّالِمِينَ',
    transliteration: 'Lā ilāha illā Anta Subḥānaka innī kuntu minaẓ-ẓālimīn.',
    translation:
      'There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.',
    sourceCollection: 'The Quran',
    referenceNumber: '21:87',
    sourceUrl: 'https://quran.com/21/87',
    quranReference: 'Surah Al-Anbiya 21:87',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic call of Prophet Yunus (AS) from deep distress, followed by Allah’s response in 21:88.',
  },
  {
    id: 'distress-hasbunallah',
    category: 'distress',
    title: 'Sufficient for Us Is Allah (Hasbunallah)',
    arabic: 'حَسْبُنَا اللَّهُ وَنِعْمَ الْوَكِيلُ',
    transliteration: "Ḥasbunallāhu wa ni'mal-Wakīl.",
    translation: 'Sufficient for us is Allah, and He is the best Disposer of affairs.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '4563',
    sourceUrl: 'https://sunnah.com/bukhari:4563',
    quranReference: 'Surah Ali ‘Imran 3:173',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Ibn Abbas (RA) as spoken by Prophet Ibrahim (AS) and Prophet Muhammad (ﷺ) in moments of grave threat.',
  },

  // ========================
  // 14. HEALTH & WELL-BEING
  // ========================
  {
    id: 'health-rabban-nas',
    category: 'health',
    title: 'Prophetic Supplication for Healing',
    arabic:
      'أَذْهِبِ الْبَاسَ رَبَّ النَّاسِ، اشْفِ وَأَنْتَ الشَّافِي، لَا شِفَاءَ إِلَّا شِفَاؤُكَ، شِفَاءً لَا يُغَادِرُ سَقَمًا',
    transliteration:
      "Adhhibil-ba'sa Rabban-nās, ishfi wa Antash-Shāfī, lā shifā'a illā shifā'uka, shifā'an lā yughādiru saqamā.",
    translation:
      'Remove the harm, O Lord of mankind, and heal, for You are the Healer. There is no healing except Your healing — a healing that leaves behind no illness.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '5743',
    sourceUrl: 'https://sunnah.com/bukhari:5743',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Recited by the Prophet (ﷺ) when visiting or seeking healing for a sick person (also Sahih Muslim 2191).',
  },
  {
    id: 'health-pain-7x',
    category: 'health',
    title: 'Seeking Relief When Feeling Pain in the Body',
    arabic:
      'بِسْمِ اللَّهِ (٣) — أَعُوذُ بِاللَّهِ وَقُدْرَتِهِ مِنْ شَرِّ مَا أَجِدُ وَأُحَاذِرُ',
    transliteration:
      "Bismillāh (3×) — A'ūdhu billāhi wa qudratihi min sharri mā ajidu wa uḥādhir.",
    translation:
      'In the Name of Allah (3 times) — I seek refuge in Allah and His power from the evil of what I feel and what I fear.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2202',
    sourceUrl: 'https://sunnah.com/muslim:2202',
    prescribedCount: 7,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Place your hand on the area of pain, say Bismillah 3 times, then recite the refuge supplication 7 times.',
  },
  {
    id: 'health-ayyub',
    category: 'health',
    title: 'Supplication of Prophet Ayyub (AS) in Illness',
    arabic: 'أَنِّي مَسَّنِيَ الضُّرُّ وَأَنتَ أَرْحَمُ الرَّاحِمِينَ',
    transliteration: 'Annī massaniyaḍ-ḍurru wa Anta Arḥamur-Rāḥimīn.',
    translation:
      'Indeed, adversity has touched me, and You are the Most Merciful of the merciful.',
    sourceCollection: 'The Quran',
    referenceNumber: '21:83',
    sourceUrl: 'https://quran.com/21/83',
    quranReference: 'Surah Al-Anbiya 21:83',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication of Prophet Ayyub (AS) during prolonged illness.',
  },

  // ========================
  // 15. GUIDANCE
  // ========================
  {
    id: 'guidance-ihdini-saddidni',
    category: 'guidance',
    title: 'Asking for Straight Guidance & Uprightness',
    arabic: 'اللَّهُمَّ اهْدِنِي وَسَدِّدْنِي',
    transliteration: 'Allāhummahdinī wa saddidnī.',
    translation: 'O Allah, guide me and keep me upright on the right path.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2725',
    sourceUrl: 'https://sunnah.com/muslim:2725',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Taught by the Prophet (ﷺ) to Ali ibn Abi Talib (RA).',
  },
  {
    id: 'guidance-fatihah-path',
    category: 'guidance',
    title: 'Asking for the Straight Path (Surah Al-Fatihah)',
    arabic:
      'اهْدِنَا الصِّرَاطَ الْمُسْتَقِيمَ ۝ صِرَاطَ الَّذِينَ أَنْعَمْتَ عَلَيْهِمْ غَيْرِ الْمَغْضُوبِ عَلَيْهِمْ وَلَا الضَّالِّينَ',
    transliteration:
      "Ihdinaṣ-ṣirāṭal-mustaqīm, ṣirāṭal-ladhīna an'amta 'alayhim ghayril-maghḍūbi 'alayhim wa laḍ-ḍāllīn.",
    translation:
      'Guide us to the straight path — the path of those upon whom You have bestowed favor, not of those who have evoked Your anger or of those who are astray.',
    sourceCollection: 'The Quran',
    referenceNumber: '1:6–7',
    sourceUrl: 'https://quran.com/1/6-7',
    quranReference: 'Surah Al-Fatihah 1:6–7',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'The foundational Quranic supplication for guidance recited in every Salah.',
  },
  {
    id: 'guidance-kahf-rashada',
    category: 'guidance',
    title: 'Asking for Mercy & Right Guidance in Our Affairs',
    arabic: 'رَبَّنَا آتِنَا مِن لَّدُنكَ رَحْمَةً وَهَيِّئْ لَنَا مِنْ أَمْرِنَا رَشَدًا',
    transliteration: "Rabbanā ātinā min ladunka raḥmatan wa hayyi' lanā min amrinā rashadā.",
    translation:
      'Our Lord, grant us from Yourself mercy and prepare for us from our affair right guidance.',
    sourceCollection: 'The Quran',
    referenceNumber: '18:10',
    sourceUrl: 'https://quran.com/18/10',
    quranReference: 'Surah Al-Kahf 18:10',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of the Companions of the Cave asking Allah for mercy and right guidance.',
  },

  // ========================
  // 16. FAMILY & LOVED ONES
  // ========================
  {
    id: 'family-qurrata-ayun',
    category: 'family',
    title: 'Comfort of Eyes in Spouses & Offspring',
    arabic:
      'رَبَّنَا هَبْ لَنَا مِنْ أَزْوَاجِنَا وَذُرِّيَّاتِنَا قُرَّةَ أَعْيُنٍ وَاجْعَلْنَا لِلْمُتَّقِينَ إِمَامًا',
    transliteration:
      "Rabbanā hab lanā min azwājinā wa dhurriyyātinā qurrata a'yunin waj'alnā lil-muttaqīna imāmā.",
    translation:
      'Our Lord, grant us from among our wives and offspring comfort to our eyes and make us an example for the righteous.',
    sourceCollection: 'The Quran',
    referenceNumber: '25:74',
    sourceUrl: 'https://quran.com/25/74',
    quranReference: 'Surah Al-Furqan 25:74',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication of the servants of the Most Merciful for righteous family and offspring.',
  },
  {
    id: 'family-parents-mercy',
    category: 'family',
    title: 'Supplication of Mercy for Parents',
    arabic: 'رَّبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِي صَغِيرًا',
    transliteration: 'Rabbirḥamhumā kamā rabbayānī ṣaghīrā.',
    translation: 'My Lord, have mercy upon them as they brought me up when I was small.',
    sourceCollection: 'The Quran',
    referenceNumber: '17:24',
    sourceUrl: 'https://quran.com/17/24',
    quranReference: 'Surah Al-Isra 17:24',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Quranic supplication taught directly for honoring and praying for one’s parents.',
  },
  {
    id: 'family-ibrahim-salah',
    category: 'family',
    title: 'Establishing Salah for Oneself, Parents & Offspring',
    arabic:
      'رَبِّ اجْعَلْنِي مُقِيمَ الصَّلَاةِ وَمِن ذُرِّيَّتِي ۚ رَبَّنَا وَتَقَبَّلْ دُعَاءِ ۝ رَبَّنَا اغْفِرْ لِي وَلِوَالِدَيَّ وَلِلْمُؤْمِنِينَ يَوْمَ يَقُومُ الْحِسَابُ',
    transliteration:
      "Rabbij'alnī muqīmaṣ-ṣalāti wa min dhurriyyatī, Rabbanā wa taqabbal du'ā'. Rabbanaghfir lī wa liwālidayya wa lil-mu'minīna yawma yaqūmul-ḥisāb.",
    translation:
      'My Lord, make me an establisher of prayer, and from my descendants. Our Lord, and accept my supplication. Our Lord, forgive me and my parents and the believers the Day the account is established.',
    sourceCollection: 'The Quran',
    referenceNumber: '14:40–41',
    sourceUrl: 'https://quran.com/14/40-41',
    quranReference: 'Surah Ibrahim 14:40–41',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Supplication of Prophet Ibrahim (AS) for steadfastness in Salah and forgiveness for family and believers.',
  },

  // ========================
  // 17. GENERAL REMEMBRANCE OF ALLAH
  // ========================
  {
    id: 'general-tahlil-100',
    category: 'general',
    title: 'Daily Tahlil (100 Times)',
    arabic:
      'لَا إِلَهَ إِلَّا اللَّهُ وَحْدَهُ لَا شَرِيكَ لَهُ، لَهُ الْمُلْكُ وَلَهُ الْحَمْدُ وَهُوَ عَلَى كُلِّ شَيْءٍ قَدِيرٌ',
    transliteration:
      "Lā ilāha illallāhu waḥdahu lā sharīka lah, lahul-mulku wa lahul-ḥamdu wa Huwa 'alā kulli shay'in Qadīr.",
    translation:
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and all praise, and He is Omnipotent over all things.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3293',
    sourceUrl: 'https://sunnah.com/bukhari:3293',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Narrated specifically as 100 times in a day (also Sahih Muslim 2691).',
  },
  {
    id: 'general-subhanallah-100',
    category: 'general',
    title: 'Daily SubhanAllahi wa Bihamdihi (100 Times)',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ',
    transliteration: 'Subḥānallāhi wa biḥamdih.',
    translation: 'Glory be to Allah and praise be to Him.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6405',
    sourceUrl: 'https://sunnah.com/bukhari:6405',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
    hasPrescribedCount: true,
    contextNote: 'Narrated specifically as 100 times in a day.',
  },
  {
    id: 'general-two-beloved-phrases',
    category: 'general',
    title: 'Two Words Light on the Tongue, Heavy on the Scale',
    arabic: 'سُبْحَانَ اللَّهِ وَبِحَمْدِهِ، سُبْحَانَ اللَّهِ الْعَظِيمِ',
    transliteration: "Subḥānallāhi wa biḥamdihi, Subḥānallāhil-'Aẓīm.",
    translation: 'Glory be to Allah and praise be to Him; Glory be to Allah the Magnificent.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6682',
    sourceUrl: 'https://sunnah.com/bukhari:6682',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'No fixed repetition number prescribed in the narration (also Sahih al-Bukhari 6406).',
  },
  {
    id: 'general-hawqala',
    category: 'general',
    title: 'A Treasure from the Treasures of Paradise',
    arabic: 'لَا حَوْلَ وَلَا قُوَّةَ إِلَّا بِاللَّهِ',
    transliteration: 'Lā ḥawla wa lā quwwata illā billāh.',
    translation: 'There is neither might nor power except with Allah.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '4205',
    sourceUrl: 'https://sunnah.com/bukhari:4205',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Also recorded in Sahih al-Bukhari 6384 and Sahih Muslim 2704.',
  },
  {
    id: 'general-rabbana-atina',
    category: 'general',
    title: 'Comprehensive Prophetic Supplication (Rabbana Atina)',
    arabic: 'رَبَّنَا آتِنَا فِي الدُّنْيَا حَسَنَةً وَفِي الْآخِرَةِ حَسَنَةً وَقِنَا عَذَابَ النَّارِ',
    transliteration:
      "Rabbanā ātinā fid-dunyā ḥasanatan wa fil-ākhirati ḥasanatan wa qinā 'adhāban-nār.",
    translation:
      'Our Lord, grant us good in this world and good in the Hereafter, and protect us from the torment of the Fire.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '6389',
    sourceUrl: 'https://sunnah.com/bukhari:6389',
    quranReference: 'Surah Al-Baqarah 2:201',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Reported by Anas ibn Malik as the most frequent supplication of the Prophet (ﷺ).',
  },
  {
    id: 'general-four-beloved-words',
    category: 'general',
    title: 'Four Most Beloved Words of Remembrance',
    arabic: 'سُبْحَانَ اللَّهِ، وَالْحَمْدُ لِلَّهِ، وَلَا إِلَهَ إِلَّا اللَّهُ، وَاللَّهُ أَكْبَرُ',
    transliteration: 'Subḥānallāhi, wal-ḥamdu lillāhi, wa lā ilāha illallāhu, wallāhu Akbar.',
    translation:
      'Glory be to Allah, all praise is due to Allah, there is no deity except Allah, and Allah is the Greatest.',
    sourceCollection: 'Sahih Muslim',
    referenceNumber: '2695',
    sourceUrl: 'https://sunnah.com/muslim:2695',
    prescribedCount: 1,
    hasPrescribedMultiple: false,
    hasPrescribedCount: false,
    contextNote: 'Narrated by Abu Hurairah (RA) as dearer to the Prophet (ﷺ) than everything upon which the sun rises (also Sahih Muslim 2137).',
  },
];

export function getAdhkarByCategory(
  category: AdhkarCategory,
  subcategory?: AdhkarSubcategory | 'all'
): VerifiedAdhkarItem[] {
  return VERIFIED_ADHKAR.filter((item) => {
    if (item.category !== category) return false;
    if (subcategory && subcategory !== 'all') {
      return item.subcategory === subcategory;
    }
    return true;
  });
}

/**
 * Only returns categories that genuinely have at least one verified entry.
 */
export function getPopulatedAdhkarCategories(): AdhkarCategoryMeta[] {
  return ADHKAR_CATEGORIES.filter((cat) =>
    VERIFIED_ADHKAR.some((item) => item.category === cat.id)
  ).map((cat) => {
    if (!cat.subcategories) return cat;
    const populatedSubs = cat.subcategories.filter((sub) =>
      VERIFIED_ADHKAR.some(
        (item) => item.category === cat.id && item.subcategory === sub.id
      )
    );
    return { ...cat, subcategories: populatedSubs };
  });
}

export function getAdhkarById(id: string): VerifiedAdhkarItem | undefined {
  return VERIFIED_ADHKAR.find((item) => item.id === id);
}

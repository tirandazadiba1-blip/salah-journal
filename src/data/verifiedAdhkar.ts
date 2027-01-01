import type { AdhkarCategory, VerifiedAdhkarItem } from '../domain/types';

export interface AdhkarCategoryMeta {
  id: AdhkarCategory;
  title: string;
  subtitle: string;
}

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
    id: 'general',
    title: 'General Daily Dhikr',
    subtitle: 'Verified everyday remembrances and Prophetic supplications',
  },
];

/**
 * STRICT RELIGIOUS ACCURACY CATALOG:
 * Every single built-in item below is sourced EXCLUSIVELY from
 * Sahih al-Bukhari and Sahih Muslim (plus Quranic verses explicitly
 * authenticated inside Sahih al-Bukhari).
 * Repetition counts are strictly those supported by the cited narration.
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
    contextNote: 'Recited when awakening during the night.',
  },

  // ========================
  // 6. GENERAL DAILY DHIKR & SUPPLICATIONS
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
      'None has the right to be worshipped except Allah, Alone, without partner. To Him belongs sovereignty and praise, and He is Omnipotent over all things.',
    sourceCollection: 'Sahih al-Bukhari',
    referenceNumber: '3293',
    sourceUrl: 'https://sunnah.com/bukhari:3293',
    prescribedCount: 100,
    hasPrescribedMultiple: true,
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
    contextNote: 'Reported by Anas ibn Malik as the most frequent supplication of the Prophet (ﷺ).',
  },
];

export function getAdhkarByCategory(category: AdhkarCategory): VerifiedAdhkarItem[] {
  return VERIFIED_ADHKAR.filter((item) => item.category === category);
}

import React from 'react';
import type { AchievementId } from '../../domain/types';

interface StickerArtworkProps {
  id: AchievementId;
  unlocked: boolean;
  className?: string;
}

/**
 * 68 original die-cut digital journal sticker SVG illustrations.
 * Cozy flowers, butterflies, books, crescent moons, stars, lanterns,
 * garden plants, clouds, teacups, prayer mats, and botanical wreaths.
 */
export const StickerArtwork: React.FC<StickerArtworkProps> = ({
  id,
  unlocked,
  className = 'w-20 h-20',
}) => {
  const filterClass = unlocked
    ? 'drop-shadow-[0_3px_6px_rgba(0,0,0,0.09)]'
    : 'grayscale opacity-45';

  const renderGlyph = () => {
    switch (id) {
      // ========================
      // 1. DAILY SALAH (9)
      // ========================
      case 'salah-first':
        // Cozy woven prayer mat with tiny blossom
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7F1" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="31" y="25" width="34" height="46" rx="5" fill="#9BC39A" stroke="#4D734C" strokeWidth="2.2" />
            <path d="M36 64V40C36 33 48 29 48 29C48 29 60 33 60 40V64H36Z" fill="#EDF5EC" stroke="#4D734C" strokeWidth="1.8" />
            <circle cx="48" cy="46" r="5" fill="#F5D37A" stroke="#A67B2B" strokeWidth="1.6" />
            <path d="M34 71V75M42 71V75M54 71V75M62 71V75" stroke="#4D734C" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'peaceful-day':
        // Warm teacup with cozy steam & heart
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F7F1E8" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M30 46H62V57C62 66 55 72 46 72C37 72 30 66 30 57V46Z" fill="#F2DFC8" stroke="#7E5B45" strokeWidth="2.2" />
            <path d="M62 49H67C71 49 73 52 73 55C73 58 71 61 67 61H62" stroke="#7E5B45" strokeWidth="2.2" />
            <path d="M26 74H66" stroke="#7E5B45" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M41 38C39 33 43 30 41 26M51 37C49 32 53 29 51 25" stroke="#B68B6B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M43 56C43 54 45.5 53 46.5 55C47.5 53 50 54 50 56C50 59 46.5 61.5 46.5 61.5C46.5 61.5 43 59 43 56Z" fill="#D48494" />
          </>
        );
      case 'salah-10':
        // Split dawn sun & dusk crescent cloud
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F5F3FB" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="38" cy="40" r="11" fill="#F7D57E" stroke="#B5862F" strokeWidth="2" />
            <path d="M60 30C53 31 49 37 51 44C53 50 59 53 65 51C59 50 56 46 56 40C56 35 58 32 60 30Z" fill="#B5C7E8" stroke="#5B78A8" strokeWidth="1.8" />
            <path d="M25 65H71C74 65 76 62 76 59C76 56 73 54 70 54C69 49 63 47 59 50C56 46 49 47 47 52C42 50 37 53 36 57C31 57 25 60 25 65Z" fill="#FFFFFF" stroke="#9EB0CC" strokeWidth="1.8" />
          </>
        );
      case 'salah-50':
        // Delicate pink butterfly over botanical sprig
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF3F6" stroke="#FFFFFF" strokeWidth="5" />
            <ellipse cx="36" cy="41" rx="12" ry="10" fill="#F2B4C6" stroke="#A6556E" strokeWidth="2" transform="rotate(-18 36 41)" />
            <ellipse cx="60" cy="41" rx="12" ry="10" fill="#F2B4C6" stroke="#A6556E" strokeWidth="2" transform="rotate(18 60 41)" />
            <ellipse cx="38" cy="56" rx="9" ry="8" fill="#F8D2DD" stroke="#A6556E" strokeWidth="1.8" transform="rotate(18 38 56)" />
            <ellipse cx="58" cy="56" rx="9" ry="8" fill="#F8D2DD" stroke="#A6556E" strokeWidth="1.8" transform="rotate(-18 58 56)" />
            <rect x="46" y="34" width="4" height="28" rx="2" fill="#7D495A" />
            <path d="M47 34C44 28 40 27 38 28M49 34C52 28 56 27 58 28" stroke="#7D495A" strokeWidth="1.8" strokeLinecap="round" />
          </>
        );
      case 'salah-100':
        // Archway garden gate with blooming vines
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF6F0" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M30 70V44C30 33 38 26 48 26C58 26 66 33 66 44V70" fill="#FFFDF8" stroke="#537A52" strokeWidth="2.4" />
            <path d="M36 70V46C36 38 41 33 48 33C55 33 60 38 60 46V70" fill="#E3F0E4" stroke="#537A52" strokeWidth="1.6" />
            <circle cx="32" cy="36" r="4.5" fill="#F3B3C5" stroke="#A3556C" strokeWidth="1.5" />
            <circle cx="64" cy="36" r="4.5" fill="#F3B3C5" stroke="#A3556C" strokeWidth="1.5" />
            <circle cx="48" cy="24" r="5" fill="#F7D87E" stroke="#A87E2A" strokeWidth="1.5" />
          </>
        );
      case 'salah-250':
        // Peaceful daisy meadow under soft cloud
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7FB" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M20 62C34 55 62 55 76 62V72H20V62Z" fill="#A5CC9F" stroke="#4D754A" strokeWidth="1.8" />
            {[34, 48, 62].map((cx) => (
              <g key={cx}>
                <path d={`M${cx} 62V48`} stroke="#4D754A" strokeWidth="2" strokeLinecap="round" />
                <circle cx={cx} cy="44" r="6" fill="#FFFFFF" stroke="#85A385" strokeWidth="1.6" />
                <circle cx={cx} cy="44" r="2.6" fill="#F5CE6C" />
              </g>
            ))}
            <path d="M34 31H58C61 31 63 29 63 27C63 25 61 23 58 23C57 20 53 19 50 21C48 19 44 20 43 23C40 23 34 26 34 31Z" fill="#FFFFFF" stroke="#9AB4D2" strokeWidth="1.5" />
          </>
        );
      case 'salah-500':
        // Five soft glowing sanctuary domes & pillars
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FAF4EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M24 66H72" stroke="#8C6440" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M32 66V47C32 39 40 32 48 28C56 32 64 39 64 47V66" fill="#F2D7AE" stroke="#8C6440" strokeWidth="2.2" />
            <path d="M48 21V28" stroke="#8C6440" strokeWidth="2" strokeLinecap="round" />
            <circle cx="48" cy="20" r="2.5" fill="#E8B752" />
            <path d="M41 66V52C41 48 44 45 48 45C52 45 55 48 55 52V66" fill="#FFFDF8" stroke="#8C6440" strokeWidth="1.8" />
          </>
        );
      case 'salah-1000':
        // Starlit chandelier lantern with golden rays
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF6E5" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 18V27" stroke="#9E7128" strokeWidth="2.2" />
            <path d="M36 28H60L64 37H32L36 28Z" fill="#E8BB5A" stroke="#8C601D" strokeWidth="2" />
            <rect x="35" y="37" width="26" height="27" rx="6" fill="#FFF6D2" stroke="#8C601D" strokeWidth="2.2" />
            <path d="M48 43L51 49L57 51L51 53L48 59L45 53L39 51L45 49L48 43Z" fill="#F0AA3E" />
            <path d="M38 64H58L54 71H42L38 64Z" fill="#E8BB5A" stroke="#8C601D" strokeWidth="2" />
          </>
        );
      case 'salah-fajr-30':
        // Soft dawn lantern glowing over pastel rose clouds
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF4F0" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="44" r="16" fill="#FDE0B6" opacity="0.7" />
            <path d="M48 22V28" stroke="#9B6644" strokeWidth="2" />
            <rect x="40" y="28" width="16" height="24" rx="5" fill="#FFF6D8" stroke="#9B6644" strokeWidth="2" />
            <circle cx="48" cy="40" r="4" fill="#F3A752" />
            <path d="M24 66H72C75 66 76 62 72 60C69 55 62 54 58 58C54 53 45 53 42 58C37 55 29 57 27 61C24 62 22 66 24 66Z" fill="#F6C8D4" stroke="#B56F82" strokeWidth="1.6" />
          </>
        );

      // ========================
      // 2. QAZA JOURNEY (13)
      // ========================
      case 'first-step':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M34 62H62L59 74H37L34 62Z" fill="#D59E7A" stroke="#7A523B" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M31 58H65V63H31V58Z" fill="#E3B391" stroke="#7A523B" strokeWidth="2" />
            <path d="M48 58V38" stroke="#4D7A52" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M48 45C39 45 33 38 35 31C42 31 48 37 48 45Z" fill="#8CC084" stroke="#4D7A52" strokeWidth="2" />
            <path d="M48 41C57 41 63 34 61 27C54 27 48 33 48 41Z" fill="#A7D49B" stroke="#4D7A52" strokeWidth="2" />
          </>
        );
      case 'little-bloom':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF2F5" stroke="#FFFFFF" strokeWidth="5" />
            <g transform="translate(48 48)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse key={deg} cx="0" cy="-15" rx="9" ry="13" fill="#F3AFC2" stroke="#B4627B" strokeWidth="2" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="8" fill="#F8D47C" stroke="#B47C3C" strokeWidth="2" />
            </g>
          </>
        );
      case 'qaza-25':
        // Tender sapling tree in sunlit planter
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0F7EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 68V42" stroke="#6B4C35" strokeWidth="3.2" strokeLinecap="round" />
            <circle cx="48" cy="36" r="14" fill="#99C794" stroke="#4B7449" strokeWidth="2" />
            <circle cx="38" cy="42" r="9" fill="#B2D8AC" stroke="#4B7449" strokeWidth="1.8" />
            <circle cx="58" cy="42" r="9" fill="#B2D8AC" stroke="#4B7449" strokeWidth="1.8" />
            <path d="M32 68H64" stroke="#6B4C35" strokeWidth="2.4" strokeLinecap="round" />
          </>
        );
      case 'growing-faith':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF5EC" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M26 36C34 33 42 35 48 40C54 35 62 33 70 36V64C62 61 54 63 48 67C42 63 34 61 26 64V36Z" fill="#FFFDF8" stroke="#5A7A58" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M48 40V67" stroke="#5A7A58" strokeWidth="2" />
            <path d="M32 45H43M32 52H42M54 45H64M54 52H63" stroke="#9BB696" strokeWidth="2" strokeLinecap="round" />
            <path d="M48 25C44 29 44 33 48 35C52 33 52 29 48 25Z" fill="#89B582" stroke="#4D704B" strokeWidth="1.8" />
          </>
        );
      case 'shining-star':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF5FC" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 21L55 37L73 39L59 50L63 68L48 59L33 68L37 50L23 39L41 37L48 21Z" fill="#F8D878" stroke="#B58932" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="30" cy="27" r="3" fill="#9BBCE0" />
            <circle cx="69" cy="66" r="2.5" fill="#9BBCE0" />
          </>
        );
      case 'qaza-250':
        // Floral blossom arch
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF4F8" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M27 68V45C27 33 36 25 48 25C60 25 69 33 69 45V68" fill="none" stroke="#5F865C" strokeWidth="3.5" strokeLinecap="round" />
            {[
              [28, 46],
              [34, 32],
              [48, 25],
              [62, 32],
              [68, 46],
            ].map(([cx, cy]) => (
              <circle key={`${cx}-${cy}`} cx={cx} cy={cy} r="5.5" fill="#F3B2C5" stroke="#A6556E" strokeWidth="1.6" />
            ))}
            <circle cx="48" cy="52" r="7" fill="#F7DA82" stroke="#AD822D" strokeWidth="1.8" />
          </>
        );
      case 'flourishing-garden':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F4F6EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 73V40M48 73L35 44M48 73L61 44" stroke="#5B8258" strokeWidth="2.4" strokeLinecap="round" />
            <circle cx="35" cy="40" r="8" fill="#F2B5C4" stroke="#B0667A" strokeWidth="2" />
            <circle cx="61" cy="40" r="8" fill="#B5CCE8" stroke="#5D7EA8" strokeWidth="2" />
            <circle cx="48" cy="33" r="9.5" fill="#F7D982" stroke="#B58D3B" strokeWidth="2" />
            <path d="M38 62H58L53 75H43L38 62Z" fill="#E9D6BE" stroke="#8C6B4F" strokeWidth="2" strokeLinejoin="round" />
          </>
        );
      case 'full-bloom':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF3F7" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 26C56 36 56 52 48 62C40 52 40 36 48 26Z" fill="#E892AE" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M48 62C36 58 26 48 28 36C38 38 45 48 48 62Z" fill="#F3B8CA" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M48 62C60 58 70 48 68 36C58 38 51 48 48 62Z" fill="#F3B8CA" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M30 65C40 69 56 69 66 65" stroke="#6B9469" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      case 'qaza-2500':
        // Starlit orchard tree with golden fruits & crescent
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF3FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 70V46" stroke="#7A573E" strokeWidth="3.5" strokeLinecap="round" />
            <circle cx="48" cy="39" r="16" fill="#7EA97B" stroke="#456B43" strokeWidth="2" />
            <circle cx="41" cy="35" r="3" fill="#F8D878" />
            <circle cx="55" cy="37" r="3" fill="#F8D878" />
            <circle cx="48" cy="45" r="3" fill="#F8D878" />
            <path d="M64 23L66 27L70 28L66 29L64 33L62 29L58 28L62 27L64 23Z" fill="#F4CC69" />
          </>
        );
      case 'golden-journey':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FBF5E6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 20V26" stroke="#A67A34" strokeWidth="2.4" strokeLinecap="round" />
            <path d="M39 28H57L61 36H35L39 28Z" fill="#E6B95E" stroke="#9A6E29" strokeWidth="2" strokeLinejoin="round" />
            <rect x="37" y="36" width="22" height="28" rx="4" fill="#FFF3C4" stroke="#9A6E29" strokeWidth="2.2" />
            <path d="M48 42C44 47 44 53 48 57C52 53 52 47 48 42Z" fill="#F2AE4B" />
            <path d="M35 64H61L57 71H39L35 64Z" fill="#E6B95E" stroke="#9A6E29" strokeWidth="2" strokeLinejoin="round" />
          </>
        );
      case 'completed-chapter':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F5F0EC" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="30" y="26" width="36" height="44" rx="5" fill="#D5B99E" stroke="#785740" strokeWidth="2.2" />
            <path d="M37 26V70" stroke="#785740" strokeWidth="2" />
            <path d="M51 26V48L56 44L61 48V26" fill="#D8849A" stroke="#8C485B" strokeWidth="1.8" strokeLinejoin="round" />
            <rect x="42" y="54" width="18" height="6" rx="2" fill="#FFFDF9" />
          </>
        );
      case 'year-of-progress':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F6EE" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="24" fill="none" stroke="#6E946B" strokeWidth="2.2" strokeDasharray="4 4" />
            <circle cx="48" cy="48" r="13" fill="#F6D57C" stroke="#B68B35" strokeWidth="2.2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse key={deg} cx="48" cy="23" rx="4.5" ry="7" fill="#9BC296" stroke="#52754F" strokeWidth="1.5" transform={`rotate(${deg} 48 48)`} />
            ))}
          </>
        );
      case 'journey-complete':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF7E6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M25 60L30 36L42 46L48 28L54 46L66 36L71 60H25Z" fill="#F7D472" stroke="#A57724" strokeWidth="2.3" strokeLinejoin="round" />
            <rect x="25" y="60" width="46" height="8" rx="3" fill="#E8B84E" stroke="#A57724" strokeWidth="2" />
            <circle cx="48" cy="26" r="3" fill="#E2879D" stroke="#A57724" strokeWidth="1.5" />
            <circle cx="30" cy="34" r="2.6" fill="#90B88D" stroke="#A57724" strokeWidth="1.4" />
            <circle cx="66" cy="34" r="2.6" fill="#8FB5DC" stroke="#A57724" strokeWidth="1.4" />
          </>
        );

      // ========================
      // 3. ADHKAR & DHIKR (11)
      // ========================
      case 'first-adhkar':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7F4" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="46" r="18" fill="none" stroke="#6B947C" strokeWidth="2.2" strokeDasharray="1 7" strokeLinecap="round" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <circle key={deg} cx="48" cy="28" r="4" fill="#A8CEB4" stroke="#4D745B" strokeWidth="1.6" transform={`rotate(${deg} 48 46)`} />
            ))}
            <path d="M48 64V74M44 71L48 75L52 71" stroke="#C9966B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'adhkar-routine-builder':
        // Ribboned personal Dua notebook with lavender sprig
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F4F1FA" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="29" y="26" width="38" height="44" rx="6" fill="#C9BCE6" stroke="#695896" strokeWidth="2.2" />
            <rect x="35" y="34" width="26" height="10" rx="3" fill="#FFFDF9" stroke="#695896" strokeWidth="1.5" />
            <path d="M40 52H56M40 58H52" stroke="#FFFDF9" strokeWidth="2.2" strokeLinecap="round" />
            <circle cx="62" cy="28" r="5" fill="#F6D57C" stroke="#A37A29" strokeWidth="1.5" />
          </>
        );
      case 'morning-light':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF8EB" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="52" r="14" fill="#F9D57A" stroke="#C18D35" strokeWidth="2.2" />
            <path d="M48 26V32M31 35L35 39M65 35L61 39M24 52H30M66 52H72" stroke="#D5A044" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M22 64C32 56 44 56 54 62C61 66 68 62 74 60V72H22V64Z" fill="#9BC297" stroke="#537850" strokeWidth="1.8" />
          </>
        );
      case 'evening-peace':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0EEF9" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M54 27C43 29 36 39 38 50C40 60 50 67 61 64C52 62 47 54 47 45C47 37 50 31 54 27Z" fill="#B5A6DF" stroke="#685A99" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M62 34L64 38L68 40L64 42L62 46L60 42L56 40L60 38L62 34Z" fill="#F4CF74" />
            <circle cx="33" cy="36" r="2.2" fill="#8B7EB8" />
          </>
        );
      case 'adhkar-after-salah':
        // Serene sage leaf & glistening pearl beads
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF6F1" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M28 62C33 44 48 30 67 28C65 47 52 62 34 66L28 62Z" fill="#9FC79C" stroke="#4D754C" strokeWidth="2.2" />
            <path d="M31 63L60 34" stroke="#4D754C" strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="34" cy="34" r="4.5" fill="#F7D982" stroke="#A67D2C" strokeWidth="1.5" />
            <circle cx="62" cy="62" r="4" fill="#F3B5C6" stroke="#A6556E" strokeWidth="1.5" />
          </>
        );
      case 'adhkar-before-sleep':
        // Fluffy cloud pillow with sleeping crescent moon & stars
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF3FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M51 24C42 26 37 33 39 41C41 48 48 53 56 51C49 49 46 44 46 37C46 31 48 27 51 24Z" fill="#F7D87C" stroke="#A67C29" strokeWidth="1.8" />
            <path d="M26 66H70C74 66 76 62 74 59C72 56 68 55 66 56C64 51 58 49 53 52C49 48 42 49 40 54C35 53 31 56 30 60C26 60 24 64 26 66Z" fill="#FFFFFF" stroke="#8CA8CB" strokeWidth="2" />
            <circle cx="64" cy="34" r="2.2" fill="#96B2D9" />
            <circle cx="33" cy="32" r="2" fill="#F4CF74" />
          </>
        );
      case 'dhikr-50':
        // Pastel lavender sprigs tied with ribbon
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F6F2FB" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 72V30M48 72L36 36M48 72L60 36" stroke="#62855E" strokeWidth="2.2" strokeLinecap="round" />
            {[30, 38, 46].map((y) => (
              <React.Fragment key={y}>
                <circle cx="48" cy={y} r="3.5" fill="#B9A5E2" stroke="#6D5899" strokeWidth="1.3" />
                <circle cx="37" cy={y + 6} r="3" fill="#CAB9EC" stroke="#6D5899" strokeWidth="1.2" />
                <circle cx="59" cy={y + 6} r="3" fill="#CAB9EC" stroke="#6D5899" strokeWidth="1.2" />
              </React.Fragment>
            ))}
            <path d="M41 62H55" stroke="#E5A2B4" strokeWidth="3.5" strokeLinecap="round" />
          </>
        );
      case 'dhikr-100':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF3F5" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 72V48" stroke="#567D54" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M36 44C36 33 44 26 48 26C52 26 60 33 60 44C60 53 54 58 48 58C42 58 36 53 36 44Z" fill="#EFA8BC" stroke="#AD5E76" strokeWidth="2.2" />
            <path d="M48 64C40 63 34 57 34 52C40 53 45 58 48 64Z" fill="#9BC297" stroke="#537850" strokeWidth="1.6" />
          </>
        );
      case 'dhikr-500':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF6FA" stroke="#FFFFFF" strokeWidth="5" />
            <ellipse cx="48" cy="44" rx="18" ry="15" fill="none" stroke="#648BB5" strokeWidth="4.5" strokeDasharray="3 5" strokeLinecap="round" />
            <circle cx="48" cy="60" r="4" fill="#E6B85C" stroke="#9B7228" strokeWidth="1.8" />
            <path d="M48 64V74M44 74L48 67L52 74" stroke="#648BB5" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'dhikr-1000':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF3F6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 68C48 68 27 55 27 40C27 32 33 27 39 27C43 27 46 29 48 33C50 29 53 27 57 27C63 27 69 32 69 40C69 55 48 68 48 68Z" fill="#E89CB4" stroke="#A6556E" strokeWidth="2.2" />
            <path d="M48 40L50 45L55 47L50 49L48 54L46 49L41 47L46 45L48 40Z" fill="#FFF8DC" />
          </>
        );
      case 'dhikr-5000':
        // Golden pearl tasbih wreath with starlight centerpiece
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF6E7" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="21" fill="none" stroke="#D7A74A" strokeWidth="4" strokeDasharray="2 6" strokeLinecap="round" />
            <path d="M48 33L52 44L63 48L52 52L48 63L44 52L33 48L44 44L48 33Z" fill="#F6D474" stroke="#9C7123" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        );

      // ========================
      // 4. QURAN READING (14)
      // ========================
      case 'quran-first-ayah':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F3F7F0" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M34 25H62V70L48 60L34 70V25Z" fill="#A5C49E" stroke="#4D734B" strokeWidth="2.2" strokeLinejoin="round" />
            <circle cx="48" cy="42" r="7" fill="#FFF9E3" stroke="#4D734B" strokeWidth="1.8" />
          </>
        );
      case 'first-quran':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F5F2EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M25 38C34 34 42 36 48 41C54 36 62 34 71 38V62C62 58 54 60 48 65C42 60 34 58 25 62V38Z" fill="#FFFDF8" stroke="#7A5741" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M48 41V65" stroke="#7A5741" strokeWidth="2" />
            <path d="M35 72L48 65L61 72" stroke="#B68A62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'quran-50-ayahs':
        // Blossom bookmark emerging from open pages
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FBF3F6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M26 42C34 39 42 40 48 45C54 40 62 39 70 42V66C62 63 54 64 48 68C42 64 34 63 26 66V42Z" fill="#FFFDF9" stroke="#9B566E" strokeWidth="2" />
            <path d="M48 45V68" stroke="#9B566E" strokeWidth="1.8" />
            <circle cx="48" cy="31" r="7" fill="#F2B1C5" stroke="#9B566E" strokeWidth="1.8" />
            <circle cx="48" cy="31" r="2.8" fill="#F8D97E" />
          </>
        );
      case 'quran-100-ayahs':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F1F6EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M54 27C43 29 36 39 39 50C42 60 52 65 62 61C53 60 47 53 47 44C47 36 50 30 54 27Z" fill="#F7D87C" stroke="#A47B2B" strokeWidth="2" />
            <path d="M29 61C34 55 41 53 48 56" stroke="#537A50" strokeWidth="2.2" strokeLinecap="round" />
            <ellipse cx="35" cy="54" rx="5" ry="3" fill="#92BD8A" stroke="#537A50" strokeWidth="1.5" transform="rotate(-25 35 54)" />
          </>
        );
      case 'quran-500-ayahs':
        // Butterfly resting on an open book
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF5FC" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M26 48C34 45 42 47 48 51C54 47 62 45 70 48V68C62 65 54 67 48 70C42 67 34 65 26 68V48Z" fill="#FFFFFF" stroke="#53779E" strokeWidth="2" />
            <ellipse cx="41" cy="34" rx="8" ry="6" fill="#A6C5E8" stroke="#4D6E94" strokeWidth="1.6" transform="rotate(-20 41 34)" />
            <ellipse cx="55" cy="34" rx="8" ry="6" fill="#A6C5E8" stroke="#4D6E94" strokeWidth="1.6" transform="rotate(20 55 34)" />
            <path d="M48 29V42" stroke="#4D6E94" strokeWidth="2.2" strokeLinecap="round" />
          </>
        );
      case 'quran-1000-ayahs':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FBF5E8" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M26 53C35 49 42 51 48 55C54 51 61 49 70 53V69C61 65 54 67 48 71C42 67 35 65 26 69V53Z" fill="#FFFDF8" stroke="#8C6239" strokeWidth="2" />
            <rect x="41" y="25" width="14" height="20" rx="4" fill="#FCE59B" stroke="#9C6F27" strokeWidth="2" />
            <circle cx="48" cy="35" r="3.5" fill="#E89E3C" />
          </>
        );
      case 'quran-3000-ayahs':
        // Hanging brass lantern over celestial clouds
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F0FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 19V27" stroke="#6E5D9C" strokeWidth="2.2" />
            <path d="M39 27H57L60 34H36L39 27Z" fill="#E6BE68" stroke="#7E5C21" strokeWidth="1.8" />
            <rect x="38" y="34" width="20" height="23" rx="5" fill="#FFF4C9" stroke="#7E5C21" strokeWidth="2" />
            <circle cx="48" cy="45" r="4.5" fill="#F0AA41" />
            <path d="M26 68H70C73 68 74 64 70 62C67 59 62 59 59 61C55 57 46 58 43 61C38 59 31 60 28 63C25 64 24 68 26 68Z" fill="#FFFFFF" stroke="#9789BF" strokeWidth="1.6" />
          </>
        );
      case 'quran-first-surah':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF4F7" stroke="#FFFFFF" strokeWidth="5" />
            <polygon points="48,22 55,33 68,35 60,46 64,59 52,58 48,70 44,58 32,59 36,46 28,35 41,33" fill="#F2B8C9" stroke="#A6556E" strokeWidth="2" strokeLinejoin="round" />
            <circle cx="48" cy="46" r="9" fill="#FFFDF9" stroke="#A6556E" strokeWidth="1.8" />
          </>
        );
      case 'quran-5-surahs':
        // Stack of five pastel-bound volumes
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F5F2EC" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="28" y="57" width="40" height="8" rx="3" fill="#9BC29A" stroke="#4D734C" strokeWidth="1.8" />
            <rect x="30" y="48" width="38" height="8" rx="3" fill="#F2B5C6" stroke="#9F536A" strokeWidth="1.8" />
            <rect x="28" y="39" width="40" height="8" rx="3" fill="#A9C6E4" stroke="#4E7196" strokeWidth="1.8" />
            <rect x="31" y="30" width="36" height="8" rx="3" fill="#F6D782" stroke="#9E7426" strokeWidth="1.8" />
            <circle cx="48" cy="24" r="3" fill="#D49532" />
          </>
        );
      case 'quran-first-juz':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF4FA" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="33" y="33" width="30" height="30" rx="3" fill="#A8C4E3" stroke="#4A6F99" strokeWidth="2" />
            <rect x="33" y="33" width="30" height="30" rx="3" fill="#C9DDF3" stroke="#4A6F99" strokeWidth="2" transform="rotate(45 48 48)" />
            <circle cx="48" cy="48" r="6" fill="#F8DC88" stroke="#9C7329" strokeWidth="1.6" />
          </>
        );
      case 'quran-1h':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FAF5EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M34 26H62M34 70H62" stroke="#8A633C" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M37 26C37 38 45 45 48 48C51 45 59 38 59 26H37Z" fill="#F7DC8C" stroke="#8A633C" strokeWidth="2" />
            <path d="M37 70C37 58 45 51 48 48C51 51 59 58 59 70H37Z" fill="#E8B95B" stroke="#8A633C" strokeWidth="2" />
          </>
        );
      case 'quran-10h':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF4FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M28 48C36 45 43 47 48 51C53 47 60 45 68 48V67C60 64 53 66 48 70C43 66 36 64 28 67V48Z" fill="#FFFFFF" stroke="#567BA3" strokeWidth="2.2" />
            <path d="M51 24C44 25 40 31 42 37C44 42 50 45 55 43C50 42 47 38 47 33C47 29 49 26 51 24Z" fill="#F5CE6E" stroke="#AD832B" strokeWidth="1.6" />
          </>
        );
      case 'quran-30h':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FCF6E6" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="31" y="27" width="34" height="42" rx="5" fill="#E5B95C" stroke="#8F6422" strokeWidth="2.2" />
            <rect x="37" y="34" width="22" height="28" rx="3" fill="#FFF8E2" stroke="#8F6422" strokeWidth="1.6" />
            <path d="M48 41L50 46L55 48L50 50L48 55L46 50L41 48L46 46L48 41Z" fill="#D59735" />
          </>
        );
      case 'quran-complete':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FCF5E3" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="29" y="34" width="38" height="36" rx="5" fill="#E8BE61" stroke="#8C5F1E" strokeWidth="2.2" />
            <rect x="35" y="40" width="26" height="24" rx="3" fill="#FFFDF4" stroke="#8C5F1E" strokeWidth="1.6" />
            <path d="M36 31L42 22L48 28L54 22L60 31H36Z" fill="#F5CB67" stroke="#8C5F1E" strokeWidth="1.8" strokeLinejoin="round" />
            <path d="M48 45L50 50L55 52L50 54L48 59L46 54L41 52L46 50L48 45Z" fill="#D49532" />
          </>
        );

      // ========================
      // 5. CONSISTENCY (7)
      // ========================
      case 'salah-streak-3':
        // Three blooming clover leaves
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0F7EF" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 68V48" stroke="#4D774B" strokeWidth="2.6" strokeLinecap="round" />
            <circle cx="48" cy="34" r="10" fill="#9BC995" stroke="#4D774B" strokeWidth="2" />
            <circle cx="36" cy="47" r="10" fill="#A9D4A3" stroke="#4D774B" strokeWidth="2" />
            <circle cx="60" cy="47" r="10" fill="#A9D4A3" stroke="#4D774B" strokeWidth="2" />
            <circle cx="48" cy="44" r="4" fill="#F8DC84" />
          </>
        );
      case 'consistent-week':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F1F6FB" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M24 58C24 42 35 32 48 32C61 32 72 42 72 58" stroke="#E5A2B4" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M30 58C30 46 38 38 48 38C58 38 66 46 66 58" stroke="#F4D382" strokeWidth="5" strokeLinecap="round" fill="none" />
            <path d="M36 58C36 50 41 44 48 44C55 44 60 50 60 58" stroke="#9DC49B" strokeWidth="5" strokeLinecap="round" fill="none" />
            <circle cx="30" cy="66" r="2.2" fill="#6D8FB5" />
            <circle cx="39" cy="68" r="2.2" fill="#6D8FB5" />
            <circle cx="48" cy="69" r="2.4" fill="#6D8FB5" />
            <circle cx="57" cy="68" r="2.2" fill="#6D8FB5" />
            <circle cx="66" cy="66" r="2.2" fill="#6D8FB5" />
          </>
        );
      case 'salah-streak-14':
        // Double crescent & cloud constellation
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F0FA" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="42" r="14" fill="#FFF2B8" stroke="#B4882E" strokeWidth="2" />
            <circle cx="33" cy="30" r="2.5" fill="#8B7BB8" />
            <circle cx="65" cy="32" r="2.5" fill="#8B7BB8" />
            <path d="M27 65H69C72 65 73 61 70 59C67 55 61 55 58 58C54 53 45 53 42 58C37 55 30 57 28 61C25 62 25 65 27 65Z" fill="#FFFFFF" stroke="#8C7BB8" strokeWidth="1.8" />
          </>
        );
      case 'salah-streak-30':
        // Full lunar halo wrapped in cherry blossoms
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF3F7" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="20" fill="#FCE6A4" stroke="#B4862C" strokeWidth="2" />
            <circle cx="31" cy="36" r="6" fill="#F4B4C7" stroke="#A6556E" strokeWidth="1.6" />
            <circle cx="65" cy="60" r="6" fill="#F4B4C7" stroke="#A6556E" strokeWidth="1.6" />
            <circle cx="64" cy="34" r="4.5" fill="#A5C9A0" stroke="#4D754C" strokeWidth="1.4" />
            <circle cx="32" cy="61" r="4.5" fill="#A5C9A0" stroke="#4D754C" strokeWidth="1.4" />
          </>
        );
      case 'quran-streak-3':
        // Three golden stars rising from open book
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FAF5EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M27 52C35 49 42 51 48 55C54 51 61 49 69 52V68C61 65 54 67 48 70C42 67 35 65 27 68V52Z" fill="#FFFDF8" stroke="#8B643D" strokeWidth="2" />
            <circle cx="36" cy="38" r="4" fill="#F6D474" stroke="#A67A27" strokeWidth="1.4" />
            <circle cx="48" cy="30" r="5" fill="#F6D474" stroke="#A67A27" strokeWidth="1.5" />
            <circle cx="60" cy="38" r="4" fill="#F6D474" stroke="#A67A27" strokeWidth="1.4" />
          </>
        );
      case 'quran-streak-7':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF8EC" stroke="#FFFFFF" strokeWidth="5" />
            <g transform="translate(48 48)">
              {[0, 51, 102, 154, 205, 257, 308].map((deg) => (
                <ellipse key={deg} cx="0" cy="-16" rx="6" ry="10" fill="#F5C96B" stroke="#A67628" strokeWidth="1.8" transform={`rotate(${deg})`} />
              ))}
              <circle cx="0" cy="0" r="9" fill="#8C613D" stroke="#5E3E24" strokeWidth="2" />
            </g>
          </>
        );
      case 'quran-streak-30':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF3FA" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="36" r="11" fill="#F8DE88" stroke="#A67E2B" strokeWidth="2" />
            <circle cx="29" cy="38" r="4" fill="#C4D7EC" />
            <circle cx="67" cy="38" r="4" fill="#C4D7EC" />
            <path d="M29 53C37 50 43 52 48 56C53 52 59 50 67 53V68C59 65 53 67 48 70C43 67 37 65 29 68V53Z" fill="#FFFFFF" stroke="#53769E" strokeWidth="2" />
          </>
        );

      // ========================
      // 6. PERSONAL GOALS (7)
      // ========================
      case 'goal-first-qaza-day':
        // Five golden dots blooming on a calendar page
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F3F7EE" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="28" y="28" width="40" height="40" rx="7" fill="#FFFDF9" stroke="#557A54" strokeWidth="2.2" />
            <path d="M28 38H68" stroke="#557A54" strokeWidth="2" />
            {[36, 42, 48, 54, 60].map((cx) => (
              <circle key={cx} cx={cx} cy="52" r="2.8" fill="#6F9A6D" />
            ))}
            <path d="M40 24V31M56 24V31" stroke="#557A54" strokeWidth="2.5" strokeLinecap="round" />
          </>
        );
      case 'goal-7-qaza-days':
        // Pastel ribbon rosette badge
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF3F6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M39 56L35 73L44 68L48 73V56M57 56L61 73L52 68L48 73V56" fill="#E89CB4" stroke="#A1516B" strokeWidth="1.8" strokeLinejoin="round" />
            <circle cx="48" cy="42" r="16" fill="#F7D57E" stroke="#A87D2A" strokeWidth="2.2" />
            <circle cx="48" cy="42" r="9" fill="#FFFDF7" stroke="#A87D2A" strokeWidth="1.5" />
          </>
        );
      case 'goal-30-qaza-days':
        // Terrarium jar filled with blossoms & stars
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF7F3" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="38" y="22" width="20" height="7" rx="2.5" fill="#D5A882" stroke="#7A5438" strokeWidth="2" />
            <rect x="30" y="29" width="36" height="40" rx="11" fill="#E6F3EC" stroke="#4D7864" strokeWidth="2.2" />
            <path d="M33 58C40 53 56 53 63 58V62C63 66 59 68 55 68H41C37 68 33 66 33 62V58Z" fill="#9BC59A" />
            <circle cx="42" cy="46" r="4.5" fill="#F3B3C5" stroke="#A6556E" strokeWidth="1.4" />
            <circle cx="54" cy="42" r="4.5" fill="#F7D87C" stroke="#A87E2A" strokeWidth="1.4" />
          </>
        );
      case 'monthly-milestone':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0F3FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M54 24C42 25 34 36 36 48C38 60 50 68 62 65C52 63 46 54 46 44C46 35 49 28 54 24Z" fill="#F6D884" stroke="#B28934" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M62 34L64 39L69 41L64 43L62 48L60 43L55 41L60 39L62 34Z" fill="#8C9FD4" />
            <path d="M30 68H64C68 68 71 65 71 62C71 59 68 57 65 57C64 52 59 50 55 52C52 49 46 50 45 54C40 54 37 57 37 61C33 61 30 64 30 68Z" fill="#FFFFFF" stroke="#9AB1D0" strokeWidth="1.8" />
          </>
        );
      case 'quran-10-day':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FAF4EC" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M31 44H59V56C59 63 53 68 45 68C37 68 31 63 31 56V44Z" fill="#DFB895" stroke="#7A523B" strokeWidth="2.2" />
            <path d="M59 47H64C67 47 68 50 68 53C68 56 66 58 63 58H59" stroke="#7A523B" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M39 36C39 32 42 32 42 28M48 36C48 32 51 32 51 28" stroke="#A67E5E" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'goal-quran-7-days':
        // Seven golden bookmark ribbons in a fan
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F6FB" stroke="#FFFFFF" strokeWidth="5" />
            {[-24, -12, 0, 12, 24].map((deg, idx) => (
              <rect
                key={deg}
                x="43"
                y="24"
                width="10"
                height="42"
                rx="3"
                fill={['#F3B5C6', '#F6D884', '#A5CAA0', '#A8C4E5', '#C8B8E6'][idx]}
                stroke="#5A6C82"
                strokeWidth="1.5"
                transform={`rotate(${deg} 48 62)`}
              />
            ))}
            <circle cx="48" cy="61" r="6" fill="#FFFDF8" stroke="#5A6C82" strokeWidth="1.8" />
          </>
        );
      case 'goal-custom-dhikr':
        // Cozy bow-tied wooden Tasbih beads
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F8F1EA" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="45" r="17" fill="none" stroke="#B6845F" strokeWidth="5" strokeDasharray="3 5.5" strokeLinecap="round" />
            <path d="M38 64L48 59L58 64L54 71L48 66L42 71L38 64Z" fill="#E89CB4" stroke="#9B5069" strokeWidth="1.6" strokeLinejoin="round" />
          </>
        );

      // ========================
      // 7. XP MILESTONES (7)
      // ========================
      case 'xp-50':
        // Cute cozy oak acorn
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F7F1E7" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 22V28" stroke="#734E34" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M31 41C31 31 39 27 48 27C57 27 65 31 65 41H31Z" fill="#B68159" stroke="#6E4A2F" strokeWidth="2.2" />
            <path d="M34 41H62V49C62 61 55 68 48 70C41 68 34 61 34 49V41Z" fill="#E2B98B" stroke="#6E4A2F" strokeWidth="2.2" />
          </>
        );
      case 'xp-100':
        // Dewdrop botanical leaf
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF7EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M30 66C30 42 46 27 66 27C66 47 52 66 30 66Z" fill="#9BC896" stroke="#497247" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M31 65L57 38" stroke="#497247" strokeWidth="2" strokeLinecap="round" />
            <circle cx="52" cy="48" r="4" fill="#D4ECF9" stroke="#5A8CB0" strokeWidth="1.4" />
          </>
        );
      case 'xp-500':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF6EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 24L65 42L48 72L31 42L48 24Z" fill="#9AC596" stroke="#4D754B" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M31 42H65M48 24L41 42L48 72L55 42L48 24Z" stroke="#4D754B" strokeWidth="1.5" opacity="0.65" />
          </>
        );
      case 'xp-1000':
        // Blooming golden-winged butterfly
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF7EA" stroke="#FFFFFF" strokeWidth="5" />
            <ellipse cx="35" cy="40" rx="13" ry="11" fill="#F7D57E" stroke="#A67B28" strokeWidth="2" transform="rotate(-18 35 40)" />
            <ellipse cx="61" cy="40" rx="13" ry="11" fill="#F7D57E" stroke="#A67B28" strokeWidth="2" transform="rotate(18 61 40)" />
            <ellipse cx="38" cy="57" rx="9" ry="8" fill="#F3B5C6" stroke="#A6556E" strokeWidth="1.8" transform="rotate(18 38 57)" />
            <ellipse cx="58" cy="57" rx="9" ry="8" fill="#F3B5C6" stroke="#A6556E" strokeWidth="1.8" transform="rotate(-18 58 57)" />
            <rect x="46" y="33" width="4" height="30" rx="2" fill="#7D542E" />
          </>
        );
      case 'xp-2500':
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF5E8" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="21" fill="#F8D77E" stroke="#AD7E28" strokeWidth="2.2" />
            <path d="M48 32L52 43L63 47L52 51L48 62L44 51L33 47L44 43L48 32Z" fill="#FFFDF5" stroke="#AD7E28" strokeWidth="1.6" strokeLinejoin="round" />
          </>
        );
      case 'xp-5000':
        // Glass garden conservatory dome under stars
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF5FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M27 66V47C27 35 36 26 48 26C60 26 69 35 69 47V66H27Z" fill="#E3F0F8" stroke="#527599" strokeWidth="2.2" />
            <path d="M48 26V66M27 47H69" stroke="#527599" strokeWidth="1.4" opacity="0.6" />
            <circle cx="38" cy="56" r="5" fill="#9BC697" />
            <circle cx="58" cy="56" r="5" fill="#F2B3C5" />
            <circle cx="48" cy="53" r="6" fill="#F7D87C" />
          </>
        );
      case 'xp-10000':
        // Everlasting paradise garden wreath with golden crown & blossoms
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF6E5" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="24" fill="none" stroke="#5E875B" strokeWidth="3" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => (
              <circle
                key={deg}
                cx="48"
                cy="24"
                r="4.5"
                fill={idx % 2 === 0 ? '#F3B2C5' : '#F7D77E'}
                stroke="#8C5F29"
                strokeWidth="1.3"
                transform={`rotate(${deg} 48 48)`}
              />
            ))}
            <path d="M48 35L52 44L61 48L52 52L48 61L44 52L35 48L44 44L48 35Z" fill="#F6D16C" stroke="#9B6E20" strokeWidth="1.8" strokeLinejoin="round" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 96 96"
      fill="none"
      role="img"
      aria-label={unlocked ? `${id} sticker unlocked` : `${id} sticker locked`}
      className={`${className} ${filterClass} transition-transform duration-300`}
    >
      {renderGlyph()}
    </svg>
  );
};

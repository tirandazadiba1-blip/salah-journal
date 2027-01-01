import React from 'react';
import type { AchievementId } from '../../domain/types';

interface StickerArtworkProps {
  id: AchievementId;
  unlocked: boolean;
  className?: string;
}

/**
 * Original die-cut sticker SVG illustrations for the 13 collectible achievements.
 * Cozy flowers, moons, stars, journals, plants, lanterns, and teacups.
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
      case 'first-step':
        // Tender green sprout in a ceramic pot
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M34 62H62L59 74H37L34 62Z" fill="#D59E7A" stroke="#7A523B" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M31 58H65V63H31V58Z" rx="2" fill="#E3B391" stroke="#7A523B" strokeWidth="2" />
            <path d="M48 58V38" stroke="#4D7A52" strokeWidth="2.8" strokeLinecap="round" />
            <path d="M48 45C39 45 33 38 35 31C42 31 48 37 48 45Z" fill="#8CC084" stroke="#4D7A52" strokeWidth="2" />
            <path d="M48 41C57 41 63 34 61 27C54 27 48 33 48 41Z" fill="#A7D49B" stroke="#4D7A52" strokeWidth="2" />
          </>
        );
      case 'little-bloom':
        // Cozy pink-petal blossom
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF2F5" stroke="#FFFFFF" strokeWidth="5" />
            <g transform="translate(48 48)">
              {[0, 72, 144, 216, 288].map((deg) => (
                <ellipse
                  key={deg}
                  cx="0"
                  cy="-15"
                  rx="9"
                  ry="13"
                  fill="#F3AFC2"
                  stroke="#B4627B"
                  strokeWidth="2"
                  transform={`rotate(${deg})`}
                />
              ))}
              <circle cx="0" cy="0" r="8" fill="#F8D47C" stroke="#B47C3C" strokeWidth="2" />
            </g>
          </>
        );
      case 'growing-faith':
        // Botanical leaf wreath & open journal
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
        // Golden star with dreamy sparkles
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF5FC" stroke="#FFFFFF" strokeWidth="5" />
            <path
              d="M48 21L55 37L73 39L59 50L63 68L48 59L33 68L37 50L23 39L41 37L48 21Z"
              fill="#F8D878"
              stroke="#B58932"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <circle cx="30" cy="27" r="3" fill="#9BBCE0" />
            <circle cx="69" cy="66" r="2.5" fill="#9BBCE0" />
          </>
        );
      case 'flourishing-garden':
        // Lush flower bouquet in a ribbon wrap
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
        // Radiant layered lotus flower
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF3F7" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 26C56 36 56 52 48 62C40 52 40 36 48 26Z" fill="#E892AE" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M48 62C36 58 26 48 28 36C38 38 45 48 48 62Z" fill="#F3B8CA" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M48 62C60 58 70 48 68 36C58 38 51 48 48 62Z" fill="#F3B8CA" stroke="#9F4E6A" strokeWidth="2" />
            <path d="M30 65C40 69 56 69 66 65" stroke="#6B9469" strokeWidth="2.6" strokeLinecap="round" />
          </>
        );
      case 'golden-journey':
        // Glowing golden lantern & stars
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
      case 'consistent-week':
        // Pastel rainbow arc over seven tiny stars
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
      case 'monthly-milestone':
        // Crescent moon cradling a tiny star on a cloud
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0F3FA" stroke="#FFFFFF" strokeWidth="5" />
            <path
              d="M54 24C42 25 34 36 36 48C38 60 50 68 62 65C52 63 46 54 46 44C46 35 49 28 54 24Z"
              fill="#F6D884"
              stroke="#B28934"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
            <path d="M62 34L64 39L69 41L64 43L62 48L60 43L55 41L60 39L62 34Z" fill="#8C9FD4" />
            <path d="M30 68H64C68 68 71 65 71 62C71 59 68 57 65 57C64 52 59 50 55 52C52 49 46 50 45 54C40 54 37 57 37 61C33 61 30 64 30 68Z" fill="#FFFFFF" stroke="#9AB1D0" strokeWidth="1.8" />
          </>
        );
      case 'completed-chapter':
        // Ribboned bookmark on a closed leather/linen notebook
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
        // Botanical wreath encircling a glowing sun
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F6EE" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="24" fill="none" stroke="#6E946B" strokeWidth="2.2" strokeDasharray="4 4" />
            <circle cx="48" cy="48" r="13" fill="#F6D57C" stroke="#B68B35" strokeWidth="2.2" />
            {[0, 60, 120, 180, 240, 300].map((deg) => (
              <ellipse
                key={deg}
                cx="48"
                cy="23"
                rx="4.5"
                ry="7"
                fill="#9BC296"
                stroke="#52754F"
                strokeWidth="1.5"
                transform={`rotate(${deg} 48 48)`}
              />
            ))}
          </>
        );
      case 'journey-complete':
        // Golden floral crown / celestial medallion
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF7E6" stroke="#FFFFFF" strokeWidth="5" />
            <path
              d="M25 60L30 36L42 46L48 28L54 46L66 36L71 60H25Z"
              fill="#F7D472"
              stroke="#A57724"
              strokeWidth="2.3"
              strokeLinejoin="round"
            />
            <rect x="25" y="60" width="46" height="8" rx="3" fill="#E8B84E" stroke="#A57724" strokeWidth="2" />
            <circle cx="48" cy="26" r="3" fill="#E2879D" stroke="#A57724" strokeWidth="1.5" />
            <circle cx="30" cy="34" r="2.6" fill="#90B88D" stroke="#A57724" strokeWidth="1.4" />
            <circle cx="66" cy="34" r="2.6" fill="#8FB5DC" stroke="#A57724" strokeWidth="1.4" />
          </>
        );
      case 'first-adhkar':
        // Soft prayer bead sprig
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F2F7F4" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="46" r="18" fill="none" stroke="#6B947C" strokeWidth="2.2" strokeDasharray="1 7" strokeLinecap="round" />
            {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
              <circle
                key={deg}
                cx="48"
                cy="28"
                r="4"
                fill="#A8CEB4"
                stroke="#4D745B"
                strokeWidth="1.6"
                transform={`rotate(${deg} 48 46)`}
              />
            ))}
            <path d="M48 64V74M44 71L48 75L52 71" stroke="#C9966B" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'morning-light':
        // Sunrise over gentle hills
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF8EB" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="52" r="14" fill="#F9D57A" stroke="#C18D35" strokeWidth="2.2" />
            <path d="M48 26V32M31 35L35 39M65 35L61 39M24 52H30M66 52H72" stroke="#D5A044" strokeWidth="2.2" strokeLinecap="round" />
            <path d="M22 64C32 56 44 56 54 62C61 66 68 62 74 60V72H22V64Z" fill="#9BC297" stroke="#537850" strokeWidth="1.8" />
          </>
        );
      case 'evening-peace':
        // Dusk lavender sky with crescent & stars
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F0EEF9" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M54 27C43 29 36 39 38 50C40 60 50 67 61 64C52 62 47 54 47 45C47 37 50 31 54 27Z" fill="#B5A6DF" stroke="#685A99" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M62 34L64 38L68 40L64 42L62 46L60 42L56 40L60 38L62 34Z" fill="#F4CF74" />
            <circle cx="33" cy="36" r="2.2" fill="#8B7EB8" />
          </>
        );
      case 'dhikr-100':
        // Blooming tulip petals
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF3F5" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 72V48" stroke="#567D54" strokeWidth="2.5" strokeLinecap="round" />
            <path d="M36 44C36 33 44 26 48 26C52 26 60 33 60 44C60 53 54 58 48 58C42 58 36 53 36 44Z" fill="#EFA8BC" stroke="#AD5E76" strokeWidth="2.2" />
            <path d="M48 64C40 63 34 57 34 52C40 53 45 58 48 64Z" fill="#9BC297" stroke="#537850" strokeWidth="1.6" />
          </>
        );
      case 'dhikr-500':
        // Tranquil tasbih loop with tassel
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF6FA" stroke="#FFFFFF" strokeWidth="5" />
            <ellipse cx="48" cy="44" rx="18" ry="15" fill="none" stroke="#648BB5" strokeWidth="4.5" strokeDasharray="3 5" strokeLinecap="round" />
            <circle cx="48" cy="60" r="4" fill="#E6B85C" stroke="#9B7228" strokeWidth="1.8" />
            <path d="M48 64V74M44 74L48 67L52 74" stroke="#648BB5" strokeWidth="2" strokeLinecap="round" />
          </>
        );
      case 'dhikr-1000':
        // Glowing floral heart
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FFF3F6" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 68C48 68 27 55 27 40C27 32 33 27 39 27C43 27 46 29 48 33C50 29 53 27 57 27C63 27 69 32 69 40C69 55 48 68 48 68Z" fill="#E89CB4" stroke="#A6556E" strokeWidth="2.2" />
            <path d="M48 40L50 45L55 47L50 49L48 54L46 49L41 47L46 45L48 40Z" fill="#FFF8DC" />
          </>
        );
      case 'first-quran':
        // Open Mushaf on wooden rehal stand
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#F5F2EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M25 38C34 34 42 36 48 41C54 36 62 34 71 38V62C62 58 54 60 48 65C42 60 34 58 25 62V38Z" fill="#FFFDF8" stroke="#7A5741" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M48 41V65" stroke="#7A5741" strokeWidth="2" />
            <path d="M35 72L48 65L61 72" stroke="#B68A62" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          </>
        );
      case 'quran-1h':
        // Hourglass of golden light
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FAF5EA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M34 26H62M34 70H62" stroke="#8A633C" strokeWidth="2.6" strokeLinecap="round" />
            <path d="M37 26C37 38 45 45 48 48C51 45 59 38 59 26H37Z" fill="#F7DC8C" stroke="#8A633C" strokeWidth="2" />
            <path d="M37 70C37 58 45 51 48 48C51 51 59 58 59 70H37Z" fill="#E8B95B" stroke="#8A633C" strokeWidth="2" />
          </>
        );
      case 'quran-10h':
        // Radiant crescent over open Quran
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EFF4FA" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M28 48C36 45 43 47 48 51C53 47 60 45 68 48V67C60 64 53 66 48 70C43 66 36 64 28 67V48Z" fill="#FFFFFF" stroke="#567BA3" strokeWidth="2.2" />
            <path d="M51 24C44 25 40 31 42 37C44 42 50 45 55 43C50 42 47 38 47 33C47 29 49 26 51 24Z" fill="#F5CE6E" stroke="#AD832B" strokeWidth="1.6" />
          </>
        );
      case 'quran-30h':
        // Golden Mushaf emblem with laurel
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FCF6E6" stroke="#FFFFFF" strokeWidth="5" />
            <rect x="31" y="27" width="34" height="42" rx="5" fill="#E5B95C" stroke="#8F6422" strokeWidth="2.2" />
            <rect x="37" y="34" width="22" height="28" rx="3" fill="#FFF8E2" stroke="#8F6422" strokeWidth="1.6" />
            <path d="M48 41L50 46L55 48L50 50L48 55L46 50L41 48L46 46L48 41Z" fill="#D59735" />
          </>
        );
      case 'xp-500':
        // Sparkling botanical gem
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#EEF6EE" stroke="#FFFFFF" strokeWidth="5" />
            <path d="M48 24L65 42L48 72L31 42L48 24Z" fill="#9AC596" stroke="#4D754B" strokeWidth="2.2" strokeLinejoin="round" />
            <path d="M31 42H65M48 24L41 42L48 72L55 42L48 24Z" stroke="#4D754B" strokeWidth="1.5" opacity="0.65" />
          </>
        );
      case 'xp-2500':
        // Radiant sun-star medallion
        return (
          <>
            <circle cx="48" cy="48" r="40" fill="#FDF5E8" stroke="#FFFFFF" strokeWidth="5" />
            <circle cx="48" cy="48" r="21" fill="#F8D77E" stroke="#AD7E28" strokeWidth="2.2" />
            <path d="M48 32L52 43L63 47L52 51L48 62L44 51L33 47L44 43L48 32Z" fill="#FFFDF5" stroke="#AD7E28" strokeWidth="1.6" strokeLinejoin="round" />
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

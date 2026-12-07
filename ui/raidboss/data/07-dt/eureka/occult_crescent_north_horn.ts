import Conditions from '../../../../../resources/conditions';
// import PhantomJobUtils from '../../../../../resources/occult_crescent_common';
import ZoneId from '../../../../../resources/zone_id';
import { RaidbossData } from '../../../../../types/data';
import { TriggerSet } from '../../../../../types/trigger';

export interface Data extends RaidbossData {
  ce?: string;
  phantomJob?: string;
  phantomJobLevel?: number;
}

// List of events:
// https://github.com/xivapi/ffxiv-datamining/blob/master/csv/en/DynamicEvent.csv
//
// These ids are (unfortunately) gathered by hand and don't seem to correlate
// to any particular bits of data.  However, there's a game log message when you
// register for a CE and an 0x21 message with this id when you accept and
// teleport in.  This avoids having to translate all of these names and also
// guarantees that the player is actually in the CE for the purpose of
// filtering triggers.
const ceIds: { [ce: string]: string } = {
  manyMouthsToFeed: '39B',
  doubledTrouble: '398',
  quarriedAway: '397',
  forbiddenFolios: '39A',
  cursedResurgence: '3B9',
  imbalancedDiet: '3BF',
  webOfTerror: '3CA',
  aBeastUnleashed: '3C0',
  darkArtistry: '3A8',
  familiarTactics: '390',
  appallingBehavior: '3BA',
  tinyTerror: '3CC',
  lostOnTheWind: '3A9',
  aheadOfTheCompetition: '3BC',
  acceptNoImitators: '3CB',
  // Forked Tower: Magic and Forked Tower: Magic (Extreme) share CE IDs.
  twoHeadedAevis: '389',
  lowerVestibule: '38D',
  swordDancer: '38A',
  centralMezzanine: '38E',
  necrophobia: '38B',
  upperVeil: '38F',
  theIndex: '38C',
};

/*
const headMarkerData = {
} as const;
*/

// Used to filter the GainsEffect for Phantom Job Tracker
const phantomJobEffectIds = [
  '1092', // Freelancer
  '1106', // Knight
  '1107', // Berserker
  '1108', // Monk
  '1109', // Ranger
  '1110', // Oracle
  '1111', // Thief
  '110A', // Samurai
  '110B', // Bard
  '110C', // Geomancer
  '110D', // Time Mage
  '110E', // Cannonneer
  '110F', // Chemist
  '12C3', // Mystic Knight
  '12C4', // Gladiator
  '12C5', // Dancer
  '14D0', // Ninja
  '14D1', // White Mage
  '14D2', // Black Mage
  '14D3', // Dragoon
  '14D4', // Summoner
  '14D5', // Blue Mage
  '14D6', // Red Mage
  '14D7', // Necromancer
];

const triggerSet: TriggerSet<Data> = {
  id: 'TheOccultCrescentNorthHorn',
  zoneId: ZoneId.TheOccultCrescentNorthHorn,
  comments: {
    en: 'Occult Crescent North Horn critical encounter triggers/timeline.',
    fr: 'Triggers/timeline des combattants critiques de la Corne Nord du Croissant occulte.',
    cn: '蜃景幻界新月岛 北征之章 紧急遭遇战 触发器/时间轴。',
    ko: '초승달 섬: 북부편 비상 조우 트리거/타임라인',
  },
  timelineFile: 'occult_crescent_north_horn.txt',
  initData: () => ({}),
  resetWhenOutOfCombat: false,
  timelineTriggers: [],
  triggers: [
    // ---------------------- Setup --------------------------
    {
      id: 'Occult Crescent North Horn Critical Encounter',
      type: 'ActorControl',
      netRegex: { command: '80000014' },
      run: (data, matches) => {
        // This fires when you win, lose, or teleport out.
        if (matches.data0 === '00') {
          if (data.ce !== undefined && data.options.Debug)
            console.log(`Stop CE: ${data.ce}`);
          // Stop any active timelines.
          data.StopCombat();
          // Prevent further triggers for any active CEs from firing.
          delete data.ce;
          return;
        }

        delete data.ce;
        const ceId = matches.data0.toUpperCase();
        for (const key in ceIds) {
          if (ceIds[key] === ceId) {
            if (data.options.Debug)
              console.log(`Start CE: ${key} (${ceId})`);
            data.ce = key;
            return;
          }
        }

        if (data.options.Debug)
          console.log(`Start CE: ??? (${ceId})`);
      },
    },
    {
      id: 'Occult Crescent North Horn Phantom Job Tracker',
      // count also contains a Phantom Job id and level, it's supposed to be two bytes but has weird padding in logs
      // Expecting first two characters to be part of Phantom Job id, and the later two to be the level
      // First digit (South Horn jobs) and first two (North Horn jobs) are the job:
      // Introduced in North Horn:
      // Necromancer = 17
      // Red Mage = 16
      // Blue Mage = 15
      // Summoner = 14
      // Dragoon = 13
      // Black Mage = 12
      // White Mage = 11
      // Ninja = 10
      // Introduced in South Horn:
      // Dancer = F
      // Gladiator = E
      // Mystic Knight = D
      // Thief = C
      // Oracle = B
      // Chemist = A
      // Cannoneer = 9
      // Time Mage = 8
      // Geomancer = 7
      // Bard = 6
      // Samurai = 5
      // Ranger = 4
      // Monk = 3
      // Berserker = 2
      // Knight = 1
      // Freelancer = null
      // Freelancer level is accumulation of maxed jobs +1, can also be inferred from stacks of Phantom Mastery (1082)
      type: 'GainsEffect',
      netRegex: { effectId: [...phantomJobEffectIds], capture: true },
      condition: Conditions.targetIsYou(),
      run: (data, matches) => {
        data.phantomJob = matches.effectId;
        const jobData = matches.count?.padStart(4, '0');

        // Assuming this isn't possible given the filter on statuses
        if (jobData === undefined)
          return;

        data.phantomJobLevel = parseInt(jobData.slice(2), 16);
      },
    },
    /*
    {
      id: 'Occult Crescent Forked Tower: Magic Clear Data',
      type: 'SystemLogMessage',
      // "is no longer sealed"
      netRegex: { id: '7DE', capture: false },
      run: (data) => ,
    },
    */
    // ---------------------- CEs --------------------------
    // ------------------- FATEs -----------------------
    // ------------------- Forked Tower: Magic -----------------------
    // -------------- Forked Tower: Magic (Extreme) ------------------
  ],
  timelineReplace: [
    {
      'locale': 'en',
      'replaceText': {
        'Claw to Tail/Tail to Claw \\(Tail/Claw\\)': 'Tail/Claw',
        'Claw to Tail \\(Tail\\)': 'Tail',
        'Tail to Claw \\(Claw\\)': 'Claw',
        'Nigh-drawn Eruption/Far-flung Eruption': 'Nigh-drawn/Far-flung Eruption',
        'Far-flung Eruption/Nigh-drawn Eruption': 'Far-flung/Nigh-drawn Eruption',
        'Knowledge Level 4 Holy/Knowledge Level 3 Flare/Knowledge Level 5 Death/Prime Knowledge Level Death':
          'Knowledge Level Check',
        'Central Gardening/Side Gardening': 'Central/Side Gardening',
        'Side Gardening/Central Gardening': 'Side/Central Gardening',
        'Regurgitomato/Regurgitonion': 'Regurgitomato/onion',
        'Regurgitonion/Regurgitomato': 'Regurgitonion/tomato',
        'Rotten Tomato/Rotten Onion': 'Rotten Tomato/Onion',
        'Shapeshifting Supercell': 'Supercell',
        'Right-Left Combination/Left-Right Combination': 'Right-Left/Left-Right Combination',
        'Tiny Flare/Tiny Holy': 'Tiny Flare/Holy',
        'Tiny Meteor \\(cast\\)': '--sync--',
      },
    },
    {
      'locale': 'de',
      'missingTranslations': true,
      'replaceSync': {
        'Algol': 'Algol',
        'Arbatel': 'Arbatel',
        'Elm Gigas': 'Elm-Gigas',
        'Metamorph': 'Metamorpha',
      },
      'replaceText': {
        '--tell': '--anzeige',
        'Ancient Aero(?! III)': 'Antiker Wind',
        'Ancient Aero III': 'Antikes Windga',
        'Arcane Rule': 'Magische Malerei',
        'Blackened Rain': 'Dunkler Regen',
        'Blot': 'Tintensäuberung',
        'Book Drop': 'Bücherfall',
        'Change': 'Metamorphose',
        'Cover to Cover': 'Doppelseitige Malerei',
        'Cursed Screech': 'Fluchstimme',
        'Cyclone Crossing': 'Kreuzzyklon',
        'Cyclonic Ring': 'Ringzyklon',
        'Dark Dealing': 'Dunkler Hieb',
        'Devour': 'Verschlingen',
        'Digested Juice': 'Miasma-Kanone',
        'Fire II': 'Feura',
        'Hellfire Fetch': 'Höllenfeuer',
        'Hellish Breath': 'Höllischer Atem',
        'Hellward Bound': 'Lodernder Höllensturm',
        'Horizontal Rule': 'Eilmalerei',
        '(?<! )Inhale': 'Einsaugen',
        'Inspirited Crosswinds': 'Meditativer Kreuzschnitt',
        'Inspirited Cyclone': 'Meditativer Kreisschnitt',
        'Inspirited Hurricane': 'Meditativer Sturmwind',
        'Inspirited Impact': 'Meditativer Geist',
        'Knowledge Level 3 Flare': 'Wissensstufe 3 - Flare',
        'Knowledge Level 4 Holy': 'Wissensstufe 4 - Sanctus',
        'Knowledge Level 5 Death': 'Wissensstufe 5 - Tod',
        'Knowledge Level Correction': 'Überschriebenes Wissen',
        'Made Magic': 'Magieentladung',
        'Malady': 'Miasma',
        'Marginalia': 'Kritzelei',
        'Page 16': 'Seite 16',
        'Page 512': 'Seite 512',
        'Page 64': 'Seite 64',
        'Page 8': 'Seite 8',
        'Prime Knowledge Level Death': 'Wissensstufe Primzahl - Tod',
        'Quad Rule': 'Kreuzmalerei',
        'Regurgitomato': 'Tomaten-Spucker',
        'Regurgitonion': 'Zwiebel-Spucker',
        'Revert': 'Rückverwandlung',
        'Rotten Onion': 'Zwiebel-Miasma',
        'Rotten Tomato': 'Tomaten-Miasma',
        'Shapeshifting Supercell': 'Wandelnde Gewitterzelle',
        'Shrill Peal': 'Schrilles Gebrüll',
        'Spinning Inhale': 'Einsaug-Dreher',
        'Spinning Sweep': 'Wildwirbel',
        'Summon': 'Familiar',
        'Thunder II': 'Blitzra',
        'Tongue of Flame': 'Rundflamme',
        'Unbound Ink': 'Tintenspritzer',
        'Unbowed Spirit': 'Meditative Klinge',
      },
    },
    {
      'locale': 'fr',
      'missingTranslations': true,
      'replaceSync': {
        'Algol': 'Algol',
        'Arbatel': 'Arbatel',
        'Elm Gigas': 'gigas d\'orme',
        'Metamorph': 'métamorphe',
      },
      'replaceText': {
        'Ancient Aero(?! III)': 'Vent ancien',
        'Ancient Aero III': 'Méga Vent ancien',
        'Arcane Rule': 'Écriture magique',
        'Blackened Rain': 'Pluie ténébreuse',
        'Blot': 'Chute d\'encre',
        'Book Drop': 'Chute de livres',
        'Change(?!ment)': 'Métamorphose',
        'Cover to Cover': 'Encrage avant arrière',
        'Cursed Screech': 'Hurlement maudit',
        'Cyclone Crossing': 'Cyclones croisés',
        'Cyclonic Ring': 'Anneau cyclonique',
        'Dark Dealing': 'Assaut obscur',
        'Devour': 'Dévoration',
        'Digested Juice': 'Jus de digestion',
        'Fire II': 'Extra Feu',
        'Hellfire Fetch': 'Feu des enfers',
        'Hellish Breath': 'Souffle infernal',
        'Hellward Bound': 'Charge infernale embrasée',
        'Horizontal Rule': 'Écriture précipitée',
        '(?<! )Inhale': 'Aspiration',
        'Inspirited Crosswinds': 'Vents croisés inspirés',
        'Inspirited Cyclone': 'Cyclone inspiré',
        'Inspirited Hurricane': 'Ouragan inspiré',
        'Inspirited Impact': 'Impacts inspirés',
        'Knowledge Level 3 Flare': 'Brasier niveau de savoir 3',
        'Knowledge Level 4 Holy': 'Miracle niveau de savoir 4',
        'Knowledge Level 5 Death': 'Mort niveau de savoir 5',
        'Knowledge Level Correction': 'Changement de niveau de savoir',
        'Made Magic': 'Déferlante magique',
        'Malady': 'Pestilence',
        'Marginalia': 'Gribouillage',
        'Page 16': 'page seize',
        'Page 512': 'page cinq-cent-douze',
        'Page 64': 'page soixante-quatre',
        'Page 8': 'page huit',
        'Prime Knowledge Level Death': 'Mort niveau de savoir nombre premier',
        'Quad Rule': 'Écriture croisée',
        'Regurgitomato': 'Régurgitation de tomate',
        'Regurgitonion': 'Régurgitation d\'oignon',
        'Revert': 'Forme originelle',
        'Rotten Onion': 'Oignon pourri',
        'Rotten Tomato': 'Tomate pourrie',
        'Shapeshifting Supercell': 'Supercellule métamorphe',
        'Shrill Peal': 'Grondement strident',
        'Spinning Inhale': 'Aspiration tournoyante',
        'Spinning Sweep': 'Balayage tournoyant',
        'Summon': 'Invocation',
        'Thunder II': 'Extra Foudre',
        'Tongue of Flame': 'Flamme fuyante',
        'Unbound Ink': 'Aspersion d\'encre',
        'Unbowed Spirit': 'Esprit inflexible',
      },
    },
    {
      'locale': 'ja',
      'missingTranslations': true,
      'replaceSync': {
        'Algol': 'アルゴル',
        'Arbatel': 'アルバテル',
        'Elm Gigas': 'エルムギガース',
        'Metamorph': 'メタモルファ',
      },
      'replaceText': {
        'Ancient Aero(?! III)': 'エンシェントエアロ',
        'Ancient Aero III': 'エンシェントエアロガ',
        'Arcane Rule': '魔力書き',
        'Blackened Rain': 'ダークレイン',
        'Blot': 'インク落とし',
        'Book Drop': '本落とし',
        'Change': '変身',
        'Cover to Cover': '前後両塗り',
        'Cursed Screech': '呪声',
        'Cyclone Crossing': 'クロスサイクロン',
        'Cyclonic Ring': 'リングサイクロン',
        'Dark Dealing': '黒の一撃',
        'Devour': '捕食',
        'Digested Juice': '大瘴気砲',
        'Fire II': 'ファイラ',
        'Hellfire Fetch': 'ヘルファイア',
        'Hellish Breath': 'ヘリッシュブレス',
        'Hellward Bound': 'フレイミング・ヘルチャージ',
        'Horizontal Rule': '走り書き',
        '(?<! )Inhale': '吸引',
        'Inspirited Crosswinds': '十字闘気斬',
        'Inspirited Cyclone': '円刃闘気斬',
        'Inspirited Hurricane': '風烈闘気斬',
        'Inspirited Impact': '練精闘気弾',
        'Knowledge Level 3 Flare': 'ナレッジレベル3フレア',
        'Knowledge Level 4 Holy': 'ナレッジレベル4ホーリー',
        'Knowledge Level 5 Death': 'ナレッジレベル5デス',
        'Knowledge Level Correction': 'ナレッジレベル書き換え',
        'Made Magic': '魔力放出',
        'Malady': '瘴気',
        'Marginalia': '落書き',
        'Page 16': '16ページ',
        'Page 512': '512ページ',
        'Page 64': '64ページ',
        'Page 8': '8ページ',
        'Prime Knowledge Level Death': 'ナレッジレベル素数デス',
        'Quad Rule': '交差書き',
        'Regurgitomato': '吐き出しトマト',
        'Regurgitonion': '吐き出しオニオン',
        'Revert': '元に戻る',
        'Rotten Onion': 'オニオンの瘴気',
        'Rotten Tomato': 'トマトの瘴気',
        'Shapeshifting Supercell': 'シェイプシフティング・スーパーセル',
        'Shrill Peal': '金切り声',
        'Spinning Inhale': '回転吸引',
        'Spinning Sweep': '旋転撃',
        'Summon': 'サモン',
        'Thunder II': 'サンダラ',
        'Tongue of Flame': 'ラウンドフレイム',
        'Unbound Ink': 'インク散らし',
        'Unbowed Spirit': '闘気刃',
      },
    },
    {
      'locale': 'cn',
      'missingTranslations': true,
      'replaceSync': {},
      'replaceText': {},
    },
    {
      'locale': 'tc',
      'missingTranslations': true,
      'replaceSync': {},
      'replaceText': {},
    },
    {
      'locale': 'ko',
      'missingTranslations': true,
      'replaceSync': {},
      'replaceText': {},
    },
  ],
};

export default triggerSet;

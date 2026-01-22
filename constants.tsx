
import { Rarity, CharacterClass, EnemyType } from './types';

export const PACK_COST = 1000;
export const BURN_RECOVERY_RATE = 0.2; // 20%

export const CLASS_METADATA: Record<CharacterClass, { bonus: string, strongAgainst: EnemyType, prompt: string }> = {
  Warrior: { 
    bonus: 'Forte contra Ogros', 
    strongAgainst: 'Ogre',
    prompt: 'A heroic human warrior in heavy plate armor, holding a massive broadsword, detailed pixel art, RPG portrait, epic fantasy lighting, battle-worn appearance, solid dark background.'
  },
  Mage: { 
    bonus: 'Forte contra Gárgulas', 
    strongAgainst: 'Gargoyle',
    prompt: 'A high elf mage with long golden hair and a crown, wearing ornate blue and gold robes, holding a staff with a large glowing blue crystal, detailed pixel art style, RPG portrait, mystical aura, dark magical background.'
  },
  Elf: { 
    bonus: 'Forte contra Esqueletos', 
    strongAgainst: 'Skeleton',
    prompt: 'A graceful wood elf archer with a green headband, brown hair, wearing forest green leather armor, holding a bow and a quiver of arrows, detailed pixel art, RPG portrait, forest background, sharp focused eyes.'
  },
  Druid: { 
    bonus: 'Contenção de Dragão', 
    strongAgainst: 'Dragon',
    prompt: 'An ancient druid with a beard made of moss, wooden staff intertwined with glowing vines, wearing tattered brown robes and animal fur, detailed pixel art, RPG portrait, nature spirit atmosphere, misty grove background.'
  },
  Rogue: { 
    bonus: 'Caçador de Goblins', 
    strongAgainst: 'Goblin',
    prompt: 'A stealthy halfling rogue wearing dark leather gear, dual-wielding daggers, a smirk on their face, detailed pixel art, RPG portrait, tavern shadow background, dynamic lighting.'
  },
  Assassin: { 
    bonus: 'Letal contra Dragões', 
    strongAgainst: 'Dragon',
    prompt: 'A dark elf assassin with white hair and glowing red eyes, wearing a black hood and obsidian-like armor, detailed pixel art, RPG portrait, dungeon background, cold and mysterious expression.'
  },
};

export const RARITY_LIMITS: Record<Rarity, { stamina: number, bonus: number }> = {
  [Rarity.COMMON]: { stamina: 3, bonus: 0 },
  [Rarity.RARE]: { stamina: 5, bonus: 2 },
  [Rarity.EPIC]: { stamina: 8, bonus: 5 },
  [Rarity.LEGENDARY]: { stamina: 12, bonus: 10 },
};

export const ENEMIES: { name: string, type: EnemyType, atk: number, def: number, hp: number, prompt: string, reward: number }[] = [
  { 
    name: 'Ogro das Montanhas', 
    type: 'Ogre', 
    atk: 15, 
    def: 10, 
    hp: 100, 
    prompt: 'A hulking mountain ogre with green skin, a heavy wooden club, wearing leather rags, detailed 16-bit pixel art, RPG monster portrait, dark cave background, menacing look.',
    reward: 150 
  },
  { 
    name: 'Gárgula de Pedra', 
    type: 'Gargoyle', 
    atk: 12, 
    def: 20, 
    hp: 80, 
    prompt: 'A stone gargoyle with demonic wings perched on a gothic pillar, grey rocky texture, glowing yellow eyes, detailed 16-bit pixel art, RPG monster portrait, night sky background.',
    reward: 180 
  },
  { 
    name: 'Lich Esqueleto', 
    type: 'Skeleton', 
    atk: 18, 
    def: 5, 
    hp: 60, 
    prompt: 'A skeleton lich wearing tattered purple robes and a rusted iron crown, glowing blue energy in eye sockets, holding a cracked skull, detailed 16-bit pixel art, RPG monster portrait, dungeon background.',
    reward: 200 
  },
  { 
    name: 'Horda Goblin', 
    type: 'Goblin', 
    atk: 10, 
    def: 8, 
    hp: 50, 
    prompt: 'A small, cunning goblin scout with yellow skin and a jagged dagger, devious smile, wearing a tattered hood, detailed 16-bit pixel art, RPG monster portrait, forest shadow background.',
    reward: 120 
  },
  { 
    name: 'Dragão de Gelo', 
    type: 'Dragon', 
    atk: 25, 
    def: 15, 
    hp: 200, 
    prompt: 'A massive ice dragon with crystalline scales and frost breath, sharp blue eyes, detailed 16-bit pixel art, RPG monster portrait, snowy mountain peak background, epic scale.',
    reward: 1000 
  },
];

export const getPixelAvatar = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

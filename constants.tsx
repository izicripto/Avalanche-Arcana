import { Rarity, CharacterClass, EnemyType } from './types';

export const PACK_COST = 1000;
export const BURN_RECOVERY_RATE = 0.2;

export const CLASS_METADATA: Record<CharacterClass, { bonus: string, strongAgainst: EnemyType, prompt: string }> = {
  Warrior: { 
    bonus: 'Forte contra Ogros', 
    strongAgainst: 'Ogre',
    prompt: 'Detailed pixel art RPG portrait of a heroic human warrior in polished steel plate armor, holding a silver broadsword, detailed 32-bit style, fantasy mountain background, cinematic lighting, epic composition.'
  },
  Mage: { 
    bonus: 'Forte contra Gárgulas', 
    strongAgainst: 'Gargoyle',
    prompt: 'Detailed pixel art RPG portrait of a high elf mage with a crown, flowing ornate robes, holding a staff with a glowing blue gem, mystical blue aura, magical study background, 32-bit high quality pixel art.'
  },
  Elf: { 
    bonus: 'Forte contra Esqueletos', 
    strongAgainst: 'Skeleton',
    prompt: 'Detailed pixel art RPG portrait of a wood elf archer, green headband, long brown hair, wearing forest green leather armor with a gem, holding a wooden bow, forest background, 32-bit high quality style, sharp eyes.'
  },
  Druid: { 
    bonus: 'Contenção de Dragão', 
    strongAgainst: 'Dragon',
    prompt: 'Detailed pixel art RPG portrait of an ancient druid with moss-covered beard, wooden staff with glowing leaves, tattered brown robes, nature spirit atmosphere, misty grove background, 32-bit style.'
  },
  Rogue: { 
    bonus: 'Caçador de Goblins', 
    strongAgainst: 'Goblin',
    prompt: 'Detailed pixel art RPG portrait of a stealthy rogue in dark leather armor, dual-wielding daggers, mysterious smirk, tavern shadow background, dynamic lighting, 32-bit high quality pixel art.'
  },
  Assassin: { 
    bonus: 'Letal contra Dragões', 
    strongAgainst: 'Dragon',
    prompt: 'Detailed pixel art RPG portrait of a dark assassin with white hair, black hood, obsidian-like armor, cold expression, dungeon background, 32-bit high quality pixel art, red eyes.'
  },
};

export const ENEMIES: { name: string, type: EnemyType, atk: number, def: number, hp: number, prompt: string, reward: number }[] = [
  { 
    name: 'Ogro das Montanhas', 
    type: 'Ogre', 
    atk: 15, def: 10, hp: 100, 
    prompt: 'Detailed pixel art RPG monster portrait of a hulking mountain ogre, green skin, heavy club, wearing leather rags, menacing look, dark cave background, 32-bit style.',
    reward: 150 
  },
  { 
    name: 'Gárgula de Pedra', 
    type: 'Gargoyle', 
    atk: 12, def: 20, hp: 80, 
    prompt: 'Detailed pixel art RPG monster portrait of a stone gargoyle with demonic wings, rocky grey texture, glowing yellow eyes, night sky gothic background, 32-bit style.',
    reward: 180 
  },
  { 
    name: 'Lich Esqueleto', 
    type: 'Skeleton', 
    atk: 18, def: 5, hp: 60, 
    prompt: 'Detailed pixel art RPG monster portrait of a skeleton lich in tattered purple robes, rusted iron crown, glowing blue eye sockets, dungeon background, 32-bit style.',
    reward: 200 
  },
  { 
    name: 'Horda Goblin', 
    type: 'Goblin', 
    atk: 10, def: 8, hp: 50, 
    prompt: 'Detailed pixel art RPG monster portrait of a cunning goblin scout, yellow skin, jagged dagger, devious smile, forest shadow background, 32-bit style.',
    reward: 120 
  },
  { 
    name: 'Dragão de Gelo', 
    type: 'Dragon', 
    atk: 25, def: 15, hp: 200, 
    prompt: 'Detailed pixel art RPG monster portrait of a massive ice dragon, crystalline blue scales, frost breath, snowy mountain peak background, epic scale, 32-bit style.',
    reward: 1000 
  },
];

export const getPixelAvatar = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
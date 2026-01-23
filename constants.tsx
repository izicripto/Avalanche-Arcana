import { Rarity, CharacterClass, EnemyType } from './types';

export const PACK_COST = 1000;
export const BURN_RECOVERY_RATE = 0.2;

// ENDEREÇOS DOS CONTRATOS (Substitua após o deploy no Remix)
export const ARC_TOKEN_ADDRESS = "0x0000000000000000000000000000000000000000"; 
export const HERO_NFT_ADDRESS = "0x0000000000000000000000000000000000000000";

export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) public returns (bool)",
  "function balanceOf(address account) public view returns (uint256)",
  "function allowance(address owner, address spender) public view returns (uint256)"
];

export const NFT_ABI = [
  "function mintHero(string memory tokenURI) public",
  "function burnHero(uint256 tokenId) public",
  "function ownerOf(uint256 tokenId) public view returns (address)"
];

export const CLASS_METADATA: Record<CharacterClass, { bonus: string, strongAgainst: EnemyType, prompt: string }> = {
  Warrior: { 
    bonus: 'Forte contra Ogros', 
    strongAgainst: 'Ogre',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a heroic human warrior, silver plate armor with intricate engravings, fur-trimmed collar, holding a massive steel sword, epic mountain peak background at sunset, dramatic rim lighting, sharp details.'
  },
  Mage: { 
    bonus: 'Forte contra Gárgulas', 
    strongAgainst: 'Gargoyle',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a high elf mage, long white hair with a silver tiara, ornate royal blue and gold embroidered robes, holding a staff with a large glowing crystalline blue gem, magical particles, library background, cinematic lighting.'
  },
  Elf: { 
    bonus: 'Forte contra Esqueletos', 
    strongAgainst: 'Skeleton',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a wood elf ranger, green headband, long flowing brown hair, forest green leather armor with emerald gems, holding a wooden bow, dense forest background with dappled sunlight, detailed shadows.'
  },
  Druid: { 
    bonus: 'Contenção de Dragão', 
    strongAgainst: 'Dragon',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a nature druid, white fur cloak, wooden staff with glowing green runes, crown of leaves, mystical foggy forest background, soft ethereal lighting, high detail 32-bit style.'
  },
  Rogue: { 
    bonus: 'Caçador de Goblins', 
    strongAgainst: 'Goblin',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a stealthy rogue, dark hooded leather armor, dual-wielding daggers with a blue sheen, mysterious eyes visible under hood, midnight tavern alley background, sharp contrast lighting.'
  },
  Assassin: { 
    bonus: 'Letal contra Dragões', 
    strongAgainst: 'Dragon',
    prompt: 'Masterpiece 32-bit pixel art RPG portrait of a cold assassin, pale blue skin, white hair, black obsidian-like armor with glowing red accents, dungeon background, menacing atmosphere, volumetric lighting, 32-bit style.'
  },
};

export const ENEMIES: { name: string, type: EnemyType, atk: number, def: number, hp: number, prompt: string, reward: number }[] = [
  { 
    name: 'Ogro Devorador', 
    type: 'Ogre', 
    atk: 15, def: 10, hp: 120, 
    prompt: 'Masterpiece 32-bit pixel art RPG monster portrait of a hulking swamp ogre, green leathery skin, iron-studded club, swamp background with glowing spores, detailed textures, menacing gaze.',
    reward: 200 
  },
  { 
    name: 'Gárgula Anciã', 
    type: 'Gargoyle', 
    atk: 12, def: 25, hp: 90, 
    prompt: 'Masterpiece 32-bit pixel art RPG monster portrait of a winged stone gargoyle, mossy grey stone texture, glowing yellow eyes, perched on a gothic cathedral ledge, night sky background, sharp shadows.',
    reward: 250 
  },
  { 
    name: 'Lich da Geada', 
    type: 'Skeleton', 
    atk: 22, def: 12, hp: 100, 
    prompt: 'Masterpiece 32-bit pixel art RPG monster portrait of a frost lich skeleton, tattered royal robes, glowing blue fire in eyes, holding an ice staff, frozen wasteland background, high contrast, 32-bit style.',
    reward: 350 
  },
  { 
    name: 'Comandante Goblin', 
    type: 'Goblin', 
    atk: 18, def: 8, hp: 70, 
    prompt: 'Masterpiece 32-bit pixel art RPG monster portrait of a goblin commander in mismatched plate armor, jagged steel blade, war-torn camp background, devious expression, vibrant colors, 32-bit style.',
    reward: 150 
  },
  { 
    name: 'Dragão de Escama Vermelha', 
    type: 'Dragon', 
    atk: 35, def: 20, hp: 250, 
    prompt: 'Masterpiece 32-bit pixel art RPG monster portrait of a red dragon head, glowing orange eyes, fire breathing smoke from nostrils, volcanic cavern background, epic cinematic lighting, intricate scales.',
    reward: 1500 
  },
];

export const getPixelAvatar = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
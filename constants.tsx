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

const STYLE_SUFFIX = "High-definition 32-bit pixel art, RPG character portrait, vibrant color palette, dynamic cinematic lighting, volumetric shadows, sharp pixel edges, HD-2D aesthetic, Octopath Traveler style, detailed background elements.";

export const CLASS_METADATA: Record<CharacterClass, { bonus: string, strongAgainst: EnemyType, prompt: string }> = {
  Warrior: { 
    bonus: 'Forte contra Ogros', 
    strongAgainst: 'Ogre',
    prompt: `Legendary warrior in ornate red dragon-scale plate armor, holding a glowing flaming greatsword, standing on a battlefield with floating embers. ${STYLE_SUFFIX}`
  },
  Mage: { 
    bonus: 'Forte contra Gárgulas', 
    strongAgainst: 'Gargoyle',
    prompt: `Archmage in ethereal purple robes with golden starlight patterns, summoning a vortex of arcane energy between hands, mystical ancient library background. ${STYLE_SUFFIX}`
  },
  Elf: { 
    bonus: 'Forte contra Esqueletos', 
    strongAgainst: 'Skeleton',
    prompt: `Elven sentinel with emerald green leaf armor, mystical glowing bow made of living wood, dappled forest light, ethereal forest spirit companions. ${STYLE_SUFFIX}`
  },
  Druid: { 
    bonus: 'Contenção de Dragão', 
    strongAgainst: 'Dragon',
    prompt: `Elder druid with a crown of blooming flowers, white wolf fur cape, casting a spell of roots and nature, glowing green runes, misty grove background. ${STYLE_SUFFIX}`
  },
  Rogue: { 
    bonus: 'Caçador de Goblins', 
    strongAgainst: 'Goblin',
    prompt: `Master thief in dark midnight blue leather, dual-wielding daggers dripping with neon blue poison, rooftop moonlit silhouette, sharp shadows. ${STYLE_SUFFIX}`
  },
  Assassin: { 
    bonus: 'Letal contra Dragões', 
    strongAgainst: 'Dragon',
    prompt: `Shadow assassin with crimson scarf, black obsidian armor with glowing red veins, standing in a void with floating crystal shards, menacing presence. ${STYLE_SUFFIX}`
  },
};

export const ENEMIES: { name: string, type: EnemyType, atk: number, def: number, hp: number, prompt: string, reward: number }[] = [
  { 
    name: 'Ogro Devorador', 
    type: 'Ogre', 
    atk: 15, def: 10, hp: 120, 
    prompt: `Gargantuan forest ogre with iron-studded club, swamp moss growing on skin, glowing yellow eyes, dark marsh environment. ${STYLE_SUFFIX}`,
    reward: 200 
  },
  { 
    name: 'Gárgula Anciã', 
    type: 'Gargoyle', 
    atk: 12, def: 25, hp: 90, 
    prompt: `Obsidian gargoyle with glowing magma cracks, stone wings spread wide, perched on a gothic cathedral spire at night. ${STYLE_SUFFIX}`,
    reward: 250 
  },
  { 
    name: 'Lich da Geada', 
    type: 'Skeleton', 
    atk: 22, def: 12, hp: 100, 
    prompt: `Skeletal lich lord in tattered royal furs, frost aura, holding a crystal staff of winter, blizzard background. ${STYLE_SUFFIX}`,
    reward: 350 
  },
  { 
    name: 'Comandante Goblin', 
    type: 'Goblin', 
    atk: 18, def: 8, hp: 70, 
    prompt: `Goblin warlord in scavenged golden armor, riding a giant armored wolf, battlefield background with signal fires. ${STYLE_SUFFIX}`,
    reward: 150 
  },
  { 
    name: 'Dragão de Escama Vermelha', 
    type: 'Dragon', 
    atk: 35, def: 20, hp: 250, 
    prompt: `Colossal red dragon head emerging from lava, smoke and cinders, glowing molten core eyes, epic volcano interior. ${STYLE_SUFFIX}`,
    reward: 1500 
  },
];

export const getPixelAvatar = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;
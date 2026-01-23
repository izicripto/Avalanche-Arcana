import { Rarity, CharacterClass, EnemyType } from './types';

export const PACK_COST = 1000;

// Fuji Testnet Addresses (Exemplos - Devem ser substituídos após o deploy)
export const ARC_TOKEN_ADDRESS = "0x542Ba1d1D41A21469e38e88849E94378A0336294"; 
export const HERO_NFT_ADDRESS = "0x89C1390A7D453965932593259325932593259325";

export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) public returns (bool)",
  "function balanceOf(address account) public view returns (uint256)",
  "function allowance(address owner, address spender) public view returns (uint256)"
];

export const NFT_ABI = [
  "function mintHero(string memory tokenURI) public",
  "function burnHero(uint256 tokenId) public",
  "function totalSupply() public view returns (uint256)",
  "function tokenOfOwnerByIndex(address owner, uint256 index) public view returns (uint256)"
];

const STYLE_PRESET = "Masterpiece 32-bit pixel art portrait, close-up RPG character, extremely detailed, vibrant professional color palette, dynamic cinematic rim lighting, sharp pixel edges, high-fidelity textures, 80s fantasy movie aesthetic, HD-2D style.";

export const CLASS_METADATA: Record<CharacterClass, { bonus: string, strongAgainst: EnemyType, prompt: string }> = {
  Warrior: { 
    bonus: 'Forte contra Ogros', 
    strongAgainst: 'Ogre',
    prompt: `${STYLE_PRESET} A noble ice elf warrior in translucent crystalline blue plate armor, glowing cyan spear with ice shards, aurora borealis sky in the background, snowy mountain peak environment.`
  },
  Mage: { 
    bonus: 'Forte contra Gárgulas', 
    strongAgainst: 'Gargoyle',
    prompt: `${STYLE_PRESET} A golden-skinned sun elf mage in ornate royal blue robes with gold embroidery, holding a massive staff with a glowing blue crystal, floating magical particles, dark starry night background.`
  },
  Elf: { 
    bonus: 'Forte contra Esqueletos', 
    strongAgainst: 'Skeleton',
    prompt: `${STYLE_PRESET} A wood elf ranger with long brown hair, green leather tunic, mahogany bow on back, emerald brooch, deep foggy forest background with sun rays filtering through trees.`
  },
  Druid: { 
    bonus: 'Contenção de Dragão', 
    strongAgainst: 'Dragon',
    prompt: `${STYLE_PRESET} A high-elf druid with silver hair, white fur collar, holding a staff of frozen light, mystical tundra background with blue spiritual energy.`
  },
  Rogue: { 
    bonus: 'Caçador de Goblins', 
    strongAgainst: 'Goblin',
    prompt: `${STYLE_PRESET} A dark elf rogue in black velvet hooded cloak, glowing red eyes, silver hair, dual crystalline daggers, moonlit gothic castle balcony background.`
  },
  Assassin: { 
    bonus: 'Letal contra Dragões', 
    strongAgainst: 'Dragon',
    prompt: `${STYLE_PRESET} A drow assassin in dark obsidian-patterned armor, silver-white hair, holding a jagged dark blade, purple cavern background with stalactites.`
  },
};

export const ENEMIES: { name: string, type: EnemyType, atk: number, def: number, hp: number, prompt: string, reward: number }[] = [
  { 
    name: 'Dragão Vermelho de Fuji', 
    type: 'Dragon', 
    atk: 35, def: 20, hp: 300, 
    prompt: "Detailed pixel art of a massive red dragon head, lava dripping from jaws, glowing yellow eyes, volcanic caldera background, cinematic 32-bit style.",
    reward: 2000 
  },
  { 
    name: 'Gárgula de Cristal', 
    type: 'Gargoyle', 
    atk: 15, def: 30, hp: 150, 
    prompt: "Gothic pixel art of a winged crystal gargoyle, blue stone texture, glowing eyes, cathedral roof background, moonlight.",
    reward: 500 
  }
];

export const getPixelAvatar = (seed: string) => `https://api.dicebear.com/7.x/pixel-art/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`;

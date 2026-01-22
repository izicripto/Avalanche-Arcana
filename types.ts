
export enum Rarity {
  COMMON = 'Common',
  RARE = 'Rare',
  EPIC = 'Epic',
  LEGENDARY = 'Legendary'
}

export type CharacterClass = 'Warrior' | 'Mage' | 'Elf' | 'Druid' | 'Rogue' | 'Assassin';
export type EnemyType = 'Dragon' | 'Goblin' | 'Skeleton' | 'Ogre' | 'Gargoyle';

export interface Card {
  id: string;
  name: string;
  rarity: Rarity;
  characterClass: CharacterClass;
  str: number;
  dex: number;
  con: number;
  hp: number;
  maxHp: number;
  stamina: number;
  maxStamina: number;
  image: string;
  isRolling: boolean;
  owner?: string;
}

export interface Listing {
  id: string;
  card: Card;
  price: number;
  seller: string;
}

export interface RankingEntry {
  address: string;
  points: number;
  isPlayer: boolean;
}

export interface GameAnalytics {
  totalTokensMinted: number;
  totalTokensBurned: number;
  totalNftsMinted: number;
  totalNftsBurned: number;
  rejectionBurns: number;
  marketplaceFees: number;
}

export interface GameState {
  tokens: number;
  activeHero: Card | null;
  inventory: Card[];
  marketplaceListings: Listing[];
  album: Record<string, string>;
  totalBattles: number;
  walletAddress: string | null;
  hasClaimedAirdrop: boolean;
  analytics: GameAnalytics;
  rankingPoints: number;
  seasonPool: number;
}

export interface BattleState {
  playerHero: Card | null;
  enemy: {
    name: string;
    type: EnemyType;
    hp: number;
    maxHp: number;
    atk: number;
    def: number;
    image: string;
    reward: number;
  } | null;
  logs: string[];
  isPlayerTurn: boolean;
  isFinished: boolean;
  isVictory: boolean;
}

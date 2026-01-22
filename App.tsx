
import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState, Listing, RankingEntry } from './types';
import { PACK_COST, BURN_RECOVERY_RATE, CLASS_METADATA, RARITY_LIMITS, ENEMIES, getPixelAvatar } from './constants';
import { getNarratorCommentary } from './services/geminiService';
import { GoogleGenAI } from "@google/genai";

const Dice: React.FC<{ rolling: boolean; value: number | null; delay: number }> = ({ rolling, value, delay }) => {
  const [displayVal, setDisplayVal] = useState(1);
  useEffect(() => {
    let interval: any;
    if (rolling) {
      const timer = setTimeout(() => {
        interval = setInterval(() => {
          setDisplayVal(Math.floor(Math.random() * 6) + 1);
        }, 80);
      }, delay);
      return () => {
        clearTimeout(timer);
        clearInterval(interval);
      };
    } else if (value !== null) {
      setDisplayVal(value);
    }
  }, [rolling, value, delay]);

  return (
    <div className={`w-14 h-14 md:w-20 md:h-20 bg-zinc-900 border-4 border-white flex items-center justify-center text-xl md:text-3xl font-bold shadow-[6px_6px_0_#000] transition-all ${rolling ? 'animate-bounce scale-110 border-red-500' : 'scale-100'}`}>
      {displayVal}
    </div>
  );
};

const D20Dice: React.FC<{ rolling: boolean; value: number | null }> = ({ rolling, value }) => {
  const [displayVal, setDisplayVal] = useState(20);
  useEffect(() => {
    let interval: any;
    if (rolling) {
      interval = setInterval(() => {
        setDisplayVal(Math.floor(Math.random() * 20) + 1);
      }, 50);
    } else if (value !== null) {
      setDisplayVal(value);
    }
    return () => clearInterval(interval);
  }, [rolling, value]);

  return (
    <div className={`relative w-24 h-24 md:w-32 md:h-32 flex items-center justify-center ${rolling ? 'animate-pulse scale-110' : ''}`}>
      <svg viewBox="0 0 100 100" className={`absolute inset-0 w-full h-full drop-shadow-[0_0_20px_rgba(232,65,66,0.6)] ${rolling ? 'animate-spin' : ''}`}>
        <path d="M50 5 L95 25 L95 75 L50 95 L5 75 L5 25 Z" fill="#e84142" stroke="white" strokeWidth="3" />
        <path d="M50 5 L50 95" stroke="white" strokeWidth="1" opacity="0.3" />
        <path d="M5 25 L95 25" stroke="white" strokeWidth="1" opacity="0.3" />
        <path d="M5 75 L95 75" stroke="white" strokeWidth="1" opacity="0.3" />
      </svg>
      <span className={`relative z-10 text-2xl md:text-4xl font-black text-white drop-shadow-[2px_2px_0_#000] ${value === 20 ? 'text-yellow-400 scale-125' : ''}`}>
        {displayVal}
      </span>
    </div>
  );
};

const Logo: React.FC<{ onClick: () => void }> = ({ onClick }) => (
  <div onClick={onClick} className="flex flex-col items-center group cursor-pointer relative z-50">
    <div className="flex items-center gap-3 md:gap-4 mb-1">
      <div className="w-10 h-10 md:w-12 md:h-12 bg-red-600 pixel-border border-white flex items-center justify-center text-xl md:text-2xl font-black animate-pulse shadow-[0_0_15px_rgba(232,65,66,0.5)]">A</div>
      <div className="flex flex-col">
        <h1 className="text-sm md:text-lg font-black text-white tracking-widest uppercase italic logo-glow group-hover:text-red-500 transition-colors">Avalanche</h1>
        <h2 className="text-[10px] md:text-xs font-bold text-red-600 tracking-[0.2em] uppercase -mt-1">Arcana</h2>
      </div>
    </div>
    <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-red-600 to-transparent opacity-50"></div>
  </div>
);

const CardBack: React.FC<{ size?: string }> = ({ size = 'w-full aspect-square' }) => (
  <div className={`${size} card-back pixel-border`}></div>
);

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('arcana_state_v12');
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        if (!parsed.analytics) parsed.analytics = { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 };
        if (!parsed.inventory) parsed.inventory = [];
        if (!parsed.marketplaceListings) parsed.marketplaceListings = [];
        if (typeof parsed.rankingPoints !== 'number') parsed.rankingPoints = 0;
        if (typeof parsed.seasonPool !== 'number') parsed.seasonPool = 50000;
        return parsed;
      } catch (e) { console.error(e); }
    }
    return { 
      tokens: 0, 
      activeHero: null, 
      inventory: [],
      marketplaceListings: [],
      album: {}, 
      totalBattles: 0, 
      walletAddress: null, 
      hasClaimedAirdrop: false,
      rankingPoints: 0,
      seasonPool: 50000,
      analytics: {
        totalTokensMinted: 0,
        totalTokensBurned: 0,
        totalNftsMinted: 0,
        totalNftsBurned: 0,
        rejectionBurns: 0,
        marketplaceFees: 0
      }
    };
  });

  const [view, setView] = useState<'landing' | 'town' | 'forge' | 'battle' | 'album' | 'docs' | 'tokenomics' | 'analytics' | 'marketplace' | 'rankings'>('landing');
  const [isBurning, setIsBurning] = useState(false);
  const [isOpeningPack, setIsOpeningPack] = useState(false);
  const [isPreparingBattle, setIsPreparingBattle] = useState(false);
  const [showBurnConfirm, setShowBurnConfirm] = useState(false);
  const [isConnectingWallet, setIsConnectingWallet] = useState(false);
  const [showAirdropClaim, setShowAirdropClaim] = useState(false);
  const [showSellModal, setShowSellModal] = useState<Card | null>(null);
  const [sellPrice, setSellPrice] = useState<string>("2000");
  const [isSigning, setIsSigning] = useState(false);
  
  const [preRegEmail, setPreRegEmail] = useState("");
  const [preRegWallet, setPreRegWallet] = useState("");
  const [preRegSuccess, setPreRegSuccess] = useState(false);

  const [forgeStep, setForgeStep] = useState<'reveal_class' | 'roll_str' | 'roll_dex' | 'roll_con' | 'finalize'>('reveal_class');
  const [isRolling, setIsRolling] = useState(false);
  const [currentRollResult, setCurrentRollResult] = useState<number[] | null>(null);

  const [isBattleRolling, setIsBattleRolling] = useState(false);
  const [lastD20Result, setLastD20Result] = useState<number | null>(null);
  const [isShaking, setIsShaking] = useState(false);
  const [damagePopup, setDamagePopup] = useState<{ val: number, side: 'enemy' | 'player' } | null>(null);

  const [battle, setBattle] = useState<BattleState>({
    playerHero: null,
    enemy: null,
    logs: [],
    isPlayerTurn: true,
    isFinished: false,
    isVictory: false
  });

  useEffect(() => {
    localStorage.setItem('arcana_state_v12', JSON.stringify(gameState));
  }, [gameState]);

  const connectWallet = () => {
    setIsConnectingWallet(true);
    setTimeout(() => {
      const mockAddress = `0x${Math.random().toString(16).substr(2, 40)}`;
      setGameState(prev => ({ ...prev, walletAddress: mockAddress }));
      setIsConnectingWallet(false);
      setView('town');
      if (!gameState.hasClaimedAirdrop) {
        setShowAirdropClaim(true);
      }
    }, 1500);
  };

  const handlePreRegister = (e: React.FormEvent) => {
    e.preventDefault();
    if (!preRegEmail || !preRegWallet) return;
    setIsSigning(true);
    setTimeout(() => {
      setPreRegSuccess(true);
      setIsSigning(false);
    }, 1500);
  };

  const claimAirdrop = () => {
    const amount = 2500;
    setGameState(prev => ({ 
      ...prev, 
      tokens: prev.tokens + amount, 
      hasClaimedAirdrop: true,
      analytics: {
        ...prev.analytics,
        totalTokensMinted: prev.analytics.totalTokensMinted + amount
      }
    }));
    setShowAirdropClaim(false);
  };

  const generateAIImage = async (promptText: string) => {
    try {
      // Re-initialize Gemini client right before use to ensure latest API key.
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash-image',
        contents: { parts: [{ text: `${promptText}. 16-bit pixel art style.` }] },
      });
      // Iterate through parts to find the image data.
      for (const part of response.candidates?.[0]?.content?.parts || []) {
        if (part.inlineData) return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    } catch (error) { console.error("Gemini Image generation failed:", error); }
    return `https://api.dicebear.com/7.x/pixel-art/svg?seed=${Math.random()}`;
  };

  const buyPack = async () => {
    if (!gameState.walletAddress) {
      setView('landing');
      return;
    }
    if (gameState.tokens < PACK_COST || gameState.activeHero) return;
    setIsOpeningPack(true);
    
    const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
    const randR = Math.random();
    let rarity = Rarity.COMMON;
    if (randR > 0.98) rarity = Rarity.LEGENDARY;
    else if (randR > 0.85) rarity = Rarity.RARE;
    else if (randR > 0.60) rarity = Rarity.EPIC;

    const heroClass = classes[Math.floor(Math.random() * classes.length)];
    const generatedImage = await generateAIImage(`${heroClass} RPG hero portrait`);

    setGameState(prev => ({ 
      ...prev, 
      tokens: prev.tokens - PACK_COST,
      analytics: {
        ...prev.analytics,
        totalNftsMinted: prev.analytics.totalNftsMinted + 1,
        totalTokensBurned: prev.analytics.totalTokensBurned + (PACK_COST * 0.8)
      },
      activeHero: {
        id: Math.random().toString(36).substr(2, 9),
        name: `${heroClass} Iniciante`,
        rarity,
        characterClass: heroClass,
        str: 0, dex: 0, con: 0, hp: 0, maxHp: 0,
        stamina: RARITY_LIMITS[rarity].stamina,
        maxStamina: RARITY_LIMITS[rarity].stamina,
        image: generatedImage,
        isRolling: true,
        owner: prev.walletAddress || ''
      }
    }));
    setForgeStep('reveal_class');
    setView('forge');
    setIsOpeningPack(false);
  };

  const finalizeHero = () => {
    if (!gameState.activeHero) return;
    const { str, dex, con } = gameState.activeHero;
    const hp = con * 5;
    const finalHero: Card = {
      ...gameState.activeHero,
      hp, maxHp: hp,
      isRolling: false,
      name: `${gameState.activeHero.characterClass} Nv.${Math.floor((str + dex + con) / 3)}`
    };
    const albumKey = `${finalHero.characterClass}_${finalHero.rarity}`;
    
    setGameState(prev => {
      const newAlbum = { ...prev.album };
      if (!newAlbum[albumKey]) newAlbum[albumKey] = finalHero.image;
      return { 
        ...prev, 
        activeHero: finalHero, 
        inventory: [...prev.inventory, finalHero],
        album: newAlbum 
      };
    });
    setView('town');
  };

  const removeListing = (listingId: string) => {
    const listing = gameState.marketplaceListings.find(l => l.id === listingId);
    if (!listing) return;
    
    const fee = Math.floor(listing.price * 0.005);
    if (gameState.tokens < fee) {
      alert(`Você precisa de ${fee} $ARC (0.5%) para remover o herói do mercado!`);
      return;
    }

    setGameState(prev => ({
      ...prev,
      tokens: prev.tokens - fee,
      inventory: [...prev.inventory, listing.card],
      marketplaceListings: prev.marketplaceListings.filter(l => l.id !== listingId),
      analytics: {
        ...prev.analytics,
        totalTokensBurned: prev.analytics.totalTokensBurned + fee,
        marketplaceFees: prev.analytics.marketplaceFees + fee
      }
    }));
  };

  const buyFromMarketplace = (listing: Listing) => {
    if (gameState.tokens < listing.price) return;
    setGameState(prev => ({
      ...prev,
      tokens: prev.tokens - listing.price,
      inventory: [...prev.inventory, { ...listing.card, owner: prev.walletAddress || '' }],
      marketplaceListings: prev.marketplaceListings.filter(l => l.id !== listing.id)
    }));
  };

  // Fixed the missing confirmMarketListing function
  const confirmMarketListing = () => {
    if (!showSellModal || !sellPrice) return;
    setIsSigning(true);
    setTimeout(() => {
      const priceNum = parseInt(sellPrice);
      if (isNaN(priceNum) || priceNum <= 0) {
        alert("Preço inválido");
        setIsSigning(false);
        return;
      }

      setGameState(prev => ({
        ...prev,
        inventory: prev.inventory.filter(c => c.id !== showSellModal.id),
        marketplaceListings: [
          ...prev.marketplaceListings,
          {
            id: Math.random().toString(36).substr(2, 9),
            card: showSellModal,
            price: priceNum,
            seller: prev.walletAddress || 'Unknown'
          }
        ]
      }));
      setShowSellModal(null);
      setIsSigning(false);
      setSellPrice("2000");
    }, 1000);
  };

  const startBattle = async () => {
    if (!gameState.activeHero || gameState.activeHero.stamina <= 0) return;
    setIsPreparingBattle(true);
    const template = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyImg = await generateAIImage(`${template.name} RPG monster`);
    setBattle({
      playerHero: { ...gameState.activeHero },
      enemy: { ...template, maxHp: template.hp, image: enemyImg },
      logs: [`Um ${template.name} bloqueia seu caminho!`],
      isPlayerTurn: true,
      isFinished: false,
      isVictory: false
    });
    setLastD20Result(null);
    setGameState(prev => ({ ...prev, activeHero: prev.activeHero ? { ...prev.activeHero, stamina: prev.activeHero.stamina - 1 } : null }));
    setIsPreparingBattle(false);
    setView('battle');
  };

  const handleAttack = async () => {
    if (!battle.playerHero || !battle.enemy || !battle.isPlayerTurn || battle.isFinished || isBattleRolling) return;
    setIsBattleRolling(true);
    setLastD20Result(null);
    const d20 = Math.floor(Math.random() * 20) + 1;

    setTimeout(async () => {
      setIsBattleRolling(false);
      setLastD20Result(d20);
      
      const advantage = CLASS_METADATA[battle.playerHero!.characterClass].strongAgainst === battle.enemy!.type;
      const bonus = (advantage ? 5 : 0) + Math.floor(battle.playerHero!.str / 2);
      const total = d20 + bonus;
      const damage = Math.max(5, total - battle.enemy!.def);
      const newHp = Math.max(0, battle.enemy!.hp - damage);
      
      const comment = await getNarratorCommentary("ataque", damage, d20 === 20);

      setDamagePopup({ val: damage, side: 'enemy' });
      setIsShaking(true);
      setTimeout(() => { setDamagePopup(null); setIsShaking(false); }, 800);

      const isVictorious = newHp <= 0;

      setBattle(prev => ({
        ...prev,
        enemy: prev.enemy ? { ...prev.enemy, hp: newHp } : null,
        logs: [comment, `Rolagem D20: ${d20} + ${bonus} = ${total}`, ...prev.logs].slice(0, 5),
        isFinished: isVictorious,
        isVictory: isVictorious,
        isPlayerTurn: false
      }));

      if (newHp > 0) {
        setTimeout(() => enemyTurn(), 1500);
      } else {
        const reward = battle.enemy?.reward || 0;
        setGameState(prev => ({ 
          ...prev, 
          tokens: prev.tokens + reward,
          rankingPoints: prev.rankingPoints + 50,
          analytics: {
            ...prev.analytics,
            totalTokensMinted: prev.analytics.totalTokensMinted + reward
          }
        }));
      }
    }, 1200);
  };

  const enemyTurn = () => {
    setBattle(prev => {
      if (!prev.enemy || !prev.playerHero || prev.isFinished) return prev;
      const d20 = Math.floor(Math.random() * 20) + 1;
      const dmg = Math.max(2, (prev.enemy.atk + d20) - (prev.playerHero.dex + 10));
      const newHp = Math.max(0, prev.playerHero.hp - dmg);
      
      setDamagePopup({ val: dmg, side: 'player' });
      setIsShaking(true);
      setTimeout(() => { setDamagePopup(null); setIsShaking(false); }, 800);

      return {
        ...prev,
        playerHero: prev.playerHero ? { ...prev.playerHero, hp: newHp } : null,
        logs: [`O inimigo revida! ${dmg} de dano!`, ...prev.logs].slice(0, 5),
        isPlayerTurn: true,
        isFinished: newHp <= 0,
        isVictory: false
      };
    });
  };

  const mockedRankings: RankingEntry[] = [
    { address: '0x32...a1f3', points: 12500, isPlayer: false },
    { address: '0x9f...e567', points: 8400, isPlayer: false },
    { address: '0x12...c902', points: 7200, isPlayer: false },
    { address: gameState.walletAddress || 'Sua Carteira', points: gameState.rankingPoints, isPlayer: true },
    { address: '0xab...d411', points: 4100, isPlayer: false },
  ].sort((a, b) => b.points - a.points);

  return (
    <div className={`min-h-screen text-white font-['Press_Start_2P'] selection:bg-red-600 transition-all ${isShaking ? 'animate-shake' : ''}`}>
      {/* Modals */}
      {showSellModal && (
        <div className="fixed inset-0 z-[200] bg-black/95 flex items-center justify-center p-6 animate-in">
          <div className="max-w-md w-full bg-zinc-900 border-4 border-orange-600 p-8 pixel-border shadow-2xl">
             <h3 className="text-[10px] text-orange-500 mb-6 uppercase text-center font-bold">Listar Herói</h3>
             <div className="flex gap-4 mb-6">
                <img src={showSellModal.image} className="w-20 h-20 pixel-border border-zinc-700 image-pixelated" />
                <div>
                   <div className="text-[8px] uppercase font-bold">{showSellModal.name}</div>
                   <div className="text-[6px] text-zinc-500 mt-2">NFT ID: {showSellModal.id}</div>
                </div>
             </div>
             <div className="mb-8">
                <label className="text-[6px] text-zinc-500 uppercase block mb-3">Preço de Venda ($ARC)</label>
                <input 
                  type="number" 
                  value={sellPrice} 
                  onChange={(e) => setSellPrice(e.target.value)}
                  className="w-full bg-black border-2 border-zinc-800 p-4 text-yellow-400 text-[10px] pixel-border focus:border-orange-600 outline-none"
                />
             </div>
             <div className="flex flex-col gap-4">
                <button 
                  onClick={confirmMarketListing} 
                  disabled={isSigning}
                  className="bg-orange-700 py-6 text-[10px] pixel-button hover:bg-orange-600 uppercase font-bold border-white border-2"
                >
                  {isSigning ? 'ASSINANDO...' : 'ASSINAR E LISTAR'}
                </button>
                <button onClick={() => setShowSellModal(null)} className="bg-zinc-800 py-4 text-[8px] pixel-button uppercase opacity-60">Cancelar</button>
             </div>
          </div>
        </div>
      )}

      {view === 'landing' && (
        <div className="min-h-screen landing-wallpaper flex flex-col items-center justify-center p-8 text-center animate-in relative">
           <div className="castle-silhouette"></div>
           <div className="forest-overlay"></div>
           
           <div className="relative z-10 max-w-4xl w-full flex flex-col items-center">
              <div className="mb-16 scale-150"><Logo onClick={() => setView('landing')} /></div>
              
              <h2 className="text-[14px] md:text-[22px] mb-8 text-white tracking-widest leading-tight drop-shadow-[4px_4px_0_#000] uppercase font-black max-w-2xl">
                 O PRIMEIRO RPG ON-CHAIN DA AVALANCHE.
              </h2>
              
              <div className="flex flex-col md:flex-row gap-6 justify-center items-center mb-16 w-full max-w-2xl">
                 <button onClick={connectWallet} className="bg-red-600 px-10 py-8 text-[12px] pixel-button hover:bg-red-500 border-white border-4 font-bold shadow-[8px_8px_0_#000] w-full transition-all hover:-translate-y-1">
                    {isConnectingWallet ? 'CONECTANDO...' : 'ENTRAR NO REINO'}
                 </button>
                 <button onClick={() => setView('docs')} className="bg-zinc-900 px-8 py-8 text-[10px] pixel-button hover:bg-zinc-800 border-zinc-700 border-2 text-zinc-500 w-full transition-all hover:-translate-y-1">
                    SOBRE A VITÓRIA
                 </button>
              </div>

              <div className="w-full max-w-lg bg-zinc-900/80 p-10 pixel-border border-red-600/40 form-glow backdrop-blur-sm">
                 <h3 className="text-[10px] text-red-500 mb-8 uppercase font-bold tracking-[3px] text-center border-b border-zinc-800 pb-4">Airdrop Gênesis</h3>
                 {!preRegSuccess ? (
                   <form onSubmit={handlePreRegister} className="space-y-6">
                      <div className="text-left">
                         <label className="text-[6px] text-zinc-500 uppercase block mb-3 ml-1">E-mail do Explorador</label>
                         <input 
                           type="email" 
                           placeholder="EX: HEROI@AVAX.COM" 
                           required
                           value={preRegEmail}
                           onChange={(e) => setPreRegEmail(e.target.value.toUpperCase())}
                           className="w-full bg-black border-2 border-zinc-800 p-5 text-[10px] text-white focus:border-red-600 outline-none pixel-border"
                         />
                      </div>
                      <div className="text-left">
                         <label className="text-[6px] text-zinc-500 uppercase block mb-3 ml-1">Carteira Avalanche</label>
                         <input 
                           type="text" 
                           placeholder="0X..." 
                           required
                           value={preRegWallet}
                           onChange={(e) => setPreRegWallet(e.target.value)}
                           className="w-full bg-black border-2 border-zinc-800 p-5 text-[10px] text-white focus:border-red-600 outline-none pixel-border"
                         />
                      </div>
                      <button 
                        type="submit" 
                        disabled={isSigning}
                        className="w-full bg-green-800 py-6 text-[9px] pixel-button hover:bg-green-700 uppercase font-black tracking-[2px] border-white border-4"
                      >
                         {isSigning ? 'PROCESSANDO...' : 'GARANTIR ACESSO'}
                      </button>
                   </form>
                 ) : (
                   <div className="py-8 text-center animate-in zoom-in">
                      <div className="text-yellow-500 text-[12px] mb-6 font-black tracking-widest">REGISTRO CONCLUÍDO</div>
                      <p className="text-[7px] text-zinc-400 uppercase leading-relaxed tracking-wider bg-black/40 p-4 pixel-border border-zinc-800">
                        O oráculo registrou sua presença. Prepare-se para o lançamento.
                      </p>
                      <button onClick={() => setPreRegSuccess(false)} className="mt-8 text-[6px] text-zinc-600 underline uppercase hover:text-white transition-colors">Voltar</button>
                   </div>
                 )}
              </div>
           </div>
        </div>
      )}

      {view === 'docs' && (
        <div className="min-h-screen p-12 bg-black animate-in">
           <div className="max-w-4xl mx-auto space-y-12 pb-32">
              <div className="flex justify-between items-center border-b-4 border-red-600 pb-8">
                 <h2 className="text-[14px] text-red-600 uppercase font-black tracking-widest">Nossa Visão de Vitória</h2>
                 <button onClick={() => setView('landing')} className="text-[8px] bg-zinc-900 px-6 py-4 pixel-button">FECHAR</button>
              </div>
              
              <div className="space-y-10">
                 <section className="bg-zinc-900/50 p-8 pixel-border border-zinc-800">
                    <h3 className="text-yellow-500 text-[10px] mb-4 uppercase">1. Sinergia Técnica (IA + Blockchain)</h3>
                    <p className="text-[8px] leading-loose text-zinc-400">
                       Diferente de outros projetos, integramos a **Gemini API** como um mecânica central de jogo. 
                       O mestre de RPG e o forge de heróis são gerados proceduralmente, criando um mundo autônomo 
                       que demonstra o potencial da Avalanche para hospedar dApps inteligentes e interativos.
                    </p>
                 </section>

                 <section className="bg-zinc-900/50 p-8 pixel-border border-zinc-800">
                    <h3 className="text-blue-500 text-[10px] mb-4 uppercase">2. Filosofia UX-First</h3>
                    <p className="text-[8px] leading-loose text-zinc-400">
                       O Web3 falha quando é complexo demais. Criamos uma entrada de "Atrito Zero". 
                       A estética Pixel Art esconde uma economia robusta de queima de tokens e mintagem de NFTs, 
                       garantindo que o jogador se divirta antes de se preocupar com a carteira.
                    </p>
                 </section>

                 <section className="bg-zinc-900/50 p-8 pixel-border border-zinc-800">
                    <h3 className="text-green-500 text-[10px] mb-4 uppercase">3. Sustentabilidade Econômica</h3>
                    <p className="text-[8px] leading-loose text-zinc-400">
                       Nosso token $ARC possui mecânicas reais de deflação (80% de queima no summon). 
                       Entendemos que para um jogo vencer o Build Games, sua economia deve ser tão sólida quanto seu código.
                    </p>
                 </section>
              </div>

              <div className="text-center pt-12">
                 <button onClick={() => setView('landing')} className="bg-red-600 px-12 py-8 text-[10px] pixel-button font-black uppercase tracking-widest border-white border-4">
                    VAMOS CONSTRUIR O FUTURO
                 </button>
              </div>
           </div>
        </div>
      )}

      {view !== 'landing' && view !== 'docs' && (
        <>
          <header className="border-b-4 border-red-900 bg-zinc-900 p-4 sticky top-0 z-50 shadow-2xl">
            <div className="max-w-5xl mx-auto flex justify-between items-center">
              <Logo onClick={() => setView('landing')} />
              <div className="flex gap-4 items-center">
                 <div className="flex flex-col items-end">
                    <div className="text-[10px] text-yellow-400 font-bold">🪙 {gameState.tokens.toFixed(0)} $ARC</div>
                 </div>
                 <div className="flex gap-2">
                    <button onClick={() => setView('marketplace')} className="bg-orange-700 px-2 py-2 text-[6px] md:text-[8px] pixel-button hover:bg-orange-600 border-white border-2">Market</button>
                    <button onClick={() => setView('rankings')} className="bg-blue-900 px-2 py-2 text-[6px] md:text-[8px] pixel-button hover:bg-blue-700 border-white border-2">Ranking</button>
                    <button onClick={() => setView('analytics')} className="bg-purple-900 px-2 py-2 text-[6px] md:text-[8px] pixel-button hover:bg-purple-700 border-white border-2">Stats</button>
                 </div>
              </div>
            </div>
          </header>

          <main className="max-w-5xl mx-auto p-6 md:p-12 pb-24">
            {isOpeningPack && (
              <div className="fixed inset-0 z-[100] bg-black/90 flex flex-col items-center justify-center animate-in">
                 <CardBack size="w-32 h-44 animate-bounce" />
                 <div className="mt-8 text-[10px] animate-pulse uppercase tracking-[4px]">Sintonizando Heroi...</div>
              </div>
            )}
            
            {view === 'town' && (
              <div className="space-y-12 animate-in">
                 {!gameState.activeHero ? (
                   <div className="bg-zinc-900 p-12 pixel-border border-zinc-800 flex flex-col items-center text-center shadow-2xl relative">
                      <div className="absolute top-0 left-0 w-full h-1 bg-red-600"></div>
                      <CardBack size="w-32 h-44 mb-8 opacity-20" />
                      <h2 className="text-[14px] mb-4 tracking-widest uppercase font-bold text-red-600">Quartel de Avalanche</h2>
                      <p className="text-[8px] text-zinc-500 mb-10 max-w-sm">Invoque heróis para ganhar pontos e subir no ranking!</p>
                      
                      {gameState.inventory.length > 0 && (
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10 w-full">
                           {gameState.inventory.map(hero => (
                             <div 
                               key={hero.id} 
                               onClick={() => setGameState(p => ({ ...p, activeHero: hero }))}
                               className={`p-2 bg-zinc-950 pixel-border border-2 cursor-pointer hover:border-red-600 transition-colors rarity-${hero.rarity.toLowerCase()}`}
                             >
                               <img src={hero.image} className="w-full aspect-square object-cover image-pixelated mb-2" />
                               <div className="text-[5px] uppercase font-bold text-zinc-400">{hero.name}</div>
                             </div>
                           ))}
                        </div>
                      )}
                      
                      <button 
                        onClick={buyPack} 
                        disabled={gameState.tokens < PACK_COST} 
                        className="bg-red-600 px-12 py-8 text-[12px] pixel-button hover:bg-red-500 disabled:opacity-30 uppercase font-bold border-white border-4 shadow-xl"
                      >
                        Invocação (1000 $ARC)
                      </button>
                   </div>
                 ) : (
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                      <div className={`p-6 bg-zinc-900 pixel-border border-4 rarity-${gameState.activeHero.rarity.toLowerCase()} shadow-2xl relative`}>
                         <div className="bg-zinc-800 aspect-square mb-6 pixel-border border-zinc-700 overflow-hidden relative group">
                            <img src={gameState.activeHero.image} className="w-full h-full object-cover image-pixelated transition-transform group-hover:scale-105" />
                         </div>
                         <h3 className="text-[10px] mb-8 text-center uppercase font-bold">{gameState.activeHero.name}</h3>
                         <div className="grid grid-cols-3 gap-3 mb-8">
                            {[{ l: 'FOR', v: gameState.activeHero.str }, { l: 'DES', v: gameState.activeHero.dex }, { l: 'CON', v: gameState.activeHero.con }].map(s => (
                              <div key={s.l} className="bg-black/40 p-3 pixel-border border-zinc-800 text-center shadow-inner">
                                 <div className="text-[5px] text-zinc-500 mb-1">{s.l}</div>
                                 <div className="text-[10px] font-bold">{s.v}</div>
                              </div>
                            ))}
                         </div>
                         <div className="space-y-2">
                            <div className="flex justify-between text-[6px] text-zinc-500 uppercase font-bold"><span>STAMINA</span><span>{gameState.activeHero.stamina}/{gameState.activeHero.maxStamina}</span></div>
                            <div className="h-3 bg-zinc-950 pixel-border border-zinc-800 overflow-hidden"><div className="bg-red-600 h-full transition-all duration-300" style={{ width: `${(gameState.activeHero.stamina / gameState.activeHero.maxStamina) * 100}%` }}></div></div>
                         </div>
                      </div>
                      <div className="flex flex-col gap-6 justify-center">
                         <button onClick={startBattle} disabled={gameState.activeHero.stamina <= 0 || isPreparingBattle} className="bg-green-800 py-14 pixel-button hover:bg-green-700 border-white border-4 font-bold tracking-widest text-[20px] uppercase shadow-lg">Entrar na Masmorra</button>
                      </div>
                   </div>
                 )}
              </div>
            )}
            {/* Additional views (marketplace, rankings, analytics) would follow here similarly... */}
          </main>
        </>
      )}
    </div>
  );
}

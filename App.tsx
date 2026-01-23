import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, CLASS_METADATA, getPixelAvatar } from './constants';
import { getNarratorCommentary, generatePixelArtImage } from './services/geminiService';

const DEFAULT_STATE: GameState = { 
  tokens: 5000, activeHero: null, inventory: [], marketplaceListings: [],
  album: {}, totalBattles: 0, walletAddress: null, hasClaimedAirdrop: false,
  rankingPoints: 0, seasonPool: 50000,
  analytics: { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('arcana_v4_save');
      if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_STATE;
  });

  const [view, setView] = useState<'home' | 'town' | 'arena' | 'mines'>('home');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });

  useEffect(() => {
    localStorage.setItem('arcana_v4_save', JSON.stringify(gameState));
  }, [gameState]);

  const connectWallet = async () => {
    setIsActionLoading(true);
    // Simulação de delay de conexão para feedback visual
    await new Promise(r => setTimeout(r, 800));
    setGameState(prev => ({ ...prev, walletAddress: "0x" + Math.random().toString(16).slice(2, 10) }));
    setView('town');
    setIsActionLoading(false);
  };

  const forgeHero = async () => {
    if (gameState.tokens < PACK_COST) return alert("Tokens insuficientes!");
    
    setIsActionLoading(true);
    const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
    const chosenClass = classes[Math.floor(Math.random() * classes.length)];
    
    // Prompt ultra-detalhado baseado na referência enviada pelo usuário
    const prompt = CLASS_METADATA[chosenClass].prompt + " High quality pixel art, 32-bit RPG style, detailed shadows, vibrant colors, fantasy background.";
    const imageUrl = await generatePixelArtImage(prompt);
    
    const newHero: Card = {
      id: Math.random().toString(36).substr(2, 9),
      name: `${chosenClass} Lendário`,
      rarity: Rarity.EPIC,
      characterClass: chosenClass,
      str: 25, dex: 25, con: 25, hp: 120, maxHp: 120,
      stamina: 10, maxStamina: 10, 
      image: imageUrl || getPixelAvatar(chosenClass + Date.now()),
      isRolling: false
    };

    setGameState(prev => ({
      ...prev,
      tokens: prev.tokens - PACK_COST,
      inventory: [newHero, ...prev.inventory],
      activeHero: prev.activeHero || newHero
    }));
    setIsActionLoading(false);
  };

  const startBattle = async () => {
    if(gameState.inventory.length === 0) return alert("Forje um herói primeiro!");
    setIsActionLoading(true);
    
    const baseEnemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyArt = await generatePixelArtImage(baseEnemy.prompt + " 32-bit pixel art, menacing monster portrait.");
    
    setBattle({ 
      enemy: {
        ...baseEnemy, 
        maxHp: baseEnemy.hp, 
        image: enemyArt || getPixelAvatar(baseEnemy.name)
      }, 
      logs: [`Um ${baseEnemy.name} surgiu das profundezas!`], 
      isFinished: false, 
      playerHp: 100 
    });
    
    setView('arena');
    setIsActionLoading(false);
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished) return;
    const damage = Math.floor(Math.random() * 30) + 15;
    const isCritical = damage > 35;
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Você ataca com ferocidade: ${damage} de dano!`, ...prev.logs].slice(0, 5),
    }));

    getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, isCritical)
      .then(commentary => {
        setBattle(prev => ({
          ...prev,
          logs: [commentary, ...prev.logs].slice(0, 5),
          isFinished: prev.enemy ? prev.enemy.hp - damage <= 0 : true
        }));
      });

    if (battle.enemy!.hp - damage <= 0) {
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    }
  };

  if (view === 'home') {
    return (
      <div className="min-h-screen flex flex-col bg-black overflow-hidden relative">
        <div className="absolute top-0 left-0 w-full h-full bg-[radial-gradient(circle_at_center,rgba(220,38,38,0.1)_0%,transparent_70%)] pointer-events-none"></div>
        
        <header className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
          <div className="w-32 h-32 bg-red-600 pixel-border border-white flex items-center justify-center text-6xl font-black mb-12 float-anim shadow-[0_0_50px_rgba(220,38,38,0.4)]">A</div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
          <p className="text-[10px] md:text-[14px] text-zinc-400 max-w-2xl mx-auto leading-loose mb-16 uppercase tracking-widest">
            O primeiro RPG de Almas Digitais gerado por <span className="text-red-500 font-bold underline">IA em Tempo Real</span> na Avalanche.
          </p>
          <button 
            onClick={connectWallet} 
            disabled={isActionLoading}
            className="pixel-button bg-red-600 px-16 py-8 text-[14px] font-black uppercase hover:bg-red-500 shadow-2xl disabled:opacity-50"
          >
            {isActionLoading ? 'Sincronizando...' : 'Iniciar Jornada'}
          </button>
        </header>

        <footer className="py-12 bg-black/80 backdrop-blur-md border-t border-zinc-900 text-center text-[8px] text-zinc-600 uppercase tracking-[0.3em]">
          Avalanche Build Games 2024 • Powered by Gemini AI
        </footer>
      </div>
    );
  }

  return (
    <div className="min-h-screen text-white bg-black flex flex-col">
      <nav className="p-6 border-b-4 border-zinc-900 bg-black/90 backdrop-blur-sm flex justify-between items-center sticky top-0 z-50">
        <div className="text-[14px] text-red-600 font-black cursor-pointer logo-glow" onClick={() => setView('home')}>ARCANA</div>
        <div className="flex gap-10 items-center">
          <button onClick={() => setView('town')} className={`text-[10px] uppercase font-bold ${view === 'town' ? 'text-red-500' : 'text-zinc-500 hover:text-white'}`}>Vila</button>
          <button onClick={() => setView('mines')} className={`text-[10px] uppercase font-bold ${view === 'mines' ? 'text-green-500' : 'text-zinc-500 hover:text-white'}`}>Minas</button>
          <div className="px-5 py-3 bg-zinc-900 text-[10px] text-yellow-500 pixel-border border-zinc-800">
            🪙 {gameState.tokens.toFixed(0)}
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-6xl mx-auto p-6 md:p-12 w-full">
        {view === 'town' && (
          <div className="space-y-16 animate-in fade-in duration-700">
            <div className="flex flex-col md:flex-row gap-10 items-center bg-zinc-900/40 p-10 pixel-border border-zinc-800">
              <div className="flex-1 space-y-6">
                <h2 className="text-[14px] uppercase text-red-500 font-black">Forja de Almas 32-bit</h2>
                <p className="text-[9px] text-zinc-500 leading-relaxed uppercase">Utilize seus tokens para invocar heróis lendários com artes únicas geradas por inteligência artificial.</p>
                <button 
                  onClick={forgeHero} 
                  disabled={gameState.tokens < PACK_COST || isActionLoading}
                  className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-yellow-500 disabled:opacity-30"
                >
                  {isActionLoading ? 'Invocando Arte...' : `Invocar Herói (🪙${PACK_COST})`}
                </button>
              </div>
              <div className="w-full md:w-64 aspect-square bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center text-zinc-800 text-4xl">
                {isActionLoading ? <div className="w-full h-full loading-shimmer"></div> : "⚔️"}
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div onClick={startBattle} className="p-16 bg-red-950/10 pixel-border border-red-900 hover:bg-red-900/30 cursor-pointer text-center group transition-all">
                <h3 className="text-[12px] uppercase font-black text-red-500 group-hover:scale-110 transition-transform">Arena de Combate</h3>
                <p className="text-[8px] text-zinc-600 mt-4 uppercase">Enfrente monstros e ganhe tokens</p>
              </div>
              <div onClick={() => setView('mines')} className="p-16 bg-green-950/10 pixel-border border-green-900 hover:bg-green-900/30 cursor-pointer text-center group transition-all">
                <h3 className="text-[12px] uppercase font-black text-green-500 group-hover:scale-110 transition-transform">Minas de Tokens</h3>
                <p className="text-[8px] text-zinc-600 mt-4 uppercase">Farm passivo por herói</p>
              </div>
            </div>

            <div className="pt-10 border-t border-zinc-900">
              <h3 className="text-[10px] uppercase text-zinc-400 mb-10 tracking-[0.2em] font-black">Sua Coleção de Heróis ({gameState.inventory.length})</h3>
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8">
                {gameState.inventory.map(hero => (
                  <div key={hero.id} className="aspect-square bg-zinc-900 pixel-border border-zinc-800 overflow-hidden hover:border-red-600 transition-all cursor-help relative group">
                    <img src={hero.image} className="w-full h-full object-cover image-pixelated" alt={hero.name} />
                    <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] text-center p-2 uppercase font-bold">
                      {hero.name}
                    </div>
                  </div>
                ))}
                {gameState.inventory.length === 0 && (
                  <div className="col-span-full py-20 text-center text-zinc-700 text-[10px] uppercase">Sua guilda está vazia...</div>
                )}
              </div>
            </div>
          </div>
        )}

        {view === 'arena' && battle.enemy && (
          <div className="max-w-4xl mx-auto space-y-12 animate-in slide-in-from-bottom duration-500">
            <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center overflow-hidden shadow-2xl">
               <img src={battle.enemy.image} className="h-full w-full object-cover image-pixelated" alt="Inimigo" />
               <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent"></div>
               <div className="absolute bottom-10 left-10 right-10">
                  <div className="flex justify-between items-end mb-4">
                    <div className="text-[12px] uppercase font-black text-red-500 drop-shadow-md">{battle.enemy.name}</div>
                    <div className="text-[10px] font-bold text-zinc-400 uppercase">HP: {battle.enemy.hp} / {battle.enemy.maxHp}</div>
                  </div>
                  <div className="h-5 bg-zinc-900 border-2 border-zinc-700 p-0.5">
                    <div className="h-full bg-red-600 transition-all duration-500" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
                  </div>
               </div>
            </div>

            <div className="bg-zinc-900 p-8 h-56 overflow-y-auto pixel-border border-zinc-800 space-y-4">
               {battle.logs.map((l, i) => (
                 <div key={i} className={`text-[9px] uppercase leading-relaxed ${i === 0 ? 'text-white font-black' : 'text-zinc-500'}`}>
                   {i === 0 ? "> " : ""} {l}
                 </div>
               ))}
            </div>

            <div className="flex gap-6">
              {!battle.isFinished ? (
                <button 
                  onClick={handleAttack} 
                  className="flex-1 bg-red-600 p-10 pixel-button border-4 border-white text-[14px] font-black uppercase hover:bg-red-500 shadow-xl"
                >
                  Desferir Golpe!
                </button>
              ) : (
                <button 
                  onClick={() => setView('town')} 
                  className="flex-1 bg-zinc-800 p-10 pixel-button border-2 border-white text-[12px] font-black uppercase hover:bg-zinc-700"
                >
                  Retornar à Vila
                </button>
              )}
            </div>
          </div>
        )}

        {view === 'mines' && (
          <div className="text-center py-24 animate-in zoom-in duration-300">
            <h2 className="text-2xl text-green-500 mb-16 uppercase font-black tracking-tighter">Minas da Subnet</h2>
            <div className="p-20 bg-zinc-900/60 pixel-border border-green-900 max-w-2xl mx-auto backdrop-blur-xl relative">
               <div className="absolute -top-6 left-1/2 -translate-x-1/2 bg-green-600 px-6 py-2 text-[10px] font-bold uppercase">Ativo</div>
               <div className="text-[40px] font-black mb-10 text-green-400 drop-shadow-[0_0_15px_rgba(34,197,94,0.3)]">
                 🪙 { (gameState.inventory.length * 75).toFixed(0) } <span className="text-[14px] text-zinc-500">/ HR</span>
               </div>
               <p className="text-[9px] text-zinc-500 uppercase leading-loose mb-16 max-w-md mx-auto">
                 Seus {gameState.inventory.length} heróis estão processando blocos na Subnet e gerando tokens $ARC passivamente.
               </p>
               <button onClick={() => setView('town')} className="bg-zinc-800 px-16 py-8 text-[12px] pixel-button border-2 border-white uppercase font-black hover:bg-zinc-700">Recolher & Voltar</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
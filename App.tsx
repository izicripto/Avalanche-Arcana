
import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, getPixelAvatar } from './constants';
import { getNarratorCommentary } from './services/geminiService';
import { NetworkManager } from './services/networkManager';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    const saved = localStorage.getItem('arcana_v2_save');
    return saved ? JSON.parse(saved) : { 
      tokens: 2500, activeHero: null, inventory: [], marketplaceListings: [],
      album: {}, totalBattles: 0, walletAddress: null, hasClaimedAirdrop: false,
      rankingPoints: 0, seasonPool: 50000,
      analytics: { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 }
    };
  });

  const [view, setView] = useState<'home' | 'town' | 'arena' | 'mines'>('home');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });

  useEffect(() => {
    localStorage.setItem('arcana_v2_save', JSON.stringify(gameState));
  }, [gameState]);

  const connectWallet = async () => {
    try {
      // Fix: Access avalanche and ethereum providers using type assertion on window to resolve TS errors
      const provider = (window as any).avalanche || (window as any).ethereum;
      if (!provider) return alert("Core Wallet não detectada! Instale core.app");
      
      setIsActionLoading(true);
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      setGameState(prev => ({ ...prev, walletAddress: accounts[0] }));
      setView('town');
    } catch (err) {
      alert("Erro ao conectar");
    } finally {
      setIsActionLoading(false);
    }
  };

  const forgeHero = () => {
    if (gameState.tokens < PACK_COST) return alert("Tokens insuficientes!");
    const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
    const chosenClass = classes[Math.floor(Math.random() * classes.length)];
    const newHero: Card = {
      id: Math.random().toString(36).substr(2, 9),
      name: `${chosenClass} Arcana`,
      rarity: Rarity.COMMON,
      characterClass: chosenClass,
      str: 15, dex: 15, con: 15, hp: 100, maxHp: 100,
      stamina: 10, maxStamina: 10, image: getPixelAvatar(chosenClass + Date.now()),
      isRolling: false
    };
    setGameState(prev => ({
      ...prev,
      tokens: prev.tokens - PACK_COST,
      inventory: [newHero, ...prev.inventory],
      activeHero: prev.activeHero || newHero
    }));
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished) return;
    const damage = Math.floor(Math.random() * 20) + 5;
    const commentary = await getNarratorCommentary(gameState.activeHero!.characterClass, damage, damage > 18);
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [commentary, ...prev.logs].slice(0, 5),
      isFinished: prev.enemy!.hp - damage <= 0
    }));
  };

  // --- COMPONENTES DA HOME PAGE ---
  const HomeView = () => (
    <div className="min-h-screen flex flex-col">
      {/* Hero Section */}
      <section className="pt-20 pb-32 px-6 text-center bg-zinc-950 overflow-hidden relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[800px] h-[400px] bg-red-600/10 blur-[120px] rounded-full pointer-events-none"></div>
        
        <div className="relative z-10 max-w-4xl mx-auto">
          <div className="w-16 h-16 bg-red-600 mx-auto pixel-border border-white flex items-center justify-center text-3xl font-black mb-8 float-anim">A</div>
          <h1 className="text-2xl md:text-4xl font-black mb-6 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
          <p className="text-[8px] md:text-[10px] text-zinc-400 max-w-2xl mx-auto leading-loose mb-12 uppercase">
            Um RPG de fantasia pixelada construído para o programa <span className="text-white border-b-2 border-red-600">Avalanche Build Games</span>. 
            Domine a Subnet Arcana, colecione heróis NFT e farme tokens na economia descentralizada.
          </p>
          <div className="flex flex-wrap justify-center gap-6">
            <button onClick={connectWallet} className="pixel-button bg-red-600 px-8 py-5 text-[10px] font-bold uppercase hover:bg-red-500">
              {isActionLoading ? 'Conectando...' : 'Entrar no Reino'}
            </button>
            <a href="https://build.avax.network/build-games" target="_blank" className="pixel-button bg-zinc-800 px-8 py-5 text-[10px] font-bold uppercase hover:bg-zinc-700">
              Build Games Info
            </a>
          </div>
        </div>
      </section>

      {/* Info Sections */}
      <section className="bg-black py-20 px-6 border-t-4 border-zinc-900">
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
          
          <div className="card-gradient p-8 pixel-border border-zinc-800">
            <div className="text-yellow-500 text-xl mb-6">⚔️ ARENA PVE</div>
            <p className="text-[7px] text-zinc-500 leading-relaxed uppercase">
              Enfrente criaturas lendárias como Dragões de Gelo e Ogros das Montanhas. 
              Cada batalha é narrada em tempo real pela <strong>IA Gemini</strong>, criando uma experiência única de RPG.
            </p>
          </div>

          <div className="card-gradient p-8 pixel-border border-zinc-800">
            <div className="text-purple-500 text-xl mb-6">💎 NFT FORGE</div>
            <p className="text-[7px] text-zinc-500 leading-relaxed uppercase">
              Crie heróis únicos registrados na rede. 6 Classes distintas com atributos dinâmicos. 
              Raridades que variam de <strong>Comum a Lendário</strong>, impactando seu farm e poder de luta.
            </p>
          </div>

          <div className="card-gradient p-8 pixel-border border-zinc-800">
            <div className="text-green-500 text-xl mb-6">⛏️ MINAS DE $ARC</div>
            <p className="text-[7px] text-zinc-500 leading-relaxed uppercase">
              Sistema de Yield Farming integrado. Seus heróis NFT trabalham nas minas de Arcana para 
              gerar tokens <strong>$ARC</strong> passivamente enquanto você está offline.
            </p>
          </div>

        </div>
      </section>

      {/* Rarity & Stats Section */}
      <section className="bg-zinc-950 py-20 px-6 border-t-4 border-zinc-900">
        <div className="max-w-4xl mx-auto text-center">
          <h2 className="text-lg mb-12 uppercase text-zinc-300">Raridades & Poder</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="p-4 bg-zinc-900 border-2 border-zinc-500"><div className="text-[8px] mb-2">COMUM</div><div className="text-[6px] text-zinc-500">x1 FARM</div></div>
            <div className="p-4 bg-zinc-900 border-2 border-blue-500"><div className="text-[8px] mb-2 text-blue-400">RARO</div><div className="text-[6px] text-zinc-500">x2 FARM</div></div>
            <div className="p-4 bg-zinc-900 border-2 border-purple-500"><div className="text-[8px] mb-2 text-purple-400">ÉPICO</div><div className="text-[6px] text-zinc-500">x5 FARM</div></div>
            <div className="p-4 bg-zinc-900 border-2 border-orange-500 shadow-[0_0_15px_rgba(249,115,22,0.2)]"><div className="text-[8px] mb-2 text-orange-400">LENDÁRIO</div><div className="text-[6px] text-zinc-500">x12 FARM</div></div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="mt-auto py-12 px-6 bg-black border-t-4 border-zinc-900 text-center">
        <div className="text-[6px] text-zinc-700 uppercase tracking-widest">
          Build on Avalanche Arcana Subnet • 2024 • Pixel Quest
        </div>
      </footer>
    </div>
  );

  return (
    <div className="min-h-screen text-white">
      {view === 'home' && <HomeView />}

      {view !== 'home' && (
        <div className="flex flex-col min-h-screen">
          <nav className="p-4 border-b-4 border-zinc-900 bg-black flex justify-between items-center">
            <div className="text-[9px] text-red-600 font-black cursor-pointer" onClick={() => setView('home')}>ARCANA</div>
            <div className="flex gap-4 items-center">
              <button onClick={() => setView('town')} className="text-[7px] uppercase hover:text-red-500">Vila</button>
              <button onClick={() => setView('mines')} className="text-[7px] uppercase hover:text-red-500">Minas</button>
              <div className="px-3 py-1 bg-zinc-900 text-[7px] text-yellow-500 pixel-border border-zinc-800">
                🪙 {gameState.tokens.toFixed(0)}
              </div>
            </div>
          </nav>

          <main className="flex-1 p-6 md:p-12 max-w-4xl mx-auto w-full">
            {view === 'town' && (
              <div className="space-y-12 text-center">
                <div className="bg-zinc-900 p-10 pixel-border border-zinc-800 max-w-md mx-auto">
                  <h2 className="text-[10px] mb-6 uppercase text-zinc-400">O Forjador de Almas</h2>
                  <button onClick={forgeHero} className="w-full bg-yellow-600 p-6 pixel-button border-4 border-white text-[9px] font-bold uppercase hover:bg-yellow-500">
                    Forjar Herói (🪙{PACK_COST})
                  </button>
                </div>
                
                <div className="grid grid-cols-2 gap-6">
                  <div onClick={() => {
                    if(!gameState.activeHero) return alert("Crie um herói primeiro!");
                    const e = ENEMIES[0];
                    setBattle({ enemy: {...e, maxHp: e.hp, image: getPixelAvatar(e.name)}, logs: ["Ogro apareceu!"], isFinished: false, playerHp: 100 });
                    setView('arena');
                  }} className="p-10 bg-red-950/20 pixel-border border-red-900 hover:bg-red-900/40 cursor-pointer">
                    <span className="text-[9px] uppercase font-bold">Ir para Arena</span>
                  </div>
                  <div onClick={() => setView('mines')} className="p-10 bg-green-950/20 pixel-border border-green-900 hover:bg-green-900/40 cursor-pointer">
                    <span className="text-[9px] uppercase font-bold">Ir para Minas</span>
                  </div>
                </div>
              </div>
            )}

            {view === 'arena' && battle.enemy && (
              <div className="space-y-8 animate-in fade-in">
                <div className="aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center relative">
                   <img src={battle.enemy.image} className="h-48 float-anim" />
                   <div className="absolute bottom-6 left-6 right-6 h-4 bg-zinc-900 border-2 border-zinc-800">
                      <div className="h-full bg-red-600 transition-all" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
                   </div>
                </div>
                <div className="bg-zinc-900 p-6 h-40 overflow-y-auto text-[6px] uppercase space-y-4">
                   {battle.logs.map((l, i) => <div key={i} className={i === 0 ? 'text-red-400' : 'text-zinc-600'}>{l}</div>)}
                </div>
                <button onClick={handleAttack} disabled={battle.isFinished} className="w-full bg-red-600 p-6 pixel-button border-4 border-white text-[10px] font-bold uppercase disabled:opacity-50">
                   {battle.isFinished ? "VITÓRIA!" : "Atacar Criatura"}
                </button>
                {battle.isFinished && <button onClick={() => setView('town')} className="w-full mt-4 text-[7px] uppercase">Voltar</button>}
              </div>
            )}

            {view === 'mines' && (
              <div className="text-center py-20">
                <h2 className="text-lg text-yellow-500 mb-8 uppercase">Minas de Arcana</h2>
                <div className="p-10 bg-zinc-900 pixel-border border-zinc-800 max-w-sm mx-auto">
                   <div className="text-[14px] font-black mb-4">🪙 { (gameState.inventory.length * 5).toFixed(0) } / HORA</div>
                   <div className="text-[6px] text-zinc-500 uppercase">Baseado em seus {gameState.inventory.length} heróis</div>
                </div>
              </div>
            )}
          </main>
        </div>
      )}
    </div>
  );
}

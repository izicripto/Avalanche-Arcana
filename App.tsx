
import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, getPixelAvatar } from './constants';
import { getNarratorCommentary } from './services/geminiService';
import { NetworkManager } from './services/networkManager';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('arcana_v2_save');
      if (saved) return JSON.parse(saved);
    } catch (e) {
      console.error("Failed to load save", e);
    }
    return { 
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
      const provider = (window as any).avalanche || (window as any).ethereum;
      if (!provider) return alert("Core Wallet não detectada! Por favor, instale core.app para jogar.");
      
      setIsActionLoading(true);
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      
      // Tentativa de troca de rede opcional
      try {
        await NetworkManager.ensureCorrectNetwork(false); 
      } catch (e) {}

      setGameState(prev => ({ ...prev, walletAddress: accounts[0] }));
      setView('town');
    } catch (err) {
      console.error("Connection error", err);
      alert("Erro ao conectar carteira.");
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
    const commentary = await getNarratorCommentary(gameState.activeHero?.characterClass || 'Guerreiro', damage, damage > 18);
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [commentary, ...prev.logs].slice(0, 5),
      isFinished: prev.enemy!.hp - damage <= 0
    }));

    if (battle.enemy!.hp - damage <= 0) {
      setGameState(prev => ({ ...prev, tokens: prev.tokens + battle.enemy!.reward }));
    }
  };

  // --- HOME PAGE INFORMATIVA ---
  if (view === 'home') {
    return (
      <div className="min-h-screen flex flex-col">
        {/* Header Hero */}
        <header className="pt-24 pb-32 px-6 text-center bg-zinc-950 relative overflow-hidden border-b border-zinc-900">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-red-600/5 blur-[150px] rounded-full pointer-events-none"></div>
          
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="w-20 h-20 bg-red-600 mx-auto pixel-border border-white flex items-center justify-center text-4xl font-black mb-10 float-anim">A</div>
            <h1 className="text-3xl md:text-5xl font-black mb-8 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
            <p className="text-[9px] md:text-[11px] text-zinc-400 max-w-3xl mx-auto leading-loose mb-16 uppercase tracking-wide">
              Um ecossistema RPG pixelado construído para o programa <span className="text-white border-b-2 border-red-600">Avalanche Build Games</span>. 
              Combine o poder da IA generativa com a velocidade das Subnets para forjar sua lenda.
            </p>
            <div className="flex flex-wrap justify-center gap-8">
              <button 
                onClick={connectWallet} 
                className="pixel-button bg-red-600 px-10 py-6 text-[11px] font-bold uppercase hover:bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.3)]"
              >
                {isActionLoading ? 'Conectando...' : 'Iniciar Aventura'}
              </button>
              <a 
                href="https://build.avax.network/build-games" 
                target="_blank" 
                rel="noreferrer"
                className="pixel-button bg-zinc-800 px-10 py-6 text-[11px] font-bold uppercase hover:bg-zinc-700"
              >
                Learn More
              </a>
            </div>
          </div>
        </header>

        {/* Game Features */}
        <section className="bg-black py-24 px-6">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-12">
            
            <div className="card-gradient p-10 pixel-border border-zinc-800 group hover:border-red-600 transition-colors">
              <div className="text-yellow-500 text-2xl mb-8">⚔️ PVE ARENA</div>
              <p className="text-[8px] text-zinc-400 leading-relaxed uppercase">
                Batalhe contra monstros temíveis em uma arena dinâmica. Cada golpe e contra-ataque é 
                narrado pela <strong>IA Gemini</strong>, trazendo vida e contexto épico para cada combate pixelado.
              </p>
            </div>

            <div className="card-gradient p-10 pixel-border border-zinc-800 group hover:border-purple-600 transition-colors">
              <div className="text-purple-500 text-2xl mb-8">💎 NFT HEROES</div>
              <p className="text-[8px] text-zinc-400 leading-relaxed uppercase">
                Seus personagens são ativos digitais reais. Forje heróis com 6 classes diferentes e raridades 
                que definem seu potencial de combate e eficiência econômica na Subnet.
              </p>
            </div>

            <div className="card-gradient p-10 pixel-border border-zinc-800 group hover:border-green-600 transition-colors">
              <div className="text-green-500 text-2xl mb-8">⛏️ TOKEN FARM</div>
              <p className="text-[8px] text-zinc-400 leading-relaxed uppercase">
                Expanda sua guilda e envie heróis para as <strong>Minas de $ARC</strong>. Farme tokens passivamente 
                com base no poder acumulado de sua coleção NFT, alimentando o ciclo econômico do jogo.
              </p>
            </div>

          </div>
        </section>

        {/* Economy Details */}
        <section className="bg-zinc-950 py-24 px-6 border-y border-zinc-900">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-xl mb-16 uppercase text-zinc-200 tracking-widest font-bold">Raridades & Yield</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div className="p-6 bg-zinc-900 pixel-border border-zinc-700">
                <div className="text-[10px] mb-4 text-zinc-400 font-bold">COMUM</div>
                <div className="text-[7px] text-zinc-600 uppercase">Multiplicador: 1x</div>
              </div>
              <div className="p-6 bg-zinc-900 pixel-border border-blue-900">
                <div className="text-[10px] mb-4 text-blue-400 font-bold">RARO</div>
                <div className="text-[7px] text-zinc-600 uppercase">Multiplicador: 2x</div>
              </div>
              <div className="p-6 bg-zinc-900 pixel-border border-purple-900">
                <div className="text-[10px] mb-4 text-purple-400 font-bold">ÉPICO</div>
                <div className="text-[7px] text-zinc-600 uppercase">Multiplicador: 5x</div>
              </div>
              <div className="p-6 bg-zinc-900 pixel-border border-orange-900 shadow-[0_0_20px_rgba(234,88,12,0.15)]">
                <div className="text-[10px] mb-4 text-orange-400 font-bold">LENDÁRIO</div>
                <div className="text-[7px] text-zinc-600 uppercase">Multiplicador: 12x</div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-16 px-6 bg-black text-center border-t border-zinc-900">
          <div className="text-[8px] text-zinc-600 uppercase tracking-widest leading-loose">
            Construído para Avalanche Build Games 2024<br/>
            Tecnologia: React 19 + Gemini 3 + Avalanche Subnet
          </div>
        </footer>
      </div>
    );
  }

  // --- GAME VIEW (LOGGED IN) ---
  return (
    <div className="min-h-screen text-white bg-black">
      <nav className="p-6 border-b-4 border-zinc-900 bg-black/80 backdrop-blur-sm flex justify-between items-center sticky top-0 z-50">
        <div className="text-[11px] text-red-600 font-black cursor-pointer logo-glow" onClick={() => setView('home')}>ARCANA</div>
        <div className="flex gap-8 items-center">
          <button onClick={() => setView('town')} className={`text-[8px] uppercase hover:text-red-500 transition-colors ${view === 'town' ? 'text-red-500' : ''}`}>Vila</button>
          <button onClick={() => setView('mines')} className={`text-[8px] uppercase hover:text-red-500 transition-colors ${view === 'mines' ? 'text-red-500' : ''}`}>Minas</button>
          <div className="px-4 py-2 bg-zinc-900 text-[8px] text-yellow-500 pixel-border border-zinc-800 flex items-center gap-2">
            🪙 <span>{gameState.tokens.toFixed(0)}</span>
          </div>
        </div>
      </nav>

      <main className="max-w-4xl mx-auto p-6 md:p-12 min-h-[calc(100vh-80px)]">
        {view === 'town' && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-4">
            <div className="text-center bg-zinc-900/40 p-12 pixel-border border-zinc-800 max-w-xl mx-auto">
              <h2 className="text-[12px] mb-8 uppercase text-zinc-400 tracking-widest font-bold">Forja de Almas</h2>
              <div className="mb-10 text-[7px] text-zinc-500 uppercase leading-relaxed">
                Gaste 1000 tokens para invocar um herói aleatório na rede Avalanche.
              </div>
              <button 
                onClick={forgeHero} 
                disabled={gameState.tokens < PACK_COST}
                className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[10px] font-black uppercase hover:bg-yellow-500 disabled:opacity-30 transition-all shadow-xl"
              >
                Forjar Herói (🪙{PACK_COST})
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div onClick={() => {
                if(gameState.inventory.length === 0) return alert("Você precisa forjar um herói primeiro!");
                const e = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
                setBattle({ enemy: {...e, maxHp: e.hp, image: getPixelAvatar(e.name)}, logs: [`Um ${e.name} surgiu das sombras!`], isFinished: false, playerHp: 100 });
                setView('arena');
              }} className="p-12 bg-red-950/20 pixel-border border-red-900 hover:bg-red-900/40 cursor-pointer group transition-all">
                <h3 className="text-[10px] uppercase font-black text-red-500 mb-4">Entrar na Arena</h3>
                <p className="text-[6px] text-zinc-600 uppercase">Enfrente monstros e ganhe recompensas em tokens.</p>
              </div>
              <div onClick={() => setView('mines')} className="p-12 bg-green-950/20 pixel-border border-green-900 hover:bg-green-900/40 cursor-pointer group transition-all">
                <h3 className="text-[10px] uppercase font-black text-green-500 mb-4">Minas Arcana</h3>
                <p className="text-[6px] text-zinc-600 uppercase">Seus heróis trabalham para gerar lucro passivo.</p>
              </div>
            </div>

            {/* Inventário Rápido */}
            <div className="pt-10">
              <h3 className="text-[8px] uppercase text-zinc-500 mb-6 tracking-widest">Sua Guilda ({gameState.inventory.length})</h3>
              <div className="flex flex-wrap gap-4">
                {gameState.inventory.map(hero => (
                  <div key={hero.id} className="w-16 h-16 bg-zinc-900 pixel-border border-zinc-800 p-1">
                    <img src={hero.image} className="w-full h-full image-pixelated" title={hero.name} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'arena' && battle.enemy && (
          <div className="space-y-10 animate-in fade-in">
            <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center overflow-hidden">
               <div className="absolute inset-0 bg-red-900/5 animate-pulse"></div>
               <img src={battle.enemy.image} className="h-56 relative z-10 float-anim image-pixelated" />
               <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-20">
                  <div className="bg-black/80 px-4 py-2 border border-red-600 text-[7px] uppercase font-bold">{battle.enemy.name}</div>
                  <div className="bg-black/80 px-4 py-2 border border-yellow-600 text-[7px] uppercase font-bold">Reward: 🪙{battle.enemy.reward}</div>
               </div>
               <div className="absolute bottom-8 left-10 right-10 h-6 bg-zinc-900 border-2 border-zinc-800 z-20">
                  <div className="h-full bg-red-600 transition-all duration-700" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
               </div>
            </div>

            <div className="bg-zinc-900/80 p-8 h-48 overflow-y-auto pixel-border border-zinc-800">
               <div className="space-y-4">
                 {battle.logs.map((l, i) => (
                   <div key={i} className={`text-[7px] uppercase leading-relaxed ${i === 0 ? 'text-red-400 font-bold' : 'text-zinc-500'}`}>
                     {i === 0 ? '> ' : ''}{l}
                   </div>
                 ))}
               </div>
            </div>

            <div className="flex flex-col gap-4">
              {!battle.isFinished ? (
                <button 
                  onClick={handleAttack} 
                  className="w-full bg-red-600 p-8 pixel-button border-4 border-white text-[11px] font-black uppercase hover:bg-red-500 shadow-2xl"
                >
                  Desferir Golpe!
                </button>
              ) : (
                <div className="space-y-6 text-center animate-in zoom-in-95">
                  <div className="text-yellow-500 text-[12px] font-black uppercase mb-4">Vitória Alcançada!</div>
                  <button onClick={() => setView('town')} className="w-full bg-zinc-800 p-6 pixel-button border-2 border-white text-[9px] font-bold uppercase hover:bg-zinc-700">
                    Retornar à Vila
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'mines' && (
          <div className="text-center py-16 animate-in fade-in">
            <h2 className="text-xl text-yellow-500 mb-12 uppercase font-black tracking-widest">Minas de Arcana</h2>
            <div className="p-16 bg-zinc-900/50 pixel-border border-yellow-800 max-w-xl mx-auto backdrop-blur-sm relative">
               <div className="absolute -top-4 -left-4 w-8 h-8 bg-yellow-600 pixel-border border-white"></div>
               <div className="text-[20px] font-black text-white mb-6">🪙 { (gameState.inventory.length * 15).toFixed(0) } / HORA</div>
               <div className="text-[8px] text-zinc-500 uppercase leading-loose mb-10">
                 Sua operação de mineração está ativa utilizando {gameState.inventory.length} heróis da sua guilda.
               </div>
               <button onClick={() => setView('town')} className="bg-zinc-800 px-10 py-5 text-[8px] pixel-button border-2 border-white uppercase hover:bg-zinc-700">
                  Voltar para Gestão
               </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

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
    const commentary = await getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, damage > 18);
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [commentary, ...prev.logs].slice(0, 5),
      isFinished: prev.enemy!.hp - damage <= 0
    }));

    if (battle.enemy!.hp - damage <= 0) {
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    }
  };

  // --- COMPONENTE DA HOME PAGE ---
  if (view === 'home') {
    return (
      <div className="min-h-screen flex flex-col bg-black overflow-y-auto">
        {/* Top Hero Section */}
        <section className="pt-24 pb-32 px-6 text-center bg-zinc-950 relative border-b border-zinc-900">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1000px] h-[500px] bg-red-600/10 blur-[150px] rounded-full pointer-events-none"></div>
          
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="w-24 h-24 bg-red-600 mx-auto pixel-border border-white flex items-center justify-center text-5xl font-black mb-12 float-anim shadow-[0_0_30px_rgba(220,38,38,0.5)]">A</div>
            <h1 className="text-3xl md:text-5xl font-black mb-8 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
            <p className="text-[10px] md:text-[12px] text-zinc-400 max-w-3xl mx-auto leading-loose mb-16 uppercase tracking-widest">
              Pixel RPG de nova geração construído para o <span className="text-red-500 font-bold underline">Avalanche Build Games</span>. 
              Subnets, NFTs dinâmicos e Narração por IA Gemini.
            </p>
            <div className="flex flex-wrap justify-center gap-10">
              <button 
                onClick={connectWallet} 
                className="pixel-button bg-red-600 px-12 py-7 text-[12px] font-bold uppercase hover:bg-red-500 shadow-[0_0_20px_rgba(220,38,38,0.4)]"
              >
                {isActionLoading ? 'Carregando...' : 'Iniciar Aventura'}
              </button>
              <a 
                href="https://build.avax.network/build-games" 
                target="_blank" 
                rel="noreferrer"
                className="pixel-button bg-zinc-800 px-12 py-7 text-[12px] font-bold uppercase hover:bg-zinc-700"
              >
                Docs do Projeto
              </a>
            </div>
          </div>
        </section>

        {/* Info Grid */}
        <section className="bg-black py-24 px-6 border-b border-zinc-900">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
            <div className="card-gradient p-10 pixel-border border-zinc-800 hover:border-red-600 transition-all group">
              <div className="text-yellow-500 text-3xl mb-8 group-hover:scale-110 transition-transform">⚔️</div>
              <h3 className="text-red-500 text-[12px] mb-6 font-bold uppercase">Arena Inteligente</h3>
              <p className="text-[8px] text-zinc-500 leading-relaxed uppercase">
                Cada combate é processado pela API Google Gemini, que cria narrações contextuais 
                para seus golpes críticos, tornando cada vitória inesquecível.
              </p>
            </div>

            <div className="card-gradient p-10 pixel-border border-zinc-800 hover:border-purple-600 transition-all group">
              <div className="text-purple-500 text-3xl mb-8 group-hover:scale-110 transition-transform">💎</div>
              <h3 className="text-purple-500 text-[12px] mb-6 font-bold uppercase">NFT Forge</h3>
              <p className="text-[8px] text-zinc-500 leading-relaxed uppercase">
                Seus heróis são tokens na Avalanche. 6 classes com atributos que definem 
                seu sucesso em batalhas e na extração de recursos na rede.
              </p>
            </div>

            <div className="card-gradient p-10 pixel-border border-zinc-800 hover:border-green-600 transition-all group">
              <div className="text-green-500 text-3xl mb-8 group-hover:scale-110 transition-transform">⛏️</div>
              <h3 className="text-green-500 text-[12px] mb-6 font-bold uppercase">Mineração $ARC</h3>
              <p className="text-[8px] text-zinc-500 leading-relaxed uppercase">
                Um sistema de farm passivo onde seus heróis geram tokens $ARC por hora. 
                Quanto maior a raridade da sua guilda, maior o seu rendimento.
              </p>
            </div>
          </div>
        </section>

        {/* Rarities Section */}
        <section className="bg-zinc-950 py-24 px-6">
          <div className="max-w-4xl mx-auto text-center">
            <h2 className="text-lg mb-16 uppercase text-zinc-300 font-bold">Sistema de Raridades</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
              <div className="p-8 bg-zinc-900 pixel-border border-zinc-600">
                <div className="text-[10px] text-zinc-400 font-bold mb-4">COMUM</div>
                <div className="text-[6px] text-zinc-500 uppercase">Yield Base</div>
              </div>
              <div className="p-8 bg-zinc-900 pixel-border border-blue-900">
                <div className="text-[10px] text-blue-400 font-bold mb-4">RARO</div>
                <div className="text-[6px] text-zinc-500 uppercase">Yield x2</div>
              </div>
              <div className="p-8 bg-zinc-900 pixel-border border-purple-900">
                <div className="text-[10px] text-purple-400 font-bold mb-4">ÉPICO</div>
                <div className="text-[6px] text-zinc-500 uppercase">Yield x5</div>
              </div>
              <div className="p-8 bg-zinc-900 pixel-border border-orange-900 shadow-[0_0_20px_rgba(234,88,12,0.2)]">
                <div className="text-[10px] text-orange-400 font-bold mb-4">LENDÁRIO</div>
                <div className="text-[6px] text-zinc-500 uppercase">Yield x12</div>
              </div>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="py-20 px-6 bg-black border-t border-zinc-900 text-center">
          <div className="text-[8px] text-zinc-700 uppercase tracking-widest leading-loose">
            © 2024 Avalanche Arcana Project<br/>
            Construído para a comunidade de desenvolvedores Avalanche
          </div>
        </footer>
      </div>
    );
  }

  // --- GAMEPLAY VIEW ---
  return (
    <div className="min-h-screen text-white bg-black flex flex-col">
      <nav className="p-6 border-b-4 border-zinc-900 bg-black/90 backdrop-blur-sm flex justify-between items-center sticky top-0 z-50">
        <div className="text-[12px] text-red-600 font-black cursor-pointer logo-glow" onClick={() => setView('home')}>ARCANA</div>
        <div className="flex gap-8 items-center">
          <button onClick={() => setView('town')} className={`text-[8px] uppercase ${view === 'town' ? 'text-red-500' : 'text-zinc-400'}`}>Vila</button>
          <button onClick={() => setView('mines')} className={`text-[8px] uppercase ${view === 'mines' ? 'text-green-500' : 'text-zinc-400'}`}>Minas</button>
          <div className="px-4 py-2 bg-zinc-900 text-[8px] text-yellow-500 pixel-border border-zinc-800">
            🪙 <span>{gameState.tokens.toFixed(0)}</span>
          </div>
        </div>
      </nav>

      <main className="flex-1 max-w-5xl mx-auto p-6 md:p-12 w-full">
        {view === 'town' && (
          <div className="space-y-16 animate-in fade-in slide-in-from-bottom-4">
            <div className="text-center bg-zinc-900/60 p-12 pixel-border border-zinc-800 max-w-xl mx-auto">
              <h2 className="text-[12px] mb-8 uppercase text-zinc-200 tracking-widest font-black">Forja de Almas</h2>
              <div className="mb-10 text-[7px] text-zinc-500 uppercase leading-relaxed">
                Invoque um herói NFT lendário na rede Avalanche.
              </div>
              <button 
                onClick={forgeHero} 
                disabled={gameState.tokens < PACK_COST}
                className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[11px] font-black uppercase hover:bg-yellow-500 disabled:opacity-30 transition-all"
              >
                Forjar Herói (🪙{PACK_COST})
              </button>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              <div onClick={() => {
                if(gameState.inventory.length === 0) return alert("Forje um herói primeiro!");
                const e = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
                setBattle({ enemy: {...e, maxHp: e.hp, image: getPixelAvatar(e.name)}, logs: [`Um ${e.name} surgiu!`], isFinished: false, playerHp: 100 });
                setView('arena');
              }} className="p-12 bg-red-950/20 pixel-border border-red-900 hover:bg-red-900/40 cursor-pointer group transition-all">
                <h3 className="text-[11px] uppercase font-black text-red-500 mb-4">Entrar na Arena</h3>
                <p className="text-[7px] text-zinc-600 uppercase">Enfrente monstros e ganhe tokens ARC.</p>
              </div>
              <div onClick={() => setView('mines')} className="p-12 bg-green-950/20 pixel-border border-green-900 hover:bg-green-900/40 cursor-pointer group transition-all">
                <h3 className="text-[11px] uppercase font-black text-green-500 mb-4">Minas Arcana</h3>
                <p className="text-[7px] text-zinc-600 uppercase">Seus heróis coletam recursos passivos.</p>
              </div>
            </div>

            <div className="pt-10 border-t border-zinc-900">
              <h3 className="text-[9px] uppercase text-zinc-500 mb-8 tracking-widest">Sua Guilda ({gameState.inventory.length})</h3>
              <div className="flex flex-wrap gap-6">
                {gameState.inventory.map(hero => (
                  <div key={hero.id} className="w-20 h-20 bg-zinc-900 pixel-border border-zinc-800 p-2 hover:border-white transition-colors">
                    <img src={hero.image} className="w-full h-full image-pixelated" title={hero.name} />
                  </div>
                ))}
                {gameState.inventory.length === 0 && <div className="text-[6px] text-zinc-700 uppercase">Nenhum herói recrutado ainda...</div>}
              </div>
            </div>
          </div>
        )}

        {view === 'arena' && battle.enemy && (
          <div className="space-y-10 animate-in fade-in">
            <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center overflow-hidden">
               <img src={battle.enemy.image} className="h-64 relative z-10 float-anim image-pixelated" />
               <div className="absolute top-6 left-6 right-6 flex justify-between items-center z-20">
                  <div className="bg-black/90 px-4 py-2 border border-red-600 text-[8px] uppercase font-bold">{battle.enemy.name}</div>
                  <div className="bg-black/90 px-4 py-2 border border-yellow-600 text-[8px] uppercase font-bold">Reward: 🪙{battle.enemy.reward}</div>
               </div>
               <div className="absolute bottom-8 left-10 right-10 h-6 bg-zinc-900 border-2 border-zinc-800 z-20">
                  <div className="h-full bg-red-600 transition-all duration-700" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
               </div>
            </div>

            <div className="bg-zinc-900 p-8 h-48 overflow-y-auto pixel-border border-zinc-800">
               <div className="space-y-4">
                 {battle.logs.map((l, i) => (
                   <div key={i} className={`text-[8px] uppercase leading-relaxed ${i === 0 ? 'text-red-400 font-bold' : 'text-zinc-600'}`}>
                     {i === 0 ? '> ' : ''}{l}
                   </div>
                 ))}
               </div>
            </div>

            <div className="flex flex-col gap-6">
              {!battle.isFinished ? (
                <button 
                  onClick={handleAttack} 
                  className="w-full bg-red-600 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-red-500"
                >
                  Atacar!
                </button>
              ) : (
                <div className="text-center animate-in zoom-in-95">
                  <div className="text-yellow-500 text-[14px] font-black uppercase mb-8 tracking-widest">Vitória Épica!</div>
                  <button onClick={() => setView('town')} className="w-full bg-zinc-800 p-8 pixel-button border-2 border-white text-[10px] font-bold uppercase">
                    Voltar para Vila
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        {view === 'mines' && (
          <div className="text-center py-20 animate-in fade-in">
            <h2 className="text-xl text-green-500 mb-12 uppercase font-black tracking-widest">Mina Central ARC</h2>
            <div className="p-20 bg-zinc-900/60 pixel-border border-green-800 max-w-xl mx-auto backdrop-blur-sm">
               <div className="text-[28px] font-black text-white mb-8">🪙 { (gameState.inventory.length * 15).toFixed(0) } / HR</div>
               <div className="text-[10px] text-zinc-500 uppercase leading-loose mb-12">
                 Seus heróis estão extraindo Arcana da Subnet em tempo real.
               </div>
               <button onClick={() => setView('town')} className="bg-zinc-800 px-12 py-6 text-[10px] pixel-button border-2 border-white uppercase hover:bg-zinc-700">
                  Voltar ao Quartel
               </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
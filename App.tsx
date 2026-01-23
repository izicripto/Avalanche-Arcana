import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, getPixelAvatar } from './constants';
import { getNarratorCommentary } from './services/geminiService';
import { NetworkManager } from './services/networkManager';

const DEFAULT_STATE: GameState = { 
  tokens: 2500, activeHero: null, inventory: [], marketplaceListings: [],
  album: {}, totalBattles: 0, walletAddress: null, hasClaimedAirdrop: false,
  rankingPoints: 0, seasonPool: 50000,
  analytics: { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('arcana_v2_save');
      if (saved) {
        const parsed = JSON.parse(saved);
        return { ...DEFAULT_STATE, ...parsed };
      }
    } catch (e) {
      console.error("Failed to load save", e);
    }
    return DEFAULT_STATE;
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
      } catch (e) {
        console.warn("Network switch skipped");
      }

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
    const isCritical = damage > 18;
    
    // Mostra o log imediatamente antes da IA responder para não parecer travado
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Você causou ${damage} de dano!`, ...prev.logs].slice(0, 5),
    }));

    // Busca comentário da IA
    const commentary = await getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, isCritical);
    
    setBattle(prev => ({
      ...prev,
      logs: [commentary, ...prev.logs].slice(0, 5),
      isFinished: prev.enemy!.hp <= 0
    }));

    if (battle.enemy!.hp <= 0) {
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    }
  };

  if (view === 'home') {
    return (
      <div className="min-h-screen flex flex-col bg-black">
        <header className="pt-24 pb-32 px-6 text-center bg-zinc-950 relative border-b border-zinc-900">
          <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-[1000px] h-[500px] bg-red-600/10 blur-[150px] rounded-full pointer-events-none"></div>
          
          <div className="relative z-10 max-w-5xl mx-auto">
            <div className="w-24 h-24 bg-red-600 mx-auto pixel-border border-white flex items-center justify-center text-5xl font-black mb-12 float-anim shadow-[0_0_30px_rgba(220,38,38,0.3)]">A</div>
            <h1 className="text-3xl md:text-5xl font-black mb-8 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
            <p className="text-[10px] md:text-[12px] text-zinc-400 max-w-3xl mx-auto leading-loose mb-16 uppercase tracking-widest">
              RPG Pixel Art construído para o <span className="text-red-500 font-bold underline">Avalanche Build Games</span>.<br/>
              NFTs Dinâmicos, Subnets e Narrativa por Inteligência Artificial.
            </p>
            <div className="flex flex-wrap justify-center gap-10">
              <button onClick={connectWallet} className="pixel-button bg-red-600 px-12 py-7 text-[12px] font-bold uppercase hover:bg-red-500 shadow-lg">
                {isActionLoading ? 'Conectando...' : 'Entrar no Jogo'}
              </button>
            </div>
          </div>
        </header>

        <section className="bg-black py-24 px-6 border-b border-zinc-900">
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-16">
            <div className="card-gradient p-10 pixel-border border-zinc-800">
              <div className="text-yellow-500 text-3xl mb-8">⚔️ IA RPG MASTER</div>
              <p className="text-[8px] text-zinc-500 uppercase leading-relaxed">
                Google Gemini narra suas batalhas criando uma experiência única a cada turno.
              </p>
            </div>
            <div className="card-gradient p-10 pixel-border border-zinc-800">
              <div className="text-purple-500 text-3xl mb-8">💎 NFT HEROES</div>
              <p className="text-[8px] text-zinc-500 uppercase leading-relaxed">
                Heróis registrados na rede Avalanche com atributos e raridades evolutivas.
              </p>
            </div>
            <div className="card-gradient p-10 pixel-border border-zinc-800">
              <div className="text-green-500 text-3xl mb-8">⛏️ SUB-NET FARM</div>
              <p className="text-[8px] text-zinc-500 uppercase leading-relaxed">
                Mineração passiva de tokens $ARC baseada no poder total da sua guilda.
              </p>
            </div>
          </div>
        </section>

        <footer className="py-20 px-6 bg-black text-center">
          <div className="text-[8px] text-zinc-700 uppercase tracking-widest leading-loose">
            Avalanche Build Games 2024 • Desenvolvido com Core Wallet
          </div>
        </footer>
      </div>
    );
  }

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
          <div className="space-y-16 animate-in fade-in">
            <div className="text-center bg-zinc-900/60 p-12 pixel-border border-zinc-800 max-w-xl mx-auto">
              <h2 className="text-[12px] mb-8 uppercase text-zinc-200 font-black">Forja de Almas</h2>
              <button 
                onClick={forgeHero} 
                disabled={gameState.tokens < PACK_COST}
                className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[11px] font-black uppercase hover:bg-yellow-500 disabled:opacity-30"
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
              }} className="p-12 bg-red-950/20 pixel-border border-red-900 hover:bg-red-900/40 cursor-pointer text-center group">
                <h3 className="text-[11px] uppercase font-black text-red-500 group-hover:scale-110 transition-transform">Arena de Batalha</h3>
              </div>
              <div onClick={() => setView('mines')} className="p-12 bg-green-950/20 pixel-border border-green-900 hover:bg-green-900/40 cursor-pointer text-center group">
                <h3 className="text-[11px] uppercase font-black text-green-500 group-hover:scale-110 transition-transform">Minas de Token</h3>
              </div>
            </div>

            <div className="pt-10 border-t border-zinc-900">
              <h3 className="text-[9px] uppercase text-zinc-500 mb-8 tracking-widest">Sua Coleção ({gameState.inventory.length})</h3>
              <div className="flex flex-wrap gap-6">
                {gameState.inventory.map(hero => (
                  <div key={hero.id} className="w-20 h-20 bg-zinc-900 pixel-border border-zinc-800 p-2 hover:border-white transition-colors">
                    <img src={hero.image} className="w-full h-full image-pixelated" title={hero.name} />
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}

        {view === 'arena' && battle.enemy && (
          <div className="space-y-10">
            <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center">
               <img src={battle.enemy.image} className="h-64 float-anim image-pixelated" />
               <div className="absolute bottom-8 left-10 right-10 h-6 bg-zinc-900 border-2 border-zinc-800">
                  <div className="h-full bg-red-600 transition-all duration-700" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
               </div>
            </div>
            <div className="bg-zinc-900 p-8 h-48 overflow-y-auto pixel-border border-zinc-800">
               {battle.logs.map((l, i) => (
                 <div key={i} className={`text-[8px] uppercase mb-2 ${i === 0 ? 'text-red-400 font-bold' : 'text-zinc-600'}`}>{l}</div>
               ))}
            </div>
            {!battle.isFinished ? (
              <button onClick={handleAttack} className="w-full bg-red-600 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-red-500">Atacar Inimigo!</button>
            ) : (
              <button onClick={() => setView('town')} className="w-full bg-zinc-800 p-8 pixel-button border-2 border-white text-[10px] font-bold uppercase">Voltar à Vila</button>
            )}
          </div>
        )}

        {view === 'mines' && (
          <div className="text-center py-20">
            <h2 className="text-xl text-green-500 mb-12 uppercase font-black">Minas de Arcana</h2>
            <div className="p-20 bg-zinc-900/60 pixel-border border-green-800 max-w-xl mx-auto backdrop-blur-sm">
               <div className="text-[28px] font-black mb-8">🪙 { (gameState.inventory.length * 15).toFixed(0) } / HR</div>
               <div className="text-[8px] text-zinc-500 uppercase leading-loose mb-12">
                 Seus heróis estão trabalhando nas subnets para minerar tokens ARC.
               </div>
               <button onClick={() => setView('town')} className="bg-zinc-800 px-12 py-6 text-[10px] pixel-button border-2 border-white uppercase hover:bg-zinc-700">Voltar</button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
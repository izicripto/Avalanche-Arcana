import React, { useState, useEffect } from 'react';
import { ethers } from 'ethers';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { 
  PACK_COST, ENEMIES, CLASS_METADATA, getPixelAvatar,
  ARC_TOKEN_ADDRESS, HERO_NFT_ADDRESS, ERC20_ABI, NFT_ABI 
} from './constants';
import { getNarratorCommentary, generatePixelArtImage } from './services/geminiService';
import { NetworkManager } from './services/networkManager';

const DEFAULT_STATE: GameState = { 
  tokens: 5000, activeHero: null, inventory: [], marketplaceListings: [],
  album: {}, totalBattles: 0, walletAddress: null, hasClaimedAirdrop: false,
  rankingPoints: 0, seasonPool: 50000,
  analytics: { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('arcana_v7_save');
      if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_STATE;
  });

  const [view, setView] = useState<'home' | 'town' | 'arena' | 'mines'>('home');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });
  const [isHitting, setIsHitting] = useState(false);

  useEffect(() => {
    localStorage.setItem('arcana_v7_save', JSON.stringify(gameState));
  }, [gameState]);

  const getProviderAndSigner = async () => {
    const provider = new ethers.BrowserProvider((window as any).ethereum || (window as any).avalanche);
    const signer = await provider.getSigner();
    return { provider, signer };
  };

  const connectWallet = async () => {
    try {
      setIsActionLoading(true);
      const provider = (window as any).avalanche || (window as any).ethereum;
      if (!provider) {
        alert("Carteira não detectada!");
        return;
      }
      await NetworkManager.ensureCorrectNetwork(true);
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      setGameState(prev => ({ ...prev, walletAddress: accounts[0] }));
      setView('town');
    } catch (err) {
      console.error(err);
    } finally {
      setIsActionLoading(false);
    }
  };

  const burnHero = async () => {
    if (gameState.inventory.length === 0) return;
    if (!confirm("Sacrificar sua NFT atual para liberar espaço para uma nova invocação?")) return;

    try {
      setIsActionLoading(true);
      setTransactionStatus("Abrindo Ritual de Burn...");
      const { signer } = await getProviderAndSigner();
      
      // Simulação de transação real (placeholder de endereço real no burn)
      const nftContract = new ethers.Contract(HERO_NFT_ADDRESS, NFT_ABI, signer);
      
      setTransactionStatus("Destruindo Alma NFT...");
      await new Promise(r => setTimeout(r, 2000)); // Simula tempo de rede

      setGameState(prev => ({
        ...prev,
        inventory: [],
        activeHero: null,
        analytics: { ...prev.analytics, totalNftsBurned: prev.analytics.totalNftsBurned + 1 }
      }));
      
      setTransactionStatus("Espaço Purificado!");
    } catch (err: any) {
      alert("Falha no ritual.");
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const forgeHero = async () => {
    if (!gameState.walletAddress) return connectWallet();
    
    try {
      setIsActionLoading(true);
      setTransactionStatus("Invocando Mestre do Jogo...");

      const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
      const chosenClass = classes[Math.floor(Math.random() * classes.length)];
      
      setTransactionStatus(`Pintando ${chosenClass}...`);
      const imageUrl = await generatePixelArtImage(CLASS_METADATA[chosenClass].prompt);
      
      const newHero: Card = {
        id: Math.random().toString(36).substr(2, 9),
        name: `${chosenClass} de Arcana`,
        rarity: Rarity.LEGENDARY,
        characterClass: chosenClass,
        str: 30, dex: 30, con: 30, hp: 150, maxHp: 150,
        stamina: 10, maxStamina: 10, 
        image: imageUrl || getPixelAvatar(chosenClass + Date.now()),
        isRolling: false,
        owner: gameState.walletAddress
      };

      setGameState(prev => ({
        ...prev,
        inventory: [newHero],
        activeHero: newHero,
        analytics: { ...prev.analytics, totalNftsMinted: prev.analytics.totalNftsMinted + 1 }
      }));

      setTransactionStatus("Herói Invocado!");
    } catch (err: any) {
      alert("Falha na invocação.");
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const startBattle = async () => {
    if(gameState.inventory.length === 0) return alert("Invoque um herói primeiro!");
    setIsActionLoading(true);
    setTransactionStatus("Rastreando Inimigo...");
    
    const baseEnemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyArt = await generatePixelArtImage(baseEnemy.prompt);
    
    setBattle({ 
      enemy: { ...baseEnemy, maxHp: baseEnemy.hp, image: enemyArt || getPixelAvatar(baseEnemy.name) }, 
      logs: [`Um ${baseEnemy.name} surge das sombras!`], 
      isFinished: false, 
      playerHp: 100 
    });
    
    setView('arena');
    setIsActionLoading(false);
    setTransactionStatus(null);
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished) return;
    setIsHitting(true);
    setTimeout(() => setIsHitting(false), 300);

    const damage = Math.floor(Math.random() * 45) + 25;
    const isCrit = damage > 60;
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Você ataca! ${damage} de dano! ${isCrit ? 'CRÍTICO!' : ''}`, ...prev.logs].slice(0, 5),
    }));

    if (battle.enemy!.hp - damage <= 0) {
      setBattle(prev => ({ ...prev, isFinished: true, logs: ["O inimigo foi derrotado! Você coletou os espólios.", ...prev.logs] }));
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    } else {
      getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, isCrit)
        .then(msg => setBattle(prev => ({ ...prev, logs: [msg, ...prev.logs].slice(0, 5) })));
    }
  };

  return (
    <div className="min-h-screen text-white bg-black flex flex-col relative overflow-hidden">
      {/* Transaction Portal Overlay */}
      {transactionStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300">
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_var(--tw-gradient-stops))] from-red-900/20 via-transparent to-transparent"></div>
          <div className="p-16 pixel-border-gold bg-zinc-950 text-center space-y-10 max-w-md relative">
            <div className="w-20 h-20 border-b-4 border-r-4 border-red-600 rounded-full animate-spin mx-auto shadow-[0_0_30px_rgba(220,38,38,0.5)]"></div>
            <div className="space-y-4">
              <h3 className="text-[12px] uppercase font-black text-white tracking-[0.2em]">{transactionStatus}</h3>
              <p className="text-[8px] text-zinc-500 uppercase tracking-widest leading-loose">Comunicando com a Subnet Arcana...<br/>Sincronizando estados de alma.</p>
            </div>
          </div>
        </div>
      )}

      {view === 'home' ? (
        <header className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[600px] h-[600px] bg-red-950/20 blur-[120px] rounded-full"></div>
          <div className="w-40 h-40 bg-red-600 pixel-border border-white flex items-center justify-center text-7xl font-black mb-12 float-anim shadow-[0_0_60px_rgba(220,38,38,0.6)] z-20">A</div>
          <h1 className="text-5xl md:text-7xl font-black mb-8 logo-glow uppercase tracking-tighter z-20">Avalanche Arcana</h1>
          <p className="text-[10px] md:text-[12px] text-zinc-400 max-w-xl mx-auto leading-relaxed mb-16 uppercase tracking-[0.3em] font-bold z-20">
            O primeiro RPG Pixel Art NFT<br/>gerado inteiramente por IA na Testnet Fuji.
          </p>
          <button onClick={connectWallet} disabled={isActionLoading} className="pixel-button bg-red-600 px-20 py-10 text-[16px] font-black uppercase hover:bg-red-500 shadow-[0_0_30px_rgba(220,38,38,0.4)] z-20">
            {isActionLoading ? 'Sincronizando...' : 'Entrar na Aventura'}
          </button>
        </header>
      ) : (
        <>
          <nav className="p-8 border-b-4 border-zinc-900 bg-black/95 flex justify-between items-center sticky top-0 z-50 backdrop-blur-sm">
            <div className="flex items-center gap-4 cursor-pointer group" onClick={() => setView('home')}>
              <div className="w-10 h-10 bg-red-600 pixel-border border-white flex items-center justify-center text-xl font-black group-hover:scale-110 transition-transform">A</div>
              <div className="text-[12px] text-white font-black logo-glow">ARCANA</div>
            </div>
            <div className="flex gap-12 items-center">
              <button onClick={() => setView('town')} className={`text-[10px] uppercase font-black tracking-widest transition-colors ${view === 'town' ? 'text-red-500 border-b-2 border-red-500 pb-1' : 'text-zinc-500 hover:text-white'}`}>Vila</button>
              <button onClick={() => setView('mines')} className={`text-[10px] uppercase font-black tracking-widest transition-colors ${view === 'mines' ? 'text-green-500 border-b-2 border-green-500 pb-1' : 'text-zinc-500 hover:text-white'}`}>Minas</button>
              <div className="px-6 py-4 bg-zinc-900/80 text-[10px] text-yellow-500 pixel-border border-zinc-800 font-black flex items-center gap-3">
                 <span className="animate-pulse">🪙</span> {gameState.tokens.toFixed(0)} ARC
              </div>
            </div>
          </nav>

          <main className="flex-1 max-w-7xl mx-auto p-8 md:p-16 w-full">
            {view === 'town' && (
              <div className="space-y-24 animate-in fade-in slide-in-from-top-4 duration-1000">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-16 items-start">
                  {/* Hero Showcase Side */}
                  <div className="lg:col-span-5 space-y-8">
                     <div className="relative group">
                        <div className="absolute -inset-4 bg-red-600/10 blur-2xl group-hover:bg-red-600/20 transition-all duration-700"></div>
                        <div className="aspect-[4/5] bg-zinc-950 pixel-border-gold overflow-hidden relative shadow-2xl">
                          {gameState.inventory[0] ? (
                            <>
                              <img src={gameState.inventory[0].image} className="w-full h-full object-cover image-pixelated transition-transform duration-700 group-hover:scale-105" />
                              <div className="absolute bottom-0 left-0 right-0 p-8 bg-gradient-to-t from-black via-black/60 to-transparent">
                                <div className="text-[14px] font-black uppercase text-white mb-2 tracking-tighter">{gameState.inventory[0].name}</div>
                                <div className="text-[8px] text-red-500 font-bold uppercase tracking-[0.2em]">{gameState.inventory[0].characterClass} Nível Máximo</div>
                              </div>
                            </>
                          ) : (
                            <div className="flex flex-col items-center justify-center h-full text-zinc-800 p-8 text-center space-y-6">
                              <div className="text-8xl opacity-20">💀</div>
                              <div className="text-[10px] uppercase font-black opacity-40">Nenhum herói ativo em sua carteira</div>
                            </div>
                          )}
                        </div>
                     </div>
                  </div>

                  {/* Actions Side */}
                  <div className="lg:col-span-7 space-y-12">
                    <div className="space-y-6">
                      <h2 className="text-[18px] uppercase text-red-600 font-black logo-glow">Altar das Lendas</h2>
                      <p className="text-[11px] text-zinc-400 leading-relaxed uppercase font-medium tracking-wide">
                        Invoque um novo herói único gerado por IA. Na rede Arcana, apenas uma alma pode habitar sua conta por vez. Escolha sabiamente.
                      </p>
                    </div>

                    <div className="grid grid-cols-1 gap-8">
                      {gameState.inventory.length > 0 ? (
                        <div className="p-10 bg-red-950/10 pixel-border border-red-900 space-y-8 pulse-danger">
                           <h3 className="text-[10px] text-red-500 font-black uppercase tracking-widest">Atenção: Slot Ocupado</h3>
                           <button onClick={burnHero} className="w-full bg-red-700 p-8 pixel-button border-4 border-white font-black hover:bg-red-600">
                             Sacrificar Alma Atual
                           </button>
                           <p className="text-[8px] text-zinc-600 text-center uppercase italic">Isso destruirá seu NFT permanentemente.</p>
                        </div>
                      ) : (
                        <div className="p-10 bg-yellow-950/10 pixel-border border-yellow-800 space-y-8">
                           <h3 className="text-[10px] text-yellow-500 font-black uppercase tracking-widest">Pronto para Invocação</h3>
                           <button onClick={forgeHero} className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white font-black hover:bg-yellow-500">
                             Forjar Novo Herói (🪙{PACK_COST})
                           </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-8">
                        <div onClick={startBattle} className="p-12 bg-zinc-900 pixel-border border-zinc-800 hover:border-red-600 cursor-pointer group transition-all">
                           <div className="text-2xl mb-4 group-hover:scale-125 transition-transform">⚔️</div>
                           <div className="text-[10px] font-black uppercase">Arena de Combate</div>
                           <div className="text-[7px] text-zinc-500 mt-2 uppercase">Lute por Recompensas</div>
                        </div>
                        <div onClick={() => setView('mines')} className="p-12 bg-zinc-900 pixel-border border-zinc-800 hover:border-green-600 cursor-pointer group transition-all">
                           <div className="text-2xl mb-4 group-hover:scale-125 transition-transform">⛏️</div>
                           <div className="text-[10px] font-black uppercase">Minas de Tokens</div>
                           <div className="text-[7px] text-zinc-500 mt-2 uppercase">Ganhos Passivos</div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {view === 'arena' && battle.enemy && (
              <div className="max-w-6xl mx-auto space-y-16 animate-in zoom-in duration-500">
                {/* Battle Stage */}
                <div className={`relative aspect-[21/9] bg-zinc-950 pixel-border border-zinc-800 overflow-hidden flex items-center justify-between px-20 transition-all ${isHitting ? 'translate-x-2' : ''}`}>
                   <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')] opacity-20"></div>
                   
                   {/* Player Character */}
                   <div className="relative z-10 w-48 h-48 group">
                      <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 w-32 h-12 bg-black/60 rounded-full blur-md"></div>
                      {gameState.activeHero && <img src={gameState.activeHero.image} className="w-full h-full object-cover image-pixelated float-anim" />}
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-blue-600 px-3 py-1 text-[7px] font-black uppercase">VOCÊ</div>
                   </div>

                   {/* VS Indicator */}
                   <div className="relative z-10 text-4xl font-black italic text-zinc-800 logo-glow">VS</div>

                   {/* Enemy Character */}
                   <div className={`relative z-10 w-64 h-64 transition-transform ${isHitting ? 'scale-110 rotate-3' : ''}`}>
                      <div className="absolute -bottom-6 left-1/2 -translate-x-1/2 w-48 h-16 bg-black/80 rounded-full blur-xl"></div>
                      <img src={battle.enemy.image} className="w-full h-full object-cover image-pixelated scale-x-[-1]" />
                      <div className="absolute -top-12 left-1/2 -translate-x-1/2 bg-red-600 px-3 py-1 text-[7px] font-black uppercase whitespace-nowrap">{battle.enemy.name}</div>
                   </div>

                   {/* Enemy HP Bar */}
                   <div className="absolute bottom-10 left-1/2 -translate-x-1/2 w-[80%] max-w-xl">
                      <div className="flex justify-between items-end mb-2">
                        <div className="text-[8px] font-black text-red-500 uppercase tracking-widest">{battle.enemy.name}</div>
                        <div className="text-[10px] font-black text-white">{battle.enemy.hp} / {battle.enemy.maxHp} HP</div>
                      </div>
                      <div className="h-6 bg-zinc-900 border-4 border-zinc-800 p-0.5">
                        <div className="h-full bg-gradient-to-r from-red-800 to-red-500 transition-all duration-300" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-10 items-stretch">
                   {/* Action Logs */}
                   <div className="md:col-span-8 bg-zinc-950 p-10 pixel-border border-zinc-900 h-64 overflow-y-auto space-y-6">
                      {battle.logs.map((log, i) => (
                        <div key={i} className={`text-[9px] uppercase leading-relaxed tracking-wider ${i === 0 ? 'text-white font-black' : 'text-zinc-600'}`}>
                          {i === 0 ? <span className="text-red-600 mr-3">▶</span> : ""} {log}
                        </div>
                      ))}
                   </div>

                   {/* Controls */}
                   <div className="md:col-span-4 flex flex-col gap-6">
                      {!battle.isFinished ? (
                        <>
                          <button onClick={handleAttack} className="flex-1 bg-red-600 p-10 pixel-button border-4 border-white text-[14px] font-black uppercase hover:bg-red-500 shadow-[0_10px_30px_rgba(220,38,38,0.3)]">
                            Golpe de Alma!
                          </button>
                          <button onClick={() => setView('town')} className="p-6 bg-zinc-900 pixel-button border-2 border-zinc-700 text-[10px] font-black text-zinc-400">Fugir</button>
                        </>
                      ) : (
                        <button onClick={() => setView('town')} className="flex-1 bg-green-700 p-10 pixel-button border-4 border-white text-[14px] font-black uppercase">Coletar Recompensa</button>
                      )}
                   </div>
                </div>
              </div>
            )}

            {view === 'mines' && (
              <div className="max-w-4xl mx-auto py-24 animate-in slide-in-from-bottom duration-700">
                <div className="text-center mb-16 space-y-4">
                  <h2 className="text-3xl text-green-500 font-black uppercase tracking-tighter">Minas de Fuji</h2>
                  <p className="text-[10px] text-zinc-500 uppercase tracking-widest">Sua alma gera recompensas on-chain enquanto descansa.</p>
                </div>

                <div className="p-20 bg-zinc-950/80 pixel-border border-green-900 relative overflow-hidden text-center group">
                   <div className="absolute top-0 left-0 w-full h-1 bg-green-500 animate-pulse"></div>
                   <div className="absolute -right-20 -bottom-20 text-[200px] opacity-5 pointer-events-none group-hover:rotate-12 transition-transform duration-1000">⛏️</div>
                   
                   <div className="relative z-10 space-y-12">
                      <div className="text-[56px] font-black text-green-400 drop-shadow-[0_0_20px_rgba(74,222,128,0.4)]">
                        🪙 { (gameState.inventory.length * 150).toFixed(0) } <span className="text-[16px] text-zinc-600">ARC / HR</span>
                      </div>
                      
                      <div className="flex justify-center gap-10">
                        <div className="bg-zinc-900 p-6 pixel-border border-zinc-800">
                           <div className="text-[8px] text-zinc-500 mb-2 uppercase">Heróis</div>
                           <div className="text-[14px] font-black">{gameState.inventory.length}</div>
                        </div>
                        <div className="bg-zinc-900 p-6 pixel-border border-zinc-800">
                           <div className="text-[8px] text-zinc-500 mb-2 uppercase">Eficiência</div>
                           <div className="text-[14px] font-black">100%</div>
                        </div>
                      </div>

                      <button onClick={() => setView('town')} className="bg-green-700 px-20 py-10 pixel-button border-4 border-white font-black hover:bg-green-600 text-[14px]">
                        Recolher Rendimentos
                      </button>
                   </div>
                </div>
              </div>
            )}
          </main>
          
          <footer className="p-10 border-t-4 border-zinc-900 bg-black/80 flex flex-col md:flex-row justify-between items-center gap-6">
            <div className="text-[8px] text-zinc-500 uppercase tracking-[0.2em]">Avalanche Arcana © 2024 • Desenvolvido para o Build Games</div>
            <div className="flex items-center gap-8">
               <div className="text-[8px] text-zinc-500 uppercase font-black"><span className="text-red-600 mr-2">●</span> Fuji Testnet</div>
               <div className="text-[8px] text-white font-black bg-zinc-900 px-4 py-2 pixel-border border-zinc-800">{gameState.walletAddress?.slice(0, 14)}...</div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}
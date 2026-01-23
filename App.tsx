import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, CLASS_METADATA, getPixelAvatar } from './constants';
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
      const saved = localStorage.getItem('arcana_v4_save');
      if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_STATE;
  });

  const [view, setView] = useState<'home' | 'town' | 'arena' | 'mines'>('home');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });

  useEffect(() => {
    localStorage.setItem('arcana_v4_save', JSON.stringify(gameState));
  }, [gameState]);

  const connectWallet = async () => {
    try {
      setIsActionLoading(true);
      const provider = (window as any).avalanche || (window as any).ethereum;
      if (!provider) {
        alert("Core Wallet ou MetaMask não detectada! Por favor, instale uma carteira para jogar.");
        return;
      }

      await NetworkManager.ensureCorrectNetwork(true); // Garante a Arcana Subnet
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      setGameState(prev => ({ ...prev, walletAddress: accounts[0] }));
      setView('town');
    } catch (err) {
      console.error("Connection Error:", err);
      alert("Erro ao conectar carteira. Verifique se o Core Wallet está instalado.");
    } finally {
      setIsActionLoading(false);
    }
  };

  const forgeHero = async () => {
    if (!gameState.walletAddress) return connectWallet();
    if (gameState.tokens < PACK_COST) return alert("Tokens insuficientes!");

    try {
      setIsActionLoading(true);
      setTransactionStatus("Aguardando Assinatura...");

      const provider = (window as any).avalanche || (window as any).ethereum;
      
      // Simulação de transação de contrato inteligente na Subnet
      // Em um ambiente de produção real, aqui chamariamos o contrato de Mint
      await provider.request({
        method: 'eth_sendTransaction',
        params: [{
          from: gameState.walletAddress,
          to: gameState.walletAddress, // Enviando para si mesmo como simulação de custo
          value: '0x0', // 0 AVAX, mas gasta gas na subnet
          data: '0x', // Placeholder para a função do contrato
        }],
      });

      setTransactionStatus("Minerando Bloco...");
      await new Promise(r => setTimeout(r, 1500)); // Simula tempo de bloco

      setTransactionStatus("Invocando Arte IA...");
      const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
      const chosenClass = classes[Math.floor(Math.random() * classes.length)];
      const prompt = CLASS_METADATA[chosenClass].prompt;
      
      const imageUrl = await generatePixelArtImage(prompt);
      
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
        tokens: prev.tokens - PACK_COST,
        inventory: [newHero, ...prev.inventory],
        activeHero: prev.activeHero || newHero
      }));

      setTransactionStatus("Sucesso!");
      setTimeout(() => setTransactionStatus(null), 2000);
    } catch (err: any) {
      console.error("Forge Error:", err);
      alert("Transação cancelada ou falhou.");
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const startBattle = async () => {
    if(gameState.inventory.length === 0) return alert("Forje um herói primeiro!");
    setIsActionLoading(true);
    setTransactionStatus("Entrando na Arena...");
    
    const baseEnemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyArt = await generatePixelArtImage(baseEnemy.prompt);
    
    setBattle({ 
      enemy: {
        ...baseEnemy, 
        maxHp: baseEnemy.hp, 
        image: enemyArt || getPixelAvatar(baseEnemy.name)
      }, 
      logs: [`Um ${baseEnemy.name} desafia sua guilda!`], 
      isFinished: false, 
      playerHp: 100 
    });
    
    setView('arena');
    setIsActionLoading(false);
    setTransactionStatus(null);
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished) return;
    const damage = Math.floor(Math.random() * 35) + 15;
    const isCritical = damage > 40;
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Golpe de impacto! ${damage} de dano!`, ...prev.logs].slice(0, 5),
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

  return (
    <div className="min-h-screen text-white bg-black flex flex-col relative">
      {/* Transaction Overlay */}
      {transactionStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/80 backdrop-blur-md">
          <div className="p-12 pixel-border border-red-600 bg-zinc-950 text-center space-y-8 max-w-sm">
            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <div className="text-[10px] uppercase font-black text-red-500 tracking-widest">{transactionStatus}</div>
            <p className="text-[8px] text-zinc-500 uppercase">Processando na Avalanche Subnet</p>
          </div>
        </div>
      )}

      {view === 'home' ? (
        <header className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
          <div className="w-32 h-32 bg-red-600 pixel-border border-white flex items-center justify-center text-6xl font-black mb-12 float-anim shadow-[0_0_50px_rgba(220,38,38,0.4)]">A</div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
          <p className="text-[10px] md:text-[14px] text-zinc-400 max-w-2xl mx-auto leading-loose mb-16 uppercase tracking-widest">
            RPG Gerado por IA na Avalanche Subnet.<br/>Assine transações para forjar seu destino.
          </p>
          <button 
            onClick={connectWallet} 
            disabled={isActionLoading}
            className="pixel-button bg-red-600 px-16 py-8 text-[14px] font-black uppercase hover:bg-red-500 shadow-2xl disabled:opacity-50"
          >
            {isActionLoading ? 'Sincronizando...' : 'Conectar Carteira'}
          </button>
        </header>
      ) : (
        <>
          <nav className="p-6 border-b-4 border-zinc-900 bg-black/90 backdrop-blur-sm flex justify-between items-center sticky top-0 z-50">
            <div className="text-[14px] text-red-600 font-black cursor-pointer logo-glow" onClick={() => setView('home')}>ARCANA</div>
            <div className="flex gap-10 items-center">
              <button onClick={() => setView('town')} className={`text-[10px] uppercase font-bold ${view === 'town' ? 'text-red-500' : 'text-zinc-500 hover:text-white'}`}>Vila</button>
              <button onClick={() => setView('mines')} className={`text-[10px] uppercase font-bold ${view === 'mines' ? 'text-green-500' : 'text-zinc-500 hover:text-white'}`}>Minas</button>
              <div className="px-5 py-3 bg-zinc-900 text-[10px] text-yellow-500 pixel-border border-zinc-800">🪙 {gameState.tokens.toFixed(0)}</div>
            </div>
          </nav>

          <main className="flex-1 max-w-6xl mx-auto p-6 md:p-12 w-full">
            {view === 'town' && (
              <div className="space-y-16 animate-in fade-in duration-700">
                <div className="flex flex-col md:flex-row gap-10 items-center bg-zinc-900/40 p-10 pixel-border border-zinc-800">
                  <div className="flex-1 space-y-6">
                    <h2 className="text-[14px] uppercase text-red-500 font-black tracking-widest">Altar de Invocação</h2>
                    <p className="text-[9px] text-zinc-500 leading-relaxed uppercase">Gaste $ARC para realizar uma transação na Subnet e invocar um Herói Único 32-bit.</p>
                    <button 
                      onClick={forgeHero} 
                      disabled={isActionLoading}
                      className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-yellow-500 disabled:opacity-30"
                    >
                      {isActionLoading ? 'Invocando...' : `Forjar Herói (🪙${PACK_COST})`}
                    </button>
                  </div>
                  <div className="w-full md:w-64 aspect-square bg-zinc-950 pixel-border border-zinc-800 overflow-hidden">
                    {gameState.inventory[0] ? <img src={gameState.inventory[0].image} className="w-full h-full object-cover image-pixelated" /> : <div className="flex items-center justify-center h-full text-zinc-800 text-6xl">⚔️</div>}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div onClick={startBattle} className="p-16 bg-red-950/10 pixel-border border-red-900 hover:bg-red-900/30 cursor-pointer text-center group">
                    <h3 className="text-[12px] uppercase font-black text-red-500 group-hover:scale-110 transition-transform">Arena de Combate</h3>
                    <p className="text-[8px] text-zinc-600 mt-4 uppercase">Submetido via Subnet</p>
                  </div>
                  <div onClick={() => setView('mines')} className="p-16 bg-green-950/10 pixel-border border-green-900 hover:bg-green-900/30 cursor-pointer text-center group">
                    <h3 className="text-[12px] uppercase font-black text-green-500 group-hover:scale-110 transition-transform">Token Farm</h3>
                    <p className="text-[8px] text-zinc-600 mt-4 uppercase">Ganhos em Tempo Real</p>
                  </div>
                </div>

                <div className="pt-10 border-t border-zinc-900">
                  <h3 className="text-[10px] uppercase text-zinc-400 mb-10 font-black">Sua Coleção ({gameState.inventory.length})</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-8">
                    {gameState.inventory.map(hero => (
                      <div key={hero.id} className="aspect-square bg-zinc-900 pixel-border border-zinc-800 overflow-hidden hover:border-red-600 relative group transition-all">
                        <img src={hero.image} className="w-full h-full object-cover image-pixelated" />
                        <div className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-[8px] p-2 text-center uppercase font-bold">
                          {hero.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {view === 'arena' && battle.enemy && (
              <div className="max-w-4xl mx-auto space-y-12 animate-in slide-in-from-bottom duration-500">
                <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 overflow-hidden">
                   <img src={battle.enemy.image} className="h-full w-full object-cover image-pixelated" />
                   <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent"></div>
                   <div className="absolute bottom-10 left-10 right-10">
                      <div className="flex justify-between items-end mb-4 font-black">
                        <div className="text-[12px] uppercase text-red-500">{battle.enemy.name}</div>
                        <div className="text-[10px] text-zinc-400">HP: {battle.enemy.hp} / {battle.enemy.maxHp}</div>
                      </div>
                      <div className="h-5 bg-zinc-900 border-2 border-zinc-700 p-0.5">
                        <div className="h-full bg-red-600 transition-all duration-500" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
                      </div>
                   </div>
                </div>
                <div className="bg-zinc-900 p-8 h-56 overflow-y-auto pixel-border border-zinc-800 text-[9px] uppercase leading-relaxed space-y-4">
                   {battle.logs.map((l, i) => (
                     <div key={i} className={i === 0 ? 'text-white font-black' : 'text-zinc-500'}>
                       {i === 0 ? "> " : ""} {l}
                     </div>
                   ))}
                </div>
                <div className="flex gap-6">
                  {!battle.isFinished ? (
                    <button onClick={handleAttack} className="flex-1 bg-red-600 p-10 pixel-button border-4 border-white text-[14px] font-black uppercase">Atacar!</button>
                  ) : (
                    <button onClick={() => setView('town')} className="flex-1 bg-zinc-800 p-10 pixel-button border-2 border-white text-[12px] font-black uppercase">Voltar</button>
                  )}
                </div>
              </div>
            )}

            {view === 'mines' && (
              <div className="text-center py-24 animate-in zoom-in duration-300">
                <h2 className="text-2xl text-green-500 mb-16 uppercase font-black">Minas da Subnet</h2>
                <div className="p-20 bg-zinc-900/60 pixel-border border-green-900 max-w-2xl mx-auto relative">
                   <div className="text-[40px] font-black mb-10 text-green-400">
                     🪙 { (gameState.inventory.length * 75).toFixed(0) } <span className="text-[14px] text-zinc-500">/ HR</span>
                   </div>
                   <p className="text-[9px] text-zinc-500 uppercase leading-loose mb-16">Heróis estão minerando tokens $ARC na Arcana Subnet.</p>
                   <button onClick={() => setView('town')} className="bg-zinc-800 px-16 py-8 text-[12px] pixel-button border-2 border-white uppercase font-black">Recolher</button>
                </div>
              </div>
            )}
          </main>
          <footer className="p-6 text-[8px] text-zinc-600 text-center uppercase tracking-widest border-t border-zinc-900">
            Conectado: {gameState.walletAddress?.slice(0, 6)}...{gameState.walletAddress?.slice(-4)} • Avalanche Arcana
          </footer>
        </>
      )}
    </div>
  );
}
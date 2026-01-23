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
  tokens: 0, activeHero: null, inventory: [], marketplaceListings: [],
  album: {}, totalBattles: 0, walletAddress: null, hasClaimedAirdrop: false,
  rankingPoints: 0, seasonPool: 50000,
  analytics: { totalTokensMinted: 0, totalTokensBurned: 0, totalNftsMinted: 0, totalNftsBurned: 0, rejectionBurns: 0, marketplaceFees: 0 }
};

export default function App() {
  const [gameState, setGameState] = useState<GameState>(() => {
    try {
      const saved = localStorage.getItem('arcana_v8_save');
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
    localStorage.setItem('arcana_v8_save', JSON.stringify(gameState));
  }, [gameState]);

  const getProviderAndSigner = async () => {
    if (!(window as any).ethereum) throw new Error("Carteira não encontrada");
    const provider = new ethers.BrowserProvider((window as any).ethereum);
    const signer = await provider.getSigner();
    return { provider, signer };
  };

  const syncBalances = async (address: string) => {
    try {
      const { signer } = await getProviderAndSigner();
      const tokenContract = new ethers.Contract(ARC_TOKEN_ADDRESS, ERC20_ABI, signer);
      const balance = await tokenContract.balanceOf(address);
      setGameState(prev => ({ ...prev, tokens: Number(ethers.formatUnits(balance, 18)) }));
    } catch (e) {
      console.warn("Erro ao sincronizar saldo. Certifique-se de que os endereços em constants.tsx são válidos.");
    }
  };

  const connectWallet = async () => {
    try {
      setIsActionLoading(true);
      setTransactionStatus("Conectando Fuji...");
      await NetworkManager.ensureCorrectNetwork(false); // Fuji Testnet
      const { signer } = await getProviderAndSigner();
      const address = await signer.getAddress();
      setGameState(prev => ({ ...prev, walletAddress: address }));
      await syncBalances(address);
      setView('town');
    } catch (err: any) {
      alert("Erro ao conectar: " + err.message);
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const burnHero = async () => {
    if (gameState.inventory.length === 0) return;
    if (!confirm("AVISO: Este ritual destruirá permanentemente seu herói na blockchain para liberar sua alma. Prosseguir?")) return;

    try {
      setIsActionLoading(true);
      setTransactionStatus("Iniciando Ritual de Burn...");
      const { signer } = await getProviderAndSigner();
      const nftContract = new ethers.Contract(HERO_NFT_ADDRESS, NFT_ABI, signer);
      
      // Chamada real ao contrato para queimar o NFT
      setTransactionStatus("Assinando Queima...");
      const tx = await nftContract.burnHero(0); // Exemplo ID 0 - No real, pegaria o ID correto do owner
      await tx.wait();

      setGameState(prev => ({
        ...prev,
        inventory: [],
        activeHero: null,
        analytics: { ...prev.analytics, totalNftsBurned: prev.analytics.totalNftsBurned + 1 }
      }));
      
      setTransactionStatus("Alma Purificada!");
      setTimeout(() => setTransactionStatus(null), 1500);
    } catch (err: any) {
      alert("Falha no ritual on-chain: " + (err.reason || err.message));
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const forgeHero = async () => {
    if (!gameState.walletAddress) return connectWallet();
    if (gameState.inventory.length > 0) return alert("Você já possui um herói ativo!");

    try {
      setIsActionLoading(true);
      setTransactionStatus("Autorizando $ARC...");
      
      const { signer } = await getProviderAndSigner();
      const tokenContract = new ethers.Contract(ARC_TOKEN_ADDRESS, ERC20_ABI, signer);
      const nftContract = new ethers.Contract(HERO_NFT_ADDRESS, NFT_ABI, signer);

      const cost = ethers.parseUnits(PACK_COST.toString(), 18);
      const txApprove = await tokenContract.approve(HERO_NFT_ADDRESS, cost);
      await txApprove.wait();

      setTransactionStatus("Gerando Lenda com IA...");
      const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
      const chosenClass = classes[Math.floor(Math.random() * classes.length)];
      const imageUrl = await generatePixelArtImage(CLASS_METADATA[chosenClass].prompt);
      
      setTransactionStatus("Minting NFT Real...");
      const txMint = await nftContract.mintHero(imageUrl || "ipfs://placeholder");
      await txMint.wait();

      const newHero: Card = {
        id: "hero_" + Date.now(),
        name: `${chosenClass} Ancestral`,
        rarity: Rarity.LEGENDARY,
        characterClass: chosenClass,
        str: 40, dex: 40, con: 40, hp: 200, maxHp: 200,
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

      await syncBalances(gameState.walletAddress);
      setTransactionStatus("Invocação Concluída!");
    } catch (err: any) {
      alert("Erro na Blockchain: " + (err.reason || err.message));
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const startBattle = async () => {
    if(gameState.inventory.length === 0) return alert("Invoque um herói primeiro!");
    setIsActionLoading(true);
    setTransactionStatus("Buscando Desafio...");
    const baseEnemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyArt = await generatePixelArtImage(baseEnemy.prompt);
    setBattle({ 
      enemy: { ...baseEnemy, maxHp: baseEnemy.hp, image: enemyArt || getPixelAvatar(baseEnemy.name) }, 
      logs: [`Um ${baseEnemy.name} bloqueia sua jornada!`], 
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

    const damage = Math.floor(Math.random() * 50) + 30;
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Golpe de luz! ${damage} de dano!`, ...prev.logs].slice(0, 5),
    }));

    if (battle.enemy!.hp - damage <= 0) {
      setBattle(prev => ({ ...prev, isFinished: true, logs: ["O inimigo sucumbiu! Recompensas geradas na rede.", ...prev.logs] }));
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    } else {
      getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, damage > 60)
        .then(msg => setBattle(prev => ({ ...prev, logs: [msg, ...prev.logs].slice(0, 5) })));
    }
  };

  return (
    <div className="min-h-screen text-white bg-black flex flex-col relative overflow-hidden">
      {/* Transação Overlay */}
      {transactionStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/95 backdrop-blur-3xl animate-in fade-in duration-300">
          <div className="p-16 pixel-border-gold bg-zinc-950 text-center space-y-10 max-w-md border-red-600/50">
            <div className="w-24 h-24 border-t-4 border-red-600 rounded-full animate-spin mx-auto shadow-[0_0_50px_rgba(220,38,38,0.5)]"></div>
            <div className="space-y-4">
              <h3 className="text-[12px] uppercase font-black text-red-500 tracking-[0.2em]">{transactionStatus}</h3>
              <p className="text-[8px] text-zinc-500 uppercase tracking-widest leading-loose">Registrando transação na Avalanche Fuji...</p>
            </div>
          </div>
        </div>
      )}

      {view === 'home' ? (
        <header className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10 relative">
          <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[800px] h-[800px] bg-red-900/10 blur-[150px] rounded-full"></div>
          <div className="w-48 h-48 bg-red-600 pixel-border border-white flex items-center justify-center text-8xl font-black mb-12 float-anim shadow-[0_0_80px_rgba(220,38,38,0.5)]">A</div>
          <h1 className="text-6xl md:text-8xl font-black mb-10 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
          <p className="text-[12px] text-zinc-500 max-w-2xl mx-auto leading-relaxed mb-16 uppercase tracking-[0.4em] font-bold">
            A Próxima Geração de RPGs On-Chain<br/>Pixel Art Gerado por IA em Tempo Real.
          </p>
          <button onClick={connectWallet} className="pixel-button bg-red-600 px-24 py-12 text-[18px] font-black uppercase hover:bg-red-500 shadow-[0_0_40px_rgba(220,38,38,0.4)]">
            Conectar Fuji
          </button>
        </header>
      ) : (
        <>
          <nav className="p-8 border-b-4 border-zinc-900 bg-black/95 flex justify-between items-center sticky top-0 z-50 backdrop-blur-md">
            <div className="flex items-center gap-6 cursor-pointer group" onClick={() => setView('home')}>
              <div className="w-12 h-12 bg-red-600 pixel-border border-white flex items-center justify-center text-2xl font-black">A</div>
              <div className="text-[14px] text-white font-black logo-glow hidden md:block">ARCANA QUEST</div>
            </div>
            <div className="flex gap-10 items-center">
              <button onClick={() => setView('town')} className={`text-[10px] uppercase font-black tracking-widest ${view === 'town' ? 'text-red-500' : 'text-zinc-500 hover:text-white'}`}>Vila</button>
              <button onClick={() => setView('mines')} className={`text-[10px] uppercase font-black tracking-widest ${view === 'mines' ? 'text-green-500' : 'text-zinc-500 hover:text-white'}`}>Minas</button>
              <div className="px-6 py-4 bg-zinc-900 pixel-border border-zinc-800 text-[10px] text-yellow-500 font-black shadow-inner">
                 🪙 {gameState.tokens.toFixed(0)} ARC
              </div>
            </div>
          </nav>

          <main className="flex-1 max-w-7xl mx-auto p-10 md:p-20 w-full">
            {view === 'town' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-20 items-start animate-in fade-in duration-1000">
                {/* Visual Showcase - O Herói */}
                <div className="lg:col-span-6">
                  <div className="relative group">
                    <div className="absolute -inset-6 bg-red-600/20 blur-3xl rounded-full group-hover:bg-red-600/30 transition-all"></div>
                    <div className="aspect-[4/5] bg-zinc-950 pixel-border-gold overflow-hidden relative shadow-[0_0_60px_rgba(255,215,0,0.2)]">
                      {gameState.inventory[0] ? (
                        <>
                          <img src={gameState.inventory[0].image} className="w-full h-full object-cover image-pixelated animate-in zoom-in-95 duration-700" />
                          <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent"></div>
                          <div className="absolute bottom-0 left-0 right-0 p-10 space-y-2">
                             <div className="text-[16px] font-black uppercase text-white drop-shadow-lg">{gameState.inventory[0].name}</div>
                             <div className="text-[8px] text-red-500 font-bold uppercase tracking-[0.3em]">{gameState.inventory[0].characterClass} Nível Divino</div>
                          </div>
                        </>
                      ) : (
                        <div className="flex flex-col items-center justify-center h-full text-zinc-900 p-16 text-center space-y-8">
                           <div className="text-9xl opacity-20">🕯️</div>
                           <div className="text-[10px] uppercase font-black opacity-30">Seu altar aguarda uma nova alma</div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Ações On-chain */}
                <div className="lg:col-span-6 space-y-16">
                   <div className="space-y-6">
                      <h2 className="text-[20px] uppercase text-red-600 font-black logo-glow">Ritual de Invocação</h2>
                      <p className="text-[11px] text-zinc-500 leading-relaxed uppercase font-medium">
                        Crie um herói único gerado por IA e registrado na blockchain. Na Subnet Arcana, cada endereço pode carregar apenas uma lenda por vez.
                      </p>
                   </div>

                   <div className="space-y-10">
                      {gameState.inventory.length > 0 ? (
                        <div className="p-12 bg-red-950/20 pixel-border border-red-900 space-y-8 animate-pulse">
                           <h3 className="text-[10px] text-red-500 font-black uppercase tracking-widest text-center">Slot de NFT Ocupado</h3>
                           <button onClick={burnHero} className="w-full bg-red-700 p-10 pixel-button border-4 border-white font-black hover:bg-red-600 text-[12px]">
                             Sacrificar Alma NFT
                           </button>
                           <p className="text-[8px] text-zinc-700 text-center uppercase">Esta ação destruirá permanentemente o ativo na Fuji.</p>
                        </div>
                      ) : (
                        <div className="p-12 bg-yellow-950/10 pixel-border border-yellow-800 space-y-10">
                           <h3 className="text-[10px] text-yellow-500 font-black uppercase tracking-widest text-center">Invocação Disponível</h3>
                           <button onClick={forgeHero} className="w-full bg-yellow-600 p-10 pixel-button border-4 border-white font-black hover:bg-yellow-500 text-[12px] shadow-lg">
                             Forjar Nova Lenda (🪙1000 ARC)
                           </button>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-10">
                         <div onClick={startBattle} className="p-14 bg-zinc-900/50 pixel-border border-zinc-800 hover:border-red-600 cursor-pointer group text-center transition-all">
                            <div className="text-4xl mb-6 group-hover:scale-125 transition-transform">⚔️</div>
                            <div className="text-[10px] font-black uppercase">Arena Fuji</div>
                         </div>
                         <div onClick={() => setView('mines')} className="p-14 bg-zinc-900/50 pixel-border border-zinc-800 hover:border-green-600 cursor-pointer group text-center transition-all">
                            <div className="text-4xl mb-6 group-hover:scale-125 transition-transform">💎</div>
                            <div className="text-[10px] font-black uppercase">Mina de Alma</div>
                         </div>
                      </div>
                   </div>
                </div>
              </div>
            )}

            {view === 'arena' && battle.enemy && (
              <div className="max-w-6xl mx-auto space-y-20 animate-in zoom-in duration-500">
                <div className={`relative aspect-[21/9] bg-zinc-950 pixel-border border-zinc-800 overflow-hidden flex items-center justify-between px-32 ${isHitting ? 'translate-x-3' : ''}`}>
                   <div className="absolute inset-0 bg-red-900/10 opacity-40"></div>
                   
                   {/* Herói */}
                   <div className="relative z-10 w-64 h-64 group shadow-[0_0_80px_rgba(0,0,0,0.8)]">
                      {gameState.activeHero && <img src={gameState.activeHero.image} className="w-full h-full object-cover image-pixelated float-anim pixel-border-gold" />}
                      <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-blue-600 px-4 py-2 text-[8px] font-black uppercase tracking-widest">LENDÁRIO</div>
                   </div>

                   <div className="text-6xl font-black text-zinc-900 logo-glow z-0">VS</div>

                   {/* Inimigo */}
                   <div className={`relative z-10 w-80 h-80 transition-all ${isHitting ? 'scale-110 brightness-200' : ''}`}>
                      <img src={battle.enemy.image} className="w-full h-full object-cover image-pixelated scale-x-[-1] grayscale-[0.2]" />
                      <div className="absolute -top-16 left-1/2 -translate-x-1/2 bg-red-700 px-4 py-2 text-[8px] font-black uppercase tracking-widest">{battle.enemy.name}</div>
                   </div>

                   {/* Health Bar Inimigo */}
                   <div className="absolute bottom-12 left-1/2 -translate-x-1/2 w-[70%]">
                      <div className="h-8 bg-zinc-900 border-4 border-zinc-800 p-1">
                        <div className="h-full bg-gradient-to-r from-red-800 to-red-500 transition-all duration-300 shadow-[0_0_15px_rgba(220,38,38,0.5)]" style={{width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%`}}></div>
                      </div>
                   </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-12 gap-10">
                   <div className="md:col-span-8 bg-black p-12 pixel-border border-zinc-900 h-72 overflow-y-auto space-y-6 scrollbar-hide">
                      {battle.logs.map((log, i) => (
                        <div key={i} className={`text-[10px] uppercase leading-relaxed tracking-[0.2em] ${i === 0 ? 'text-white font-black' : 'text-zinc-700'}`}>
                          {i === 0 ? <span className="text-red-600 mr-4">>>></span> : ""} {log}
                        </div>
                      ))}
                   </div>
                   <div className="md:col-span-4 flex flex-col gap-6">
                      {!battle.isFinished ? (
                        <button onClick={handleAttack} className="flex-1 bg-red-700 p-12 pixel-button border-4 border-white text-[16px] font-black hover:bg-red-600 shadow-2xl">
                          DESFERIR GOLPE
                        </button>
                      ) : (
                        <button onClick={() => setView('town')} className="flex-1 bg-green-700 p-12 pixel-button border-4 border-white text-[16px] font-black uppercase">RECOLHER ESPÓLIOS</button>
                      )}
                   </div>
                </div>
              </div>
            )}

            {view === 'mines' && (
              <div className="max-w-5xl mx-auto py-32 animate-in slide-in-from-bottom duration-1000">
                <div className="p-24 bg-zinc-950 pixel-border-gold text-center relative overflow-hidden group">
                   <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-transparent via-yellow-500 to-transparent animate-pulse"></div>
                   <div className="text-[72px] font-black text-yellow-500 mb-12 drop-shadow-[0_0_30px_rgba(234,179,8,0.4)]">
                     🪙 { (gameState.inventory.length * 250).toFixed(0) } <span className="text-[18px] text-zinc-600 uppercase">ARC / HORA</span>
                   </div>
                   <p className="text-[11px] text-zinc-500 uppercase tracking-widest leading-loose mb-16 max-w-lg mx-auto">
                     Seu herói único está purificando o token $ARC nas profundezas da Subnet Fuji enquanto você descansa.
                   </p>
                   <button onClick={() => setView('town')} className="bg-zinc-800 px-24 py-12 pixel-button border-4 border-zinc-700 font-black text-zinc-400 hover:text-white transition-all uppercase">Retornar à Vila</button>
                </div>
              </div>
            )}
          </main>
          
          <footer className="p-12 border-t-4 border-zinc-900 bg-black/90 flex flex-col md:flex-row justify-between items-center gap-10">
            <div className="text-[9px] text-zinc-600 uppercase tracking-[0.3em] font-bold">AVALANCHE ARCANA QUEST • FUJI TESTNET • BUILD GAMES 2024</div>
            <div className="flex items-center gap-10">
               <div className="flex items-center gap-4 text-[9px] font-black uppercase text-red-500">
                  <div className="w-3 h-3 bg-red-600 rounded-full animate-pulse shadow-[0_0_10px_rgba(220,38,38,0.5)]"></div>
                  On-chain Ativo
               </div>
               <div className="text-[9px] text-white font-black bg-zinc-900 px-6 py-3 pixel-border border-zinc-800 tracking-tighter">
                  CARTEIRA: {gameState.walletAddress?.slice(0, 18)}...
               </div>
            </div>
          </footer>
        </>
      )}
    </div>
  );
}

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
      const saved = localStorage.getItem('arcana_v6_save');
      if (saved) return { ...DEFAULT_STATE, ...JSON.parse(saved) };
    } catch (e) {}
    return DEFAULT_STATE;
  });

  const [view, setView] = useState<'home' | 'town' | 'arena' | 'mines'>('home');
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [transactionStatus, setTransactionStatus] = useState<string | null>(null);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });

  useEffect(() => {
    localStorage.setItem('arcana_v6_save', JSON.stringify(gameState));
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
      
      // Atualizar saldo real de tokens
      const { signer } = await getProviderAndSigner();
      const tokenContract = new ethers.Contract(ARC_TOKEN_ADDRESS, ERC20_ABI, signer);
      const balance = await tokenContract.balanceOf(accounts[0]);
      
      setGameState(prev => ({ 
        ...prev, 
        walletAddress: accounts[0],
        tokens: Number(ethers.formatEther(balance))
      }));
      setView('town');
    } catch (err) {
      console.error(err);
    } finally {
      setIsActionLoading(false);
    }
  };

  const burnHero = async () => {
    if (gameState.inventory.length === 0) return;
    if (!confirm("Confirmar queima do NFT na Subnet?")) return;

    try {
      setIsActionLoading(true);
      setTransactionStatus("Assinando Burn...");
      const { signer } = await getProviderAndSigner();
      const nftContract = new ethers.Contract(HERO_NFT_ADDRESS, NFT_ABI, signer);
      
      // Assume-se que o ID do NFT é o herói atual
      const tx = await nftContract.burnHero(0); // Exemplo ID 0
      setTransactionStatus("Confirmando na Blockchain...");
      await tx.wait();

      setGameState(prev => ({
        ...prev,
        inventory: [],
        activeHero: null,
        analytics: { ...prev.analytics, totalNftsBurned: prev.analytics.totalNftsBurned + 1 }
      }));
      
      setTransactionStatus("Slot Liberado!");
    } catch (err: any) {
      alert("Erro no Burn: " + (err.reason || err.message));
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const forgeHero = async () => {
    if (!gameState.walletAddress) return connectWallet();
    if (ARC_TOKEN_ADDRESS.startsWith("0x000")) return alert("Configure os endereços dos contratos em constants.tsx primeiro!");

    try {
      setIsActionLoading(true);
      const { signer } = await getProviderAndSigner();
      const tokenContract = new ethers.Contract(ARC_TOKEN_ADDRESS, ERC20_ABI, signer);
      const nftContract = new ethers.Contract(HERO_NFT_ADDRESS, NFT_ABI, signer);

      setTransactionStatus("Autorizando $ARC...");
      const cost = ethers.parseEther(PACK_COST.toString());
      const approveTx = await tokenContract.approve(HERO_NFT_ADDRESS, cost);
      await approveTx.wait();

      setTransactionStatus("Minting NFT...");
      const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
      const chosenClass = classes[Math.floor(Math.random() * classes.length)];
      
      const imageUrl = await generatePixelArtImage(CLASS_METADATA[chosenClass].prompt);
      
      // Chamada real ao contrato
      const mintTx = await nftContract.mintHero(imageUrl || "ipfs://placeholder");
      setTransactionStatus("Finalizando Transação...");
      await mintTx.wait();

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
        inventory: [newHero],
        activeHero: newHero,
        analytics: { ...prev.analytics, totalNftsMinted: prev.analytics.totalNftsMinted + 1 }
      }));

      setTransactionStatus("Invocação Concluída!");
    } catch (err: any) {
      alert("Erro no Mint: " + (err.reason || err.message));
    } finally {
      setIsActionLoading(false);
      setTransactionStatus(null);
    }
  };

  const startBattle = async () => {
    if(gameState.inventory.length === 0) return alert("Invoque um herói primeiro!");
    setIsActionLoading(true);
    setTransactionStatus("Localizando Inimigo...");
    
    const baseEnemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    const enemyArt = await generatePixelArtImage(baseEnemy.prompt);
    
    setBattle({ 
      enemy: { ...baseEnemy, maxHp: baseEnemy.hp, image: enemyArt || getPixelAvatar(baseEnemy.name) }, 
      logs: [`Um ${baseEnemy.name} bloqueia seu caminho!`], 
      isFinished: false, 
      playerHp: 100 
    });
    
    setView('arena');
    setIsActionLoading(false);
    setTransactionStatus(null);
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished) return;
    const damage = Math.floor(Math.random() * 40) + 20;
    
    setBattle(prev => ({
      ...prev,
      enemy: { ...prev.enemy!, hp: Math.max(0, prev.enemy!.hp - damage) },
      logs: [`Você desfere um golpe de ${damage} de dano!`, ...prev.logs].slice(0, 5),
    }));

    if (battle.enemy!.hp - damage <= 0) {
      setBattle(prev => ({ ...prev, isFinished: true, logs: ["VITÓRIA! Recompensa enviada via Subnet!", ...prev.logs] }));
      setGameState(prev => ({ ...prev, tokens: prev.tokens + (battle.enemy?.reward || 0) }));
    } else {
      getNarratorCommentary(gameState.activeHero?.characterClass || 'Warrior', damage, damage > 50)
        .then(msg => setBattle(prev => ({ ...prev, logs: [msg, ...prev.logs].slice(0, 5) })));
    }
  };

  return (
    <div className="min-h-screen text-white bg-black flex flex-col relative">
      {transactionStatus && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/90 backdrop-blur-xl">
          <div className="p-12 pixel-border border-red-600 bg-zinc-950 text-center space-y-8 max-w-sm">
            <div className="w-16 h-16 border-4 border-red-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <div className="text-[10px] uppercase font-black text-red-500 tracking-widest">{transactionStatus}</div>
            <p className="text-[8px] text-zinc-500 uppercase">Processando na Avalanche Fuji</p>
          </div>
        </div>
      )}

      {view === 'home' ? (
        <header className="flex-1 flex flex-col items-center justify-center p-6 text-center z-10">
          <div className="w-32 h-32 bg-red-600 pixel-border border-white flex items-center justify-center text-6xl font-black mb-12 float-anim shadow-[0_0_50px_rgba(255,0,0,0.3)]">A</div>
          <h1 className="text-4xl md:text-6xl font-black mb-6 logo-glow uppercase tracking-tighter">Avalanche Arcana</h1>
          <p className="text-[10px] md:text-[14px] text-zinc-400 max-w-2xl mx-auto leading-loose mb-16 uppercase tracking-widest">
            RPG Web3 Real na Fuji Testnet.<br/>Gaste $ARC para criar NFTs com IA.
          </p>
          <button onClick={connectWallet} disabled={isActionLoading} className="pixel-button bg-red-600 px-16 py-8 text-[14px] font-black uppercase shadow-2xl">
            {isActionLoading ? 'Sincronizando...' : 'Conectar Carteira'}
          </button>
        </header>
      ) : (
        <>
          <nav className="p-6 border-b-4 border-zinc-900 bg-black/90 flex justify-between items-center sticky top-0 z-50">
            <div className="text-[14px] text-red-600 font-black cursor-pointer logo-glow" onClick={() => setView('home')}>ARCANA</div>
            <div className="flex gap-10 items-center">
              <button onClick={() => setView('town')} className={`text-[10px] uppercase font-bold ${view === 'town' ? 'text-red-500' : 'text-zinc-500 hover:text-white'}`}>Vila</button>
              <button onClick={() => setView('mines')} className={`text-[10px] uppercase font-bold ${view === 'mines' ? 'text-green-500' : 'text-zinc-500 hover:text-white'}`}>Minas</button>
              <div className="px-5 py-3 bg-zinc-900 text-[10px] text-yellow-500 pixel-border border-zinc-800 font-bold tracking-tighter">🪙 {gameState.tokens.toFixed(0)} $ARC</div>
            </div>
          </nav>

          <main className="flex-1 max-w-6xl mx-auto p-6 md:p-12 w-full">
            {view === 'town' && (
              <div className="space-y-16 animate-in fade-in duration-700">
                <div className="flex flex-col md:flex-row gap-10 items-center bg-zinc-900/40 p-10 pixel-border border-zinc-800">
                  <div className="flex-1 space-y-6">
                    <h2 className="text-[14px] uppercase text-red-500 font-black">Altar de Mint Real</h2>
                    <p className="text-[9px] text-zinc-500 leading-relaxed uppercase">
                      Esta ação requer a aprovação de $ARC e um Mint ERC-721 na rede Fuji.
                    </p>
                    
                    {gameState.inventory.length > 0 ? (
                      <div className="space-y-4">
                        <div className="text-[8px] text-red-400 font-bold uppercase mb-2">NFT Ativo: {gameState.inventory[0].name}</div>
                        <button 
                          onClick={burnHero} 
                          className="w-full bg-red-900 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-red-800"
                        >
                          🔥 Queimar NFT no Contrato
                        </button>
                      </div>
                    ) : (
                      <button 
                        onClick={forgeHero} 
                        className="w-full bg-yellow-600 p-8 pixel-button border-4 border-white text-[12px] font-black uppercase hover:bg-yellow-500"
                      >
                        ✨ Forjar NFT Real (🪙{PACK_COST} $ARC)
                      </button>
                    )}
                  </div>
                  <div className="w-full md:w-64 aspect-square bg-zinc-950 pixel-border border-zinc-800 overflow-hidden shadow-2xl">
                    {gameState.inventory[0] ? (
                      <img src={gameState.inventory[0].image} className="w-full h-full object-cover image-pixelated" />
                    ) : (
                      <div className="flex flex-col items-center justify-center h-full text-zinc-800 p-4 text-center">
                        <div className="text-6xl mb-4">🛡️</div>
                        <div className="text-[8px] uppercase font-bold">Aguardando Deploy</div>
                      </div>
                    )}
                  </div>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
                  <div onClick={startBattle} className="p-16 bg-red-950/10 pixel-border border-red-900 hover:bg-red-900/30 cursor-pointer text-center group">
                    <h3 className="text-[12px] uppercase font-black text-red-500">Arena de Testnet</h3>
                    <p className="text-[8px] text-zinc-600 mt-4 uppercase">Ganhe Recompensas On-chain</p>
                  </div>
                  <div onClick={() => setView('mines')} className="p-16 bg-green-950/10 pixel-border border-green-900 hover:bg-green-900/30 cursor-pointer text-center group">
                    <h3 className="text-[12px] uppercase font-black text-green-500">Staking Farm</h3>
                    <p className="text-[8px] text-zinc-600 mt-4 uppercase">Simulação de Rendimento</p>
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
          </main>
          
          <footer className="p-6 text-[8px] text-zinc-600 text-center uppercase tracking-widest border-t border-zinc-900 bg-black/50">
            Fuji Testnet • {gameState.walletAddress?.slice(0, 10)}... • Avalanche Arcana
          </footer>
        </>
      )}
    </div>
  );
}
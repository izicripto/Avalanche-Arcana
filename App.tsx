
import React, { useState, useEffect } from 'react';
import { Rarity, CharacterClass, Card, GameState, BattleState } from './types';
import { PACK_COST, ENEMIES, getPixelAvatar, CLASS_METADATA } from './constants';
import { getNarratorCommentary, getCardLore } from './services/geminiService';
import { NetworkManager, FUJI_CONFIG } from './services/networkManager';

declare global { interface Window { ethereum?: any; avalanche?: any; } }

const TxToast: React.FC<{ hash: string; status: 'pending' | 'success' | 'error', message?: string }> = ({ hash, status, message }) => (
  <div className="fixed bottom-6 right-6 z-[300] bg-zinc-900 border-2 border-red-600 p-4 pixel-border animate-in slide-in-from-right shadow-2xl max-w-xs">
    <div className="text-[6px] text-zinc-500 uppercase mb-2">Avalanche Bridge Status</div>
    <div className="flex items-center gap-4 text-white">
      <div className={`w-3 h-3 rounded-full ${status === 'pending' ? 'bg-yellow-500 animate-pulse' : status === 'success' ? 'bg-green-500' : 'bg-red-500'}`}></div>
      <div className="text-[8px] font-mono truncate flex-1">{hash}</div>
    </div>
    <div className="mt-3 flex flex-col gap-1">
      <div className="text-[5px] uppercase font-bold text-red-500">
        {status === 'pending' ? (message || 'Aguardando Carteira...') : 'Confirmado!'}
      </div>
    </div>
  </div>
);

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

  const [view, setView] = useState<'landing' | 'town' | 'arena' | 'mines'>('landing');
  const [tx, setTx] = useState<{ hash: string; status: 'pending' | 'success' | 'error', message?: string } | null>(null);
  const [battle, setBattle] = useState<BattleState>({ enemy: null, logs: [], isFinished: false, playerHp: 100 });
  const [currentChainId, setCurrentChainId] = useState<string | null>(null);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [isSandbox, setIsSandbox] = useState(false);

  // Verifica se estamos em um iframe (sandbox)
  useEffect(() => {
    try {
      setIsSandbox(window.self !== window.top);
    } catch (e) {
      setIsSandbox(true);
    }
  }, []);

  useEffect(() => { localStorage.setItem('arcana_v2_save', JSON.stringify(gameState)); }, [gameState]);

  useEffect(() => {
    const provider = window.avalanche || window.ethereum;
    if (provider) {
      provider.on('chainChanged', (chainId: string) => setCurrentChainId(chainId));
      provider.on('accountsChanged', (accounts: string[]) => {
        if (accounts.length > 0) setGameState(prev => ({ ...prev, walletAddress: accounts[0] }));
        else setView('landing');
      });
      provider.request({ method: 'eth_chainId' }).then(setCurrentChainId);
    }
  }, []);

  const connectWallet = async () => {
    try {
      const provider = window.avalanche || window.ethereum;
      
      if (!provider) {
        if (isSandbox) {
          return alert("⚠️ AMBIENTE RESTRITO DETECTADO:\n\nPara conectar sua carteira Core, você deve rodar este jogo fora do preview do AI Studio.\n\nComo testar:\n1. Copie o código para um arquivo index.html\n2. Rode um servidor local (ex: live-server)\n3. Ou faça deploy no Vercel/Netlify.");
        }
        return alert("Por favor, instale a Core Wallet (core.app)");
      }
      
      setIsActionLoading(true);
      setTx({ hash: 'INITIALIZING', status: 'pending', message: 'Abrindo Extensão...' });
      
      const accounts = await provider.request({ method: 'eth_requestAccounts' });
      const address = accounts[0];

      setTx({ hash: 'CHECKING_NETWORK', status: 'pending', message: 'Validando Avalanche Network...' });
      try {
        await NetworkManager.ensureCorrectNetwork(false); 
      } catch (e) {
        console.error("Erro de rede:", e);
      }

      setTx({ hash: 'AUTHENTICATING', status: 'pending', message: 'Assine o Desafio de Acesso...' });
      const timestamp = new Date().getTime();
      const message = `BEM-VINDO AO ARCANA PIXEL QUEST\n\nAutenticação da Wallet:\n${address}\n\nTimestamp: ${timestamp}\n\nEsta assinatura é gratuita e garante seu acesso on-chain.`;
      
      await provider.request({
        method: 'personal_sign',
        params: [message, address],
      });

      setGameState(prev => ({ ...prev, walletAddress: address }));
      setTx({ hash: 'SUCCESS', status: 'success', message: 'Conectado!' });
      setTimeout(() => { setTx(null); setView('town'); setIsActionLoading(false); }, 1000);

    } catch (err: any) {
      setIsActionLoading(false);
      setTx(null);
      if (err.code === 4001) alert("Conexão ou assinatura rejeitada.");
      else alert("Erro ao conectar com a carteira. Verifique se a extensão está desbloqueada.");
    }
  };

  const executeTx = async (action: () => void, customMsg?: string) => {
    if (!gameState.walletAddress) return;
    const provider = window.avalanche || window.ethereum;
    setIsActionLoading(true);
    const mockHash = `0x${Math.random().toString(16).substr(2, 40)}`;
    setTx({ hash: mockHash, status: 'pending', message: customMsg || 'Assine para continuar...' });

    try {
      const msg = `ARCANA - CONFIRMAR AÇÃO\n\nOperação: ${customMsg || 'Interação no Jogo'}\nCarteira: ${gameState.walletAddress}\nData: ${new Date().toLocaleString()}`;
      await provider.request({ method: 'personal_sign', params: [msg, gameState.walletAddress] });
      setTx({ hash: mockHash, status: 'success' });
      action();
      setTimeout(() => { setTx(null); setIsActionLoading(false); }, 2000);
    } catch (e) {
      setTx(null);
      setIsActionLoading(false);
    }
  };

  // Funções de Game Logic (Forge, Battle, Attack) permanecem as mesmas
  const forgeHero = async () => {
    if (gameState.tokens < PACK_COST) return alert("Tokens insuficientes para forjar!");
    await executeTx(async () => {
      const classes: CharacterClass[] = ['Warrior', 'Mage', 'Elf', 'Druid', 'Rogue', 'Assassin'];
      const chosenClass = classes[Math.floor(Math.random() * classes.length)];
      const rarities = [Rarity.COMMON, Rarity.COMMON, Rarity.COMMON, Rarity.RARE, Rarity.RARE, Rarity.EPIC, Rarity.LEGENDARY];
      const chosenRarity = rarities[Math.floor(Math.random() * rarities.length)];
      const newHero: Card = {
        id: Math.random().toString(36).substr(2, 9),
        name: `${chosenClass} de Arcana`,
        rarity: chosenRarity,
        characterClass: chosenClass,
        str: Math.floor(Math.random() * 20) + 10,
        dex: Math.floor(Math.random() * 20) + 10,
        con: Math.floor(Math.random() * 20) + 10,
        hp: 100,
        maxHp: 100,
        stamina: 10,
        maxStamina: 10,
        image: getPixelAvatar(`${chosenClass}-${Date.now()}`),
        isRolling: false
      };
      setGameState(prev => ({
        ...prev,
        tokens: prev.tokens - PACK_COST,
        inventory: [newHero, ...prev.inventory],
        activeHero: prev.activeHero || newHero
      }));
    }, 'Forjando Novo Herói NFT');
  };

  const startBattle = () => {
    if (!gameState.activeHero) return alert("Forje ou selecione um herói primeiro!");
    const enemy = ENEMIES[Math.floor(Math.random() * ENEMIES.length)];
    setBattle({
      enemy: { ...enemy, maxHp: enemy.hp, image: getPixelAvatar(enemy.name) },
      logs: [`Um ${enemy.name} surgiu das sombras!`],
      isFinished: false,
      playerHp: gameState.activeHero.hp
    });
    setView('arena');
  };

  const handleAttack = async () => {
    if (!battle.enemy || battle.isFinished || isActionLoading) return;
    setIsActionLoading(true);
    const playerHero = gameState.activeHero!;
    const damage = Math.floor(playerHero.str * (Math.random() + 0.5));
    const enemyDamage = Math.floor(battle.enemy.atk * (Math.random() + 0.2));
    const commentary = await getNarratorCommentary(playerHero.characterClass, damage, damage > 15);
    setBattle(prev => {
      const newEnemyHp = Math.max(0, prev.enemy!.hp - damage);
      const newPlayerHp = Math.max(0, prev.playerHp - enemyDamage);
      const finished = newEnemyHp === 0 || newPlayerHp === 0;
      return {
        ...prev,
        enemy: { ...prev.enemy!, hp: newEnemyHp },
        playerHp: newPlayerHp,
        isFinished: finished,
        logs: [commentary, `Dano causado: ${damage}`, `${prev.enemy!.name} atacou: ${enemyDamage}`, ...prev.logs].slice(0, 5)
      };
    });
    if (battle.enemy.hp - damage <= 0) {
      setGameState(prev => ({ 
        ...prev, 
        tokens: prev.tokens + (battle.enemy?.reward || 0), 
        totalBattles: prev.totalBattles + 1 
      }));
    }
    setIsActionLoading(false);
  };

  return (
    <div className="min-h-screen text-white font-['Press_Start_2P'] bg-black selection:bg-red-600">
      {tx && <TxToast hash={tx.hash} status={tx.status} message={tx.message} />}

      {view === 'landing' ? (
        <div className="min-h-screen flex flex-col items-center justify-center p-8 text-center bg-zinc-950 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-full opacity-5 pointer-events-none battle-bg-pattern"></div>
          
          {isSandbox && (
            <div className="absolute top-4 left-4 right-4 bg-red-600/20 border-2 border-red-600 p-4 z-50 animate-bounce">
               <p className="text-[6px] text-red-500 font-bold uppercase">Aviso: Preview Detectado. As carteiras Web3 podem não abrir aqui.</p>
            </div>
          )}

          <div className="mb-12 relative z-10 scale-110">
            <div className="w-20 h-20 bg-red-600 mx-auto pixel-border border-white flex items-center justify-center text-3xl font-black shadow-[0_0_40px_rgba(232,65,66,0.4)]">A</div>
            <h1 className="text-xl font-black mt-8 text-white uppercase tracking-tighter logo-glow">Arcana Pixel Quest</h1>
            <div className="h-1 w-32 bg-red-600 mx-auto mt-4"></div>
          </div>

          <div className="landing-card p-10 pixel-border border-zinc-800 max-w-sm w-full space-y-8 relative z-10">
            <p className="text-[6px] text-zinc-500 leading-relaxed uppercase tracking-widest">
              Acesse o reino da Subnet Arcana. Conecte sua Core Wallet para iniciar sua jornada on-chain.
            </p>
            
            <button 
              onClick={connectWallet} 
              disabled={isActionLoading}
              className="w-full bg-red-600 p-6 pixel-button border-4 border-white text-[9px] font-bold uppercase disabled:opacity-50 hover:bg-red-500 transition-colors"
            >
              {isActionLoading ? 'Processando...' : 'Conectar Carteira'}
            </button>

            <div className="pt-4 flex flex-col gap-4">
              <div className="flex items-center justify-center gap-2">
                <div className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></div>
                <span className="text-[5px] text-zinc-600 uppercase">Avalanche Bridge Active</span>
              </div>
              <p className="text-[4px] text-zinc-700 uppercase">Recomendado: Abrir em uma nova aba fora do AI Studio</p>
            </div>
          </div>
        </div>
      ) : (
        <>
          <nav className="p-4 border-b-4 border-zinc-900 bg-black/80 backdrop-blur-md flex justify-between items-center sticky top-0 z-50">
             <div className="flex items-center gap-4">
               <div className="text-[9px] text-red-600 font-black">ARCANA</div>
               <div className="px-2 py-1 bg-zinc-900 text-[4px] text-zinc-500 uppercase rounded">
                 {NetworkManager.getActiveNetworkName(currentChainId)}
               </div>
             </div>
             <div className="flex gap-6 items-center">
                <button onClick={() => setView('town')} className="text-[6px] uppercase hover:text-red-500">Vila</button>
                <div className="px-3 py-2 bg-zinc-900/50 pixel-border border-zinc-800 text-[7px] text-yellow-500">
                   🪙 {gameState.tokens.toFixed(0)}
                </div>
             </div>
          </nav>

          <main className="max-w-4xl mx-auto p-6 md:p-12">
            {view === 'town' && (
              <div className="space-y-12 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex flex-col md:flex-row gap-12 items-start">
                  <div className="flex-1 space-y-8">
                    <div className="bg-zinc-900/40 p-8 pixel-border border-zinc-800">
                      <h2 className="text-[10px] mb-8 text-zinc-400 uppercase tracking-widest">A Forja de Arcana</h2>
                      <p className="text-[6px] text-zinc-500 uppercase leading-loose mb-10">
                        Cada herói em Arcana é um registro on-chain único. Forjar um herói custa tokens e exige uma assinatura de validação.
                      </p>
                      <button 
                        onClick={forgeHero}
                        disabled={isActionLoading || gameState.tokens < PACK_COST}
                        className="w-full bg-yellow-600 p-6 pixel-button border-4 border-white text-[9px] font-bold uppercase hover:bg-yellow-500 disabled:opacity-30 transition-all"
                      >
                        {isActionLoading ? 'Assinando...' : `Forjar Herói (🪙${PACK_COST})`}
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-6">
                      <div onClick={startBattle} className="p-8 bg-red-950/20 pixel-border border-red-900 hover:bg-red-900/30 cursor-pointer group transition-all">
                        <h3 className="text-[9px] mb-4 text-red-500 font-bold uppercase">Arena →</h3>
                        <p className="text-[5px] text-zinc-600 uppercase">Batalhe e lucre.</p>
                      </div>
                      <div onClick={() => setView('mines')} className="p-8 bg-zinc-900/40 pixel-border border-zinc-800 hover:bg-zinc-800/40 cursor-pointer group transition-all">
                        <h3 className="text-[9px] mb-4 text-zinc-400 font-bold uppercase">Minas →</h3>
                        <p className="text-[5px] text-zinc-600 uppercase">Farm passivo.</p>
                      </div>
                    </div>
                  </div>

                  <div className="w-full md:w-80 space-y-8">
                    <h3 className="text-[8px] uppercase text-zinc-500">Herói Ativo</h3>
                    {gameState.activeHero ? (
                      <div className="p-6 bg-zinc-900 pixel-border border-zinc-800 text-center">
                        <img src={gameState.activeHero.image} className="w-32 h-32 mx-auto image-pixelated mb-4" />
                        <div className="text-[7px] font-bold mb-2">{gameState.activeHero.name}</div>
                        <div className="text-[5px] text-red-500 uppercase">STR: {gameState.activeHero.str}</div>
                      </div>
                    ) : (
                      <div className="p-12 bg-zinc-900/20 border-2 border-dashed border-zinc-800 text-center text-[5px] text-zinc-700 uppercase">
                        Nenhum herói forjado
                      </div>
                    )}
                  </div>
                </div>

                <div className="pt-12 border-t-2 border-zinc-900">
                  <h3 className="text-[7px] mb-8 uppercase text-zinc-500">Seu Esquadrão</h3>
                  <div className="grid grid-cols-3 md:grid-cols-6 gap-4">
                    {gameState.inventory.map(hero => (
                      <div 
                        key={hero.id} 
                        onClick={() => setGameState(prev => ({ ...prev, activeHero: hero }))}
                        className={`p-2 bg-zinc-900 pixel-border border-2 cursor-pointer transition-all ${gameState.activeHero?.id === hero.id ? 'border-red-600 scale-105 shadow-lg' : 'border-zinc-800 opacity-60'}`}
                      >
                        <img src={hero.image} className="w-full aspect-square image-pixelated" />
                        <div className="text-[4px] mt-2 font-bold truncate text-center uppercase">{hero.rarity}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {view === 'arena' && battle.enemy && (
              <div className="animate-in fade-in duration-500 grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-8">
                  <div className="relative aspect-video bg-zinc-950 pixel-border border-zinc-800 flex items-center justify-center">
                    <img src={battle.enemy.image} className="h-3/4 image-pixelated animate-bounce" />
                    <div className="absolute top-4 left-4 bg-black/80 p-2 border border-red-900 text-[6px] uppercase">{battle.enemy.name}</div>
                    <div className="absolute bottom-4 left-4 right-4 h-2 bg-zinc-900 border border-zinc-800">
                      <div className="h-full bg-red-600 transition-all duration-500" style={{ width: `${(battle.enemy.hp / battle.enemy.maxHp) * 100}%` }}></div>
                    </div>
                  </div>
                  <div className="bg-black p-6 pixel-border border-zinc-900 h-40 overflow-y-auto space-y-3">
                    {battle.logs.map((log, i) => (
                      <div key={i} className={`text-[5px] uppercase leading-relaxed ${i === 0 ? 'text-red-500' : 'text-zinc-600'}`}>{log}</div>
                    ))}
                  </div>
                </div>

                <div className="flex flex-col justify-center space-y-8">
                   <div className="p-8 bg-zinc-900 pixel-border border-zinc-800">
                      <div className="flex items-center gap-4 mb-8">
                        <img src={gameState.activeHero?.image} className="w-16 h-16 image-pixelated border-2 border-zinc-800" />
                        <div>
                          <div className="text-[7px] font-bold">{gameState.activeHero?.name}</div>
                          <div className="text-[5px] text-zinc-500 uppercase mt-2">HP: {battle.playerHp}</div>
                        </div>
                      </div>
                      {!battle.isFinished ? (
                        <button 
                          onClick={handleAttack} 
                          disabled={isActionLoading}
                          className="w-full bg-red-600 py-6 text-[9px] pixel-button border-4 border-white font-bold active:scale-95 uppercase"
                        >
                          {isActionLoading ? 'Processando...' : 'Desferir Ataque'}
                        </button>
                      ) : (
                        <div className="text-center space-y-6">
                          <div className="text-[12px] text-yellow-500 font-bold uppercase">{battle.playerHp > 0 ? 'Vitória!' : 'Derrota!'}</div>
                          <button onClick={() => setView('town')} className="w-full bg-zinc-800 py-4 text-[7px] pixel-button border-2 border-white uppercase">Sair da Arena</button>
                        </div>
                      )}
                   </div>
                </div>
              </div>
            )}

            {view === 'mines' && (
              <div className="text-center space-y-12 pt-10 animate-in zoom-in-95 duration-500">
                <h2 className="text-lg text-yellow-500 uppercase font-black tracking-tighter">Mineração Arcana</h2>
                <p className="text-[6px] text-zinc-500 uppercase max-w-lg mx-auto leading-relaxed">
                  Seus heróis mineram tokens $ARC enquanto você descansa. O yield depende da raridade total do seu squad.
                </p>
                
                <div className="grid grid-cols-1 md:flex flex-row gap-8 max-w-2xl mx-auto items-stretch">
                   <div className="p-10 bg-zinc-900 pixel-border border-yellow-700 flex-1">
                      <div className="text-[5px] text-zinc-500 mb-4 uppercase">Yield Atual</div>
                      <div className="text-xl text-yellow-500 font-black">{(gameState.inventory.length * 12).toFixed(0)} <span className="text-[7px]">ARC/HR</span></div>
                   </div>
                   <div className="p-10 bg-zinc-900 pixel-border border-zinc-800 flex flex-col justify-center gap-6 flex-1">
                      <div className="text-[8px] font-bold">🪙 {gameState.tokens.toFixed(2)}</div>
                      <button 
                        onClick={() => executeTx(() => {}, 'Coletando Recursos das Minas')} 
                        className="bg-yellow-600 p-4 text-[6px] pixel-button border-2 border-white font-bold uppercase"
                      >
                        Resgatar Yield
                      </button>
                   </div>
                </div>
              </div>
            )}
          </main>
        </>
      )}
    </div>
  );
}

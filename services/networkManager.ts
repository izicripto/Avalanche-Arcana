
export const ARCANA_SUBNET_CONFIG = {
  chainId: "0x31011",
  chainName: "Avalanche Arcana Subnet",
  nativeCurrency: {
    name: "AVAX",
    symbol: "AVAX",
    decimals: 18
  },
  rpcUrls: ["https://subnets.avax.network/R2jLebHa7Y53T2axxbf8FCtJs187tSDEMX7s4i7oDgc4cPvNU/rpc"],
  blockExplorerUrls: ["https://subnets.avax.network/R2jLebHa7Y53T2axxbf8FCtJs187tSDEMX7s4i7oDgc4cPvNU"]
};

export const FUJI_CONFIG = {
  chainId: "0xa869", // 43113 em decimal
  chainName: "Avalanche Fuji Testnet",
  nativeCurrency: {
    name: "AVAX",
    symbol: "AVAX",
    decimals: 18
  },
  rpcUrls: ["https://api.avax-test.network/ext/bc/C/rpc"],
  blockExplorerUrls: ["https://testnet.snowtrace.io/"]
};

export class NetworkManager {
  static async switchToNetwork(config: any) {
    // Fix: Access avalanche and ethereum providers using type assertion on window to resolve TS errors
    const provider = (window as any).avalanche || (window as any).ethereum;
    if (!provider) return;

    try {
      await provider.request({
        method: 'wallet_switchEthereumChain',
        params: [{ chainId: config.chainId }],
      });
    } catch (switchError: any) {
      if (switchError.code === 4902) {
        await provider.request({
          method: 'wallet_addEthereumChain',
          params: [config],
        });
      }
    }
  }

  static async ensureCorrectNetwork(useSubnet = false) {
    await this.switchToNetwork(useSubnet ? ARCANA_SUBNET_CONFIG : FUJI_CONFIG);
  }

  static getActiveNetworkName(chainId: string | null) {
    if (!chainId) return "Offline";
    const normalized = chainId.toLowerCase();
    if (normalized === "0xa869") return "Avalanche Fuji";
    if (normalized === "0x31011") return "Arcana Subnet";
    return "Rede Desconhecida";
  }
}

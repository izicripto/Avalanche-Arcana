
# 🏔️ Avalanche Arcana - Pixel Quest

**Avalanche Arcana** é um RPG pixel art "no-build" projetado especificamente para o programa **Avalanche Build Games**. O jogo utiliza a **Subnet Arcana** para registro de ativos e a **API Google Gemini** para narração narrativa procedural.

## 🌟 Por que este projeto é um forte candidato?

1.  **Integração IA-Blockchain**: A IA não é apenas um chat, mas o "Mestre do Jogo" que narra batalhas e gera lendas para os heróis em tempo real.
2.  **Arquitetura No-Build**: Utiliza Módulos ES6 nativos e `esm.sh`, eliminando a necessidade de bundlers pesados, facilitando o deploy e a manutenção.
3.  **Avalanche Subnet Ready**: Configurado para funcionar nativamente na Fuji Testnet e em Subnets customizadas através da Core Wallet.
4.  **Tokenomics Sustentável**: Simulação de queima de tokens no "Forge" e rendimento passivo através das "Mines".

## 🚀 Como fazer o Deploy no Vercel

Como este projeto usa módulos modernos diretamente no navegador, o deploy é simples:

1.  **Repositório**: Suba todos os arquivos para um repositório no seu GitHub.
2.  **Vercel**:
    *   Crie um novo projeto no Vercel e importe seu repositório.
    *   No campo **Build & Development Settings**, você pode deixar as configurações padrão (não há comando de build).
    *   **IMPORTANTE**: Vá em **Environment Variables** e adicione:
        *   `API_KEY`: Sua chave de API do Google Gemini (obtenha em [aistudio.google.com](https://aistudio.google.com/app/apikey)).
3.  **Core Wallet**: Acesse sua URL do Vercel (`https://...`) e a extensão da Core Wallet será detectada automaticamente.

## 🛠️ Tecnologias
- **React 19** (via ESM)
- **Tailwind CSS**
- **Ethers.js v6**
- **Google GenAI SDK** (Gemini 3 Flash)
- **Avalanche C-Chain & Subnets**

## 📜 Licença
MIT - Criado para o Avalanche Build Games 2024.

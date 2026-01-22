
# 🏔️ Avalanche Arcana - Pixel Quest

**Avalanche Arcana** is a cutting-edge Web3 RPG built for the Avalanche Build Games program. It combines retro pixel art aesthetics with modern blockchain mechanics, featuring NFT hero crafting, strategic D20-based combat, a community-driven marketplace, and simulated tokenomics.

## 🚀 Features

- **Forge Your Hero**: Summon unique heroes with procedural attributes and rarities (Common to Legendary).
- **On-Chain Identity**: Every hero is a potential NFT with unique stats (STR, DEX, CON).
- **Dungeon Crawler**: Strategic turn-based combat using D20 dice rolls, powered by AI-generated narratives.
- **Dynamic Marketplace**: List your heroes for sale, buy new souls, or reclaim listed assets (with a 0.5% protocol fee).
- **Ranking & Seasons**: Compete for points to climb the leaderboard and win a share of the Season Reward Pool.
- **AI Integration**: Powered by Google Gemini API for dynamic combat narration and procedurally generated character/monster portraits.
- **Avalanche Ecosystem**: Built to simulate the high-speed, low-cost environment of the Avalanche network.

## 🛠️ Tech Stack

- **Frontend**: React 19, Tailwind CSS.
- **AI Engine**: Google Gemini API (@google/genai).
- **Blockchain Interface**: Simulated Avalanche wallet connection & transaction signing.
- **Design**: Retro 16-bit Pixel Art.

## 📦 Getting Started

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/avalanche-arcana.git
   ```
2. **Setup Environment**:
   Ensure you have a valid Google Gemini API Key. The app expects it in `process.env.API_KEY`.
3. **Run the App**:
   Since the project uses ES Modules and a CDN-based import map, you can serve it using any static file server (like VS Code Live Server or `npx serve .`).

## 📜 Tokenomics ($ARC)

- **Utility**: Invocations (Packs), Marketplace Trading, Stamina Recovery.
- **Burn Mechanics**: 80% of Summon costs are burned. 0.5% Marketplace cancellation fees are burned to the protocol pool.
- **Reward Pool**: Seasonal rewards distributed to top players from the Genesis Pool.

## 🛡️ License

This project is licensed under the MIT License - see the LICENSE file for details.

---
*Created for the Avalanche Build Games Program 2025.*

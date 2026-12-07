# CredChain — Blockchain-Based Academic Certificate Issuance and Verification

IBCT miniproject, Academic Year 2026–27, subject *Introduction to Blockchain Technology Laboratory* (DJ19ICL503).

CredChain is a registry for issuing, verifying and revoking academic credentials on Ethereum Sepolia. Only a document hash and public, non-sensitive metadata are stored on-chain — marks, government IDs and certificate PDFs stay off-chain.

## Team

| Name | Roll number | SAP ID |
|---|---|---|
| Vedant Shinde | B049 | 60019240047 |
| Sarvesh Shirodkar | B052 | 60019240054 |
| Sahil Yewale | B063 | 60019240057 |
| Mohit Mhatre | B067 | 60019250004 |
| Veer Shah | B042 | 60019240006 |

## Repository layout

- `contracts/CredChain.sol` — Solidity smart contract (`^0.8.24`) with `issueCredential`, `revokeCredential`, `getCredential` and `verifyCredential`.
- `src/` — React 18 + ethers v6 front end (admin issue panel, public verification panel).
- `index.html`, `vite.config.js`, `package.json` — Vite application entry and configuration.
- `.env.example` — environment template; copy to `.env` before starting the app.
- `demo/CredChain_Demo_Certificate.txt` — deliberately non-sensitive sample certificate used in the demo.
- `CredChain_IBCT_Miniproject_Report.pdf` — final project report.

## Run the app locally

```bash
npm install
cp .env.example .env      # Windows: copy .env.example .env
# edit .env and set VITE_CONTRACT_ADDRESS to your deployed contract
npm run dev
```

Open the URL Vite prints (normally `http://localhost:5173`). `npm run build` produces the static site in `dist/`.

The contract expects MetaMask on Sepolia (chain id `11155111`, hex `0xaa36a7`). Deploy `CredChain.sol` in Remix with the Sepolia testnet, then paste the deployed address into `.env`. The deployed address used for the demonstration is `0x704db25c40c60dbc310dc7596cffbffdcd9d7c07` (public testnet address, not a secret).

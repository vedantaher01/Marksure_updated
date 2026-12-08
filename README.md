# MarkSure — PromptWars x ABC (H2S & NMIET Pune)

MarkSure issues and verifies academic marksheet fingerprints on Ethereum Sepolia. The issuer hashes the PDF in the browser, then submits the hash and student details through MetaMask. Employers can check a PDF or SHA-256 hash against the contract without connecting a wallet.

- **Contract:** `0x209284Ee3FD664566A4aFEAf33777a8BEc155938`
- **Network:** Ethereum Sepolia (chain ID `11155111`)
- **Public read RPC:** `https://ethereum-sepolia-rpc.publicnode.com`
- **Frontend:** static HTML, CSS and JavaScript; PDF hashing stays in the browser.

> **Privacy:** `studentInfo` is stored on-chain and is public, permanent, and visible to anyone. Do not issue real student personal information unless you have the appropriate authorization and consent. Use synthetic data for demonstrations.
>
> **Verification:** MarkSure compares exact PDF bytes via SHA-256. A changed/re-exported PDF has a different hash. An RPC timeout or network failure is reported as unavailable, never as tampered. The verifier applies a 1.8-second RPC timeout; this is a best-effort limit, not a guarantee of network response time.

## Deploy on Vercel

1. Push or clone this repository into your GitHub account.
2. In [Vercel](https://vercel.com), choose **Add New → Project**, import `vedantaher01/Marksure_updated`, and deploy. The site is static, so no build command or environment variables are required.
3. Vercel serves `index.html` from the repository root. Once deployment finishes, Vercel provides the public URL.

You can also deploy with the Vercel CLI (Node.js 18+):

```sh
npm install --global vercel@latest
vercel login
vercel --prod
```

## Run locally

The app can be served as static files, or run with the included Node server:

```sh
node server.js
```

Open `http://localhost:8080`. Set `PORT` to use a different local port. The app loads ethers.js and QRCode.js from public CDNs, so those features require network access.

## Contract calls

The issuer calls `issueMarksheet(string _pdfHash, string _studentInfo)` and checks `collegeAdmin()` before submitting. The verifier calls `verifyMarksheet(string _pdfHash)`, which returns a validity boolean and the stored student details. The QR code encodes the SHA-256 hash.

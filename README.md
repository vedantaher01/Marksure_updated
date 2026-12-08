# MarkSure — PromptWars x ABC (H2S & NMIET Pune)

MarkSure issues and verifies academic marksheet fingerprints on Ethereum Sepolia. The issuer hashes the PDF in the browser, then submits the hash and student details through MetaMask. Employers can check a PDF or SHA-256 hash against the contract without connecting a wallet.

- **Contract:** `0x209284Ee3FD664566A4aFEAf33777a8BEc155938`
- **Network:** Ethereum Sepolia (chain ID `11155111`)
- **Public read RPC:** `https://ethereum-sepolia-rpc.publicnode.com`
- **Frontend:** static HTML, CSS and JavaScript; PDF hashing stays in the browser.

> **Privacy:** `studentInfo` is stored on-chain and is public, permanent, and visible to anyone. Do not issue real student personal information unless you have the appropriate authorization and consent. Use synthetic data for demonstrations.
>
> **Verification:** MarkSure compares exact PDF bytes via SHA-256. A changed/re-exported PDF has a different hash. An RPC timeout or network failure is reported as unavailable, never as tampered. The verifier applies a 1.8-second RPC timeout; this is a best-effort limit, not a guarantee of network response time.

## Run locally

Use Node.js 18 or newer:

```sh
node server.js
```

Open `http://localhost:8080`. Set `PORT` to use a different local port. The app loads ethers.js and QRCode.js from public CDNs, so those features require network access.

## Build and deploy to Google Cloud Run

The included Dockerfile serves the static app with a small Node HTTP server and listens on Cloud Run's `PORT` (default `8080`). With Google Cloud SDK installed and authenticated to a project with Cloud Run and Cloud Build enabled:

```sh
gcloud config set project project-8472e617-76ce-4563-b0e
gcloud run deploy marksure \
  --source . \
  --project project-8472e617-76ce-4563-b0e \
  --region asia-south1 \
  --allow-unauthenticated
```

Cloud Run prints the public service URL after a successful deployment. This repository change does not itself deploy the service; deployment requires valid Google Cloud credentials and project permissions.

## Contract calls

The issuer calls `issueMarksheet(string _pdfHash, string _studentInfo)` and checks `collegeAdmin()` before submitting. The verifier calls `verifyMarksheet(string _pdfHash)`, which returns a validity boolean and the stored student details. The QR code encodes the SHA-256 hash.

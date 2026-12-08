const CONTRACT = "0x209284Ee3FD664566A4aFEAf33777a8BEc155938";
const RPC = "https://ethereum-sepolia-rpc.publicnode.com";
const CHAIN_ID = 11155111;
const ABI = [
  "function issueMarksheet(string _pdfHash, string _studentInfo)",
  "function collegeAdmin() view returns (address)",
  "function studentDetails(string) view returns (string)",
  "function verifyMarksheet(string _pdfHash) view returns (bool, string)"
];

const $ = (id) => document.getElementById(id);

function show(el, text, kind = "") {
  el.hidden = false;
  el.className = "result " + kind;
  el.textContent = text; // On-chain strings are never interpreted as HTML.
}

async function sha256(file) {
  const digest = await crypto.subtle.digest("SHA-256", await file.arrayBuffer());
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

let reader;
function readContract() {
  if (!reader) {
    const network = ethers.Network.from(CHAIN_ID);
    const provider = new ethers.JsonRpcProvider(RPC, network, { staticNetwork: network });
    reader = new ethers.Contract(CONTRACT, ABI, provider);
  }
  return reader;
}

function withTimeout(promise, ms) {
  let timer;
  const limit = new Promise((_, reject) => {
    timer = setTimeout(() => reject(new Error("Sepolia RPC did not answer within 1.8 seconds. Please retry.")), ms);
  });
  return Promise.race([promise, limit]).finally(() => clearTimeout(timer));
}

// Tabs
for (const tab of ["issue", "verify"]) {
  $("tab-" + tab).onclick = () => {
    for (const t of ["issue", "verify"]) {
      $(t).hidden = t !== tab;
      $("tab-" + t).setAttribute("aria-selected", t === tab);
    }
  };
}

// College Issuer
async function connectWallet() {
  if (!window.ethereum) throw new Error("MetaMask not found. Install it and reload this page.");
  await window.ethereum.request({ method: "eth_requestAccounts" });
  await window.ethereum.request({
    method: "wallet_switchEthereumChain",
    params: [{ chainId: "0x" + CHAIN_ID.toString(16) }]
  });
  const provider = new ethers.BrowserProvider(window.ethereum);
  return provider.getSigner();
}

$("issueForm").onsubmit = async (e) => {
  e.preventDefault();
  const status = $("issueStatus");
  $("issueBtn").disabled = true;
  $("qrBox").hidden = true;
  try {
    const name = $("name").value.trim();
    const roll = $("roll").value.trim();
    const file = $("issueFile").files[0];
    if (!name || !roll || !file) throw new Error("Enter name, roll number and a PDF.");

    show(status, "Hashing PDF in your browser…");
    const hash = await sha256(file);

    show(status, "Connecting to MetaMask on Sepolia…");
    const signer = await connectWallet();
    const contract = new ethers.Contract(CONTRACT, ABI, signer);

    const admin = await contract.collegeAdmin();
    const me = await signer.getAddress();
    if (admin.toLowerCase() !== me.toLowerCase()) {
      throw new Error("Only the college admin wallet can issue. Switch MetaMask to " + admin);
    }
    const [exists, current] = await contract.verifyMarksheet(hash);
    if (exists) throw new Error("This PDF is already issued to: " + current);

    show(status, "Confirm the transaction in MetaMask…");
    const tx = await contract.issueMarksheet(hash, `Name: ${name} | Roll No: ${roll}`);
    show(status, "Waiting for confirmation…\nTransaction: " + tx.hash);
    await tx.wait();

    show(status, `Marksheet issued.\nHash: ${hash}\nTransaction: ${tx.hash}`, "ok");
    $("qr").replaceChildren();
    new QRCode($("qr"), { text: hash, width: 240, height: 240, correctLevel: QRCode.CorrectLevel.M });
    $("download").onclick = () => {
      const canvas = $("qr").querySelector("canvas");
      if (!canvas) return;
      // Add a white border so scanners can read the saved image.
      const out = document.createElement("canvas");
      out.width = canvas.width + 32;
      out.height = canvas.height + 32;
      const ctx = out.getContext("2d");
      ctx.fillStyle = "#fff";
      ctx.fillRect(0, 0, out.width, out.height);
      ctx.drawImage(canvas, 16, 16);
      const a = document.createElement("a");
      a.href = out.toDataURL("image/png");
      a.download = `MarkSure-${roll.replace(/[^a-z0-9-]/gi, "_")}.png`;
      a.click();
    };
    $("qrBox").hidden = false;
  } catch (err) {
    show(status, err.code === 4001 || err.code === "ACTION_REJECTED"
      ? "Request rejected in MetaMask."
      : err.shortMessage || err.message, "bad");
  } finally {
    $("issueBtn").disabled = false;
  }
};

// Employer Verifier (public Sepolia RPC; no wallet required)
$("verifyFile").onchange = () => { $("hashInput").value = ""; $("verifyStatus").hidden = true; };
$("hashInput").oninput = () => { $("verifyFile").value = ""; $("verifyStatus").hidden = true; };

$("verifyForm").onsubmit = async (e) => {
  e.preventDefault();
  const status = $("verifyStatus");
  $("verifyBtn").disabled = true;
  try {
    const file = $("verifyFile").files[0];
    const hash = file ? await sha256(file) : $("hashInput").value.trim().toLowerCase().replace(/^0x/, "");
    if (!/^[0-9a-f]{64}$/.test(hash)) throw new Error("Upload a PDF or paste a 64-character SHA-256 hash.");

    show(status, "Checking the Sepolia blockchain…");
    const start = performance.now();
    const [valid, details] = await withTimeout(readContract().verifyMarksheet(hash), 1800);
    const secs = ((performance.now() - start) / 1000).toFixed(2);

    show(status, valid
      ? `✅ Verified\n${details}\nHash: ${hash}\nChecked in ${secs}s`
      : `❌ Tampered / Invalid\nNo marksheet with this hash was issued.\nHash: ${hash}\nChecked in ${secs}s`,
      valid ? "ok" : "bad");
  } catch (err) {
    // RPC/network failures are not equivalent to a tampered document.
    show(status, "Could not verify: " + (err.shortMessage || err.message));
  } finally {
    $("verifyBtn").disabled = false;
  }
};

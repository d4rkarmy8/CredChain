import React, { useEffect, useState } from "react";
import { BrowserProvider, Contract, isAddress, keccak256, toUtf8Bytes } from "ethers";
import { CONTRACT_ABI, CONTRACT_ADDRESS, SEPOLIA_CHAIN_ID } from "./contract";

const emptyIssue = { certificateNumber: "", recipient: "", documentHash: "", credentialType: "", metadataURI: "" };
const shortAddress = (address) => address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "";
const idFor = (value) => keccak256(toUtf8Bytes(value.trim()));
const validHash = (value) => /^0x[a-fA-F0-9]{64}$/.test(value.trim());
const displayDate = (seconds) => new Date(Number(seconds) * 1000).toLocaleString();

export default function App() {
  const [account, setAccount] = useState("");
  const [chainId, setChainId] = useState("");
  const [admin, setAdmin] = useState("");
  const [notice, setNotice] = useState("");
  const [issue, setIssue] = useState(emptyIssue);
  const [lookup, setLookup] = useState({ certificateNumber: "", documentHash: "" });
  const [result, setResult] = useState(null);
  const [revoke, setRevoke] = useState({ certificateNumber: "", reason: "" });
  const [busy, setBusy] = useState(false);

  const configured = /^0x[a-fA-F0-9]{40}$/.test(CONTRACT_ADDRESS);
  const metaMaskAvailable = typeof window !== "undefined" && Boolean(window.ethereum?.isMetaMask);
  const onSepolia = chainId.toLowerCase() === SEPOLIA_CHAIN_ID;
  const isAdmin = account && admin && account.toLowerCase() === admin.toLowerCase();

  const getProvider = () => {
    if (!window.ethereum) throw new Error("MetaMask was not detected. Install its browser extension first.");
    return new BrowserProvider(window.ethereum);
  };
  const getContract = async (withSigner = false) => {
    if (!configured) throw new Error("Set VITE_CONTRACT_ADDRESS in .env after deployment, then restart the app.");
    const provider = getProvider();
    return new Contract(CONTRACT_ADDRESS, CONTRACT_ABI, withSigner ? await provider.getSigner() : provider);
  };

  const refresh = async () => {
    if (!window.ethereum) return;
    const provider = getProvider();
    const network = await provider.getNetwork();
    setChainId(`0x${network.chainId.toString(16)}`);
    const accounts = await provider.send("eth_accounts", []);
    setAccount(accounts[0] || "");
    if (configured) {
      try { setAdmin(await (await getContract()).administrator()); } catch { setAdmin(""); }
    }
  };

  useEffect(() => {
    refresh();
    if (!window.ethereum) return;
    const changed = () => refresh();
    window.ethereum.on("accountsChanged", changed);
    window.ethereum.on("chainChanged", changed);
    return () => {
      window.ethereum.removeListener("accountsChanged", changed);
      window.ethereum.removeListener("chainChanged", changed);
    };
  }, [configured]);

  const connectWallet = async () => {
    try {
      const provider = getProvider();
      await provider.send("eth_requestAccounts", []);
      await refresh();
      setNotice("Wallet connected.");
    } catch (error) { setNotice(error.shortMessage || error.message); }
  };

  const switchToSepolia = async () => {
    try {
      await window.ethereum.request({ method: "wallet_switchEthereumChain", params: [{ chainId: SEPOLIA_CHAIN_ID }] });
      await refresh();
    } catch (error) { setNotice(error.shortMessage || "Please select Sepolia manually in MetaMask."); }
  };

  const issueCredential = async (event) => {
    event.preventDefault();
    if (!issue.certificateNumber.trim() || !issue.credentialType.trim()) return setNotice("Certificate number and credential type are required.");
    if (!isAddress(issue.recipient)) return setNotice("Enter a valid recipient wallet address.");
    if (!validHash(issue.documentHash)) return setNotice("Document hash must be a 32-byte value beginning with 0x.");
    try {
      setBusy(true); setNotice("Confirm the issue transaction in MetaMask…");
      const contract = await getContract(true);
      const tx = await contract.issueCredential(idFor(issue.certificateNumber), issue.recipient, issue.documentHash.trim(), issue.credentialType.trim(), issue.metadataURI.trim());
      setNotice(`Transaction submitted: ${tx.hash}. Waiting for confirmation…`);
      await tx.wait();
      setNotice("Credential issued successfully on Sepolia."); setIssue(emptyIssue);
    } catch (error) { setNotice(error.shortMessage || error.reason || error.message); }
    finally { setBusy(false); }
  };

  const verify = async (event) => {
    event.preventDefault();
    if (!lookup.certificateNumber.trim() || !validHash(lookup.documentHash)) return setNotice("Enter a certificate number and its valid 0x document hash.");
    try {
      setBusy(true); setResult(null);
      const contract = await getContract();
      const certificateId = idFor(lookup.certificateNumber);
      const [valid, recipient, issuedAt] = await contract.verifyCredential(certificateId, lookup.documentHash.trim());
      let credential = null;
      try { credential = await contract.getCredential(certificateId); } catch { /* unknown ID is an invalid result */ }
      setResult({ valid, recipient, issuedAt, certificateId, credential });
      setNotice(valid ? "Credential is authentic and active." : "Credential is not valid: check the number, document hash, or revocation status.");
    } catch (error) { setNotice(error.shortMessage || error.reason || error.message); }
    finally { setBusy(false); }
  };

  const revokeCredential = async (event) => {
    event.preventDefault();
    if (!revoke.certificateNumber.trim()) return setNotice("Enter a certificate number.");
    try {
      setBusy(true); setNotice("Confirm the revocation transaction in MetaMask…");
      const tx = await (await getContract(true)).revokeCredential(idFor(revoke.certificateNumber), revoke.reason.trim() || "Revoked by issuer");
      await tx.wait(); setNotice("Credential revoked. The original issuance remains auditable on-chain."); setRevoke({ certificateNumber: "", reason: "" });
    } catch (error) { setNotice(error.shortMessage || error.reason || error.message); }
    finally { setBusy(false); }
  };

  return <main>
    <header className="hero">
      <div><p className="eyebrow">SEPOLIA TESTNET · ACADEMIC CREDENTIALS</p><h1>Cred<span>Chain</span></h1><p className="subtitle">Issue, verify and revoke academic credentials with an immutable Ethereum record.</p></div>
      <div className="wallet"><span className={onSepolia ? "dot good" : "dot"}></span>{account ? shortAddress(account) : metaMaskAvailable ? "Wallet not connected" : "MetaMask not detected"}<button onClick={account ? switchToSepolia : connectWallet}>{account ? (onSepolia ? "Sepolia connected" : "Switch to Sepolia") : "Connect MetaMask"}</button></div>
    </header>
    {!metaMaskAvailable && <section className="alert"><strong>MetaMask is not available in this browser.</strong> Open this local site in Chrome or Edge using the same browser profile where the MetaMask extension is installed and unlocked, then refresh the page.</section>}
    {!configured && <section className="alert"><strong>Deployment required.</strong> Deploy <code>contracts/CredChain.sol</code> through Remix, put its address in <code>.env</code> as <code>VITE_CONTRACT_ADDRESS</code>, then restart the app.</section>}
    {configured && !onSepolia && <section className="alert"><strong>Testnet required.</strong> Connect MetaMask to Ethereum Sepolia (chain ID 11155111) before sending a transaction.</section>}
    {notice && <section className="notice">{notice}</section>}
    <section className="stats"><article><b>Immutable</b><span>Document hashes, not PDFs</span></article><article><b>Verifiable</b><span>Public chain read, no fee</span></article><article><b>Privacy-aware</b><span>No marks or IDs on-chain</span></article></section>
    <section className="grid">
      <article className="card verify"><h2>Verify a credential</h2><p>Enter the certificate number and hash of the original file.</p><form onSubmit={verify}><label>Certificate number<input value={lookup.certificateNumber} onChange={e => setLookup({...lookup, certificateNumber: e.target.value})} placeholder="DJ-CSE-2026-001" /></label><label>Document hash<input value={lookup.documentHash} onChange={e => setLookup({...lookup, documentHash: e.target.value})} placeholder="0x… (64 hex characters)" /></label><button disabled={busy || !configured}>Verify on blockchain</button></form>
        {result && <div className={`result ${result.valid ? "valid" : "invalid"}`}><b>{result.valid ? "✓ Valid credential" : "✕ Not valid"}</b><span>Credential ID: {result.certificateId}</span>{result.credential && <><span>Recipient: {result.recipient}</span><span>Issued: {displayDate(result.issuedAt)}</span><span>Status: {result.credential.isRevoked ? "Revoked" : "Active"}</span><span>Type: {result.credential.credentialType}</span></>}</div>}
      </article>
      <article className="card"><h2>Issuer dashboard</h2>{!account ? <p>Connect the issuing administrator wallet to issue or revoke a credential.</p> : !isAdmin ? <p>This wallet is not the contract administrator. Verification remains available to everyone.</p> : <><p>Administrator: {shortAddress(admin)}</p><p className="connection-status">Wallet: {shortAddress(account)} · Network: {onSepolia ? "Sepolia" : "Wrong network"}</p><form noValidate onSubmit={issueCredential}><label>Certificate number<input value={issue.certificateNumber} onChange={e => setIssue({...issue, certificateNumber: e.target.value})} placeholder="DJ-CSE-2026-001" /></label><label>Student wallet address<input value={issue.recipient} onChange={e => setIssue({...issue, recipient: e.target.value})} placeholder="0x…" /></label><label>Credential type<input value={issue.credentialType} onChange={e => setIssue({...issue, credentialType: e.target.value})} placeholder="B.Tech — Blockchain Technology" /></label><label>SHA-256/Keccak document hash<input value={issue.documentHash} onChange={e => setIssue({...issue, documentHash: e.target.value})} placeholder="0x… (64 hex characters)" /></label><label>Metadata URL <em>(optional)</em><input value={issue.metadataURI} onChange={e => setIssue({...issue, metadataURI: e.target.value})} placeholder="ipfs://… or https://…" /></label><button disabled={busy || !configured || !onSepolia}>{busy ? "Waiting for MetaMask…" : "Issue credential"}</button></form>{notice && <p className="form-notice">{notice}</p>}<hr/><h3>Revoke credential</h3><form noValidate onSubmit={revokeCredential}><label>Certificate number<input value={revoke.certificateNumber} onChange={e => setRevoke({...revoke, certificateNumber: e.target.value})} /></label><label>Reason<input value={revoke.reason} onChange={e => setRevoke({...revoke, reason: e.target.value})} placeholder="Administrative correction" /></label><button className="danger" disabled={busy || !configured || !onSepolia}>Revoke credential</button></form></>}</article>
    </section>
    <footer>CredChain stores a tamper-evident certificate fingerprint. Never submit a seed phrase or private key.</footer>
  </main>;
}

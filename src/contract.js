export const CONTRACT_ADDRESS = import.meta.env.VITE_CONTRACT_ADDRESS || "";

export const CONTRACT_ABI = [
  "function administrator() view returns (address)",
  "function issueCredential(bytes32 credentialId, address recipient, bytes32 documentHash, string credentialType, string metadataURI)",
  "function revokeCredential(bytes32 credentialId, string reason)",
  "function getCredential(bytes32 credentialId) view returns (tuple(address recipient, bytes32 documentHash, string credentialType, string metadataURI, uint64 issuedAt, bool isRevoked, bool exists))",
  "function verifyCredential(bytes32 credentialId, bytes32 documentHash) view returns (bool valid, address recipient, uint256 issuedAt)",
  "event CredentialIssued(bytes32 indexed credentialId, address indexed recipient, bytes32 indexed documentHash, string credentialType, string metadataURI, uint256 issuedAt)",
  "event CredentialRevoked(bytes32 indexed credentialId, string reason, uint256 revokedAt)"
];

export const SEPOLIA_CHAIN_ID = "0xaa36a7";

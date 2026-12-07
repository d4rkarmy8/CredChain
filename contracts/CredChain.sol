// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/// @title CredChain
/// @notice A registry for issuing, verifying, and revoking academic credentials.
/// @dev Store only hashes and public, non-sensitive metadata on-chain. Never store marks,
///      government IDs, or certificate PDFs directly on the blockchain.
contract CredChain {
    address public immutable administrator;

    struct Credential {
        address recipient;
        bytes32 documentHash;
        string credentialType;
        string metadataURI;
        uint64 issuedAt;
        bool isRevoked;
        bool exists;
    }

    mapping(bytes32 => Credential) private credentials;

    event CredentialIssued(
        bytes32 indexed credentialId,
        address indexed recipient,
        bytes32 indexed documentHash,
        string credentialType,
        string metadataURI,
        uint256 issuedAt
    );
    event CredentialRevoked(bytes32 indexed credentialId, string reason, uint256 revokedAt);

    error OnlyAdministrator();
    error EmptyRecipient();
    error EmptyCredentialId();
    error EmptyDocumentHash();
    error CredentialAlreadyExists();
    error CredentialNotFound();
    error CredentialAlreadyRevoked();

    modifier onlyAdministrator() {
        if (msg.sender != administrator) revert OnlyAdministrator();
        _;
    }

    constructor() {
        administrator = msg.sender;
    }

    /// @notice Issue a credential after hashing its original document off-chain.
    /// @param credentialId A deterministic, unique ID such as keccak256 of university code + certificate number.
    /// @param recipient Wallet address of the learner.
    /// @param documentHash SHA-256 or Keccak-256 hash of the original certificate PDF.
    /// @param credentialType Public description, e.g. "B.Tech Blockchain Technology".
    /// @param metadataURI Optional public IPFS/HTTPS URL containing non-sensitive metadata.
    function issueCredential(
        bytes32 credentialId,
        address recipient,
        bytes32 documentHash,
        string calldata credentialType,
        string calldata metadataURI
    ) external onlyAdministrator {
        if (credentialId == bytes32(0)) revert EmptyCredentialId();
        if (recipient == address(0)) revert EmptyRecipient();
        if (documentHash == bytes32(0)) revert EmptyDocumentHash();
        if (credentials[credentialId].exists) revert CredentialAlreadyExists();

        credentials[credentialId] = Credential({
            recipient: recipient,
            documentHash: documentHash,
            credentialType: credentialType,
            metadataURI: metadataURI,
            issuedAt: uint64(block.timestamp),
            isRevoked: false,
            exists: true
        });

        emit CredentialIssued(
            credentialId,
            recipient,
            documentHash,
            credentialType,
            metadataURI,
            block.timestamp
        );
    }

    /// @notice Revoke a previously issued credential. Its original record remains auditable.
    function revokeCredential(bytes32 credentialId, string calldata reason) external onlyAdministrator {
        Credential storage credential = credentials[credentialId];
        if (!credential.exists) revert CredentialNotFound();
        if (credential.isRevoked) revert CredentialAlreadyRevoked();

        credential.isRevoked = true;
        emit CredentialRevoked(credentialId, reason, block.timestamp);
    }

    /// @notice Return a credential record. This is a free blockchain read.
    function getCredential(bytes32 credentialId) external view returns (Credential memory) {
        Credential memory credential = credentials[credentialId];
        if (!credential.exists) revert CredentialNotFound();
        return credential;
    }

    /// @notice Convenience function used by public verification pages.
    function verifyCredential(bytes32 credentialId, bytes32 documentHash)
        external
        view
        returns (bool valid, address recipient, uint256 issuedAt)
    {
        Credential memory credential = credentials[credentialId];
        valid = credential.exists && !credential.isRevoked && credential.documentHash == documentHash;
        recipient = credential.recipient;
        issuedAt = credential.issuedAt;
    }
}

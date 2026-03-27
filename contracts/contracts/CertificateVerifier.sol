// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract CertificateVerifier {
    struct Certificate {
        string certificateId;
        bytes32 certificateHash;
        address issuer;
        uint256 issuedDate;
        bool revoked;
    }

    mapping(bytes32 => Certificate) public certificates;
    mapping(address => bool) public authorizedIssuers;
    address public admin;

    event CertificateIssued(
        bytes32 indexed certificateHash,
        address indexed issuer,
        string certificateId
    );
    event CertificateRevoked(bytes32 indexed certificateHash);
    event IssuerAuthorized(address indexed issuer);
    event IssuerRemoved(address indexed issuer);

    modifier onlyAdmin() {
        require(msg.sender == admin, "Only admin can call this function");
        _;
    }

    modifier onlyAuthorizedIssuer() {
        require(
            authorizedIssuers[msg.sender] || msg.sender == admin,
            "Not an authorized issuer"
        );
        _;
    }

    constructor() {
        admin = msg.sender;
        authorizedIssuers[msg.sender] = true;
    }

    function authorizIssuer(address _issuer) public onlyAdmin {
        authorizedIssuers[_issuer] = true;
        emit IssuerAuthorized(_issuer);
    }

    function removeIssuer(address _issuer) public onlyAdmin {
        require(_issuer != admin, "Cannot remove admin");
        authorizedIssuers[_issuer] = false;
        emit IssuerRemoved(_issuer);
    }

    function issueCertificate(
        string memory _certificateId,
        bytes32 _certificateHash
    ) public onlyAuthorizedIssuer {
        require(
            !isCertificateExists(_certificateHash),
            "Certificate already exists"
        );

        certificates[_certificateHash] = Certificate({
            certificateId: _certificateId,
            certificateHash: _certificateHash,
            issuer: msg.sender,
            issuedDate: block.timestamp,
            revoked: false
        });

        emit CertificateIssued(_certificateHash, msg.sender, _certificateId);
    }

    function verifyCertificate(
        bytes32 _certificateHash
    ) public view returns (bool isValid, Certificate memory cert) {
        if (!isCertificateExists(_certificateHash)) {
            return (false, Certificate("", bytes32(0), address(0), 0, true));
        }

        Certificate memory cert = certificates[_certificateHash];
        bool isValid = !cert.revoked;
        return (isValid, cert);
    }

    function revokeCertificate(
        bytes32 _certificateHash
    ) public onlyAuthorizedIssuer {
        require(
            isCertificateExists(_certificateHash),
            "Certificate does not exist"
        );
        require(
            certificates[_certificateHash].issuer == msg.sender ||
                msg.sender == admin,
            "Only issuer or admin can revoke"
        );

        certificates[_certificateHash].revoked = true;
        emit CertificateRevoked(_certificateHash);
    }

    function isCertificateExists(
        bytes32 _certificateHash
    ) public view returns (bool) {
        return certificates[_certificateHash].issuer != address(0);
    }

    function getCertificateDetails(
        bytes32 _certificateHash
    ) public view returns (string memory, address, uint256, bool) {
        Certificate memory cert = certificates[_certificateHash];
        return (cert.certificateId, cert.issuer, cert.issuedDate, cert.revoked);
    }
}

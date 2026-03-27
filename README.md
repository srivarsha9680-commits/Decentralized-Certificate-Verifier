# 🔗 Decentralized Certificate Verifier

A blockchain-based certificate verification system that issues, stores, and verifies certificates using QR codes and Ethereum smart contracts. This system makes it impossible to fake or tamper with certificates.

## 🌟 Features

- **Certificate Upload & Issuance**: Upload certificates (PDF/Image) and generate immutable hashes
- **QR Code Generation**: Auto-generate scannable QR codes for quick verification
- **Blockchain Storage**: Store certificate hashes on Ethereum blockchain for transparency
- **Instant Verification**: Scan QR code or paste hash to verify certificate authenticity
- **Dashboard Management**: View all issued certificates in one place
- **Multi-Issuer Support**: Authorize multiple certificate issuers
- **Certificate Revocation**: Ability to revoke compromised certificates
- **Local & Blockchain Verification**: Fallback verification from local storage if blockchain unavailable

## 🏗️ Architecture

```
certificate-verifier/
├── client/               # React frontend
│   ├── src/
│   │   ├── components/   # React components (Upload, Verify, Dashboard)
│   │   ├── styles/       # CSS styling
│   │   └── App.js        # Main app with routing
│   └── package.json
├── server/               # Node.js/Express backend
│   ├── index.js          # Main server file
│   └── package.json
├── contracts/            # Ethereum smart contracts
│   ├── contracts/
│   │   └── CertificateVerifier.sol
│   ├── scripts/
│   │   └── deploy.js
│   ├── hardhat.config.js
│   └── package.json
└── README.md
```

## 🛠️ Tech Stack

### Frontend
- **React** - UI framework
- **React Router** - Navigation
- **CSS3** - Styling

### Backend
- **Node.js** - Runtime environment
- **Express.js** - Web framework
- **Ethers.js** - Ethereum interaction
- **QRCode** - QR code generation
- **Multer** - File upload handling
- **Crypto** - Hash generation (SHA-256)

### Blockchain
- **Solidity** - Smart contract language
- **Hardhat** - Development environment
- **Ethereum/Sepolia** - Blockchain network

## 📋 Prerequisites

- Node.js (v14 or higher)
- npm or yarn
- Git
- MetaMask wallet (for blockchain interaction - optional)
- Infura API key or local Ethereum node (for Sepolia testnet)

## 🚀 Quick Start

### 1. Clone the Repository
```bash
git clone <repository-url>
cd certificate-verifier
```

### 2. Setup Environment Variables

#### Server Setup (.env)
```bash
cd server
cp .env.example .env
```

Edit `server/.env`:
```
PORT=5000
CONTRACT_ADDRESS=0x... (after deploying smart contract)
PRIVATE_KEY=your_private_key
PROVIDER_URL=http://localhost:8545 or https://sepolia.infura.io/v3/YOUR_KEY
VERIFY_URL=http://localhost:3000
```

#### Contracts Setup (.env)
```bash
cd contracts
cat > .env << EOF
SEPOLIA_RPC_URL=https://sepolia.infura.io/v3/YOUR_INFURA_KEY
PRIVATE_KEY=your_private_key
EOF
```

### 3. Install Dependencies

**Backend:**
```bash
cd server
npm install
```

**Frontend:**
```bash
cd client
npm install
```

**Smart Contracts:**
```bash
cd contracts
npm install
```

### 4. Deploy Smart Contracts

```bash
cd contracts

# For local Hardhat network
npx hardhat compile
npx hardhat run scripts/deploy.js --network localhost

# For Sepolia testnet
npx hardhat run scripts/deploy.js --network sepolia
```

Copy the deployed contract address from the output and update `server/.env` with `CONTRACT_ADDRESS`.

### 5. Start the Application

**Terminal 1 - Backend (from server directory):**
```bash
npm start
```
Server runs on http://localhost:5000

**Terminal 2 - Frontend (from client directory):**
```bash
npm start
```
App runs on http://localhost:3000

**Terminal 3 - Local Blockchain (optional, from contracts directory):**
```bash
npx hardhat node
```

## 📖 Usage Guide

### Issue a Certificate

1. Navigate to "Issue Certificate" page
2. Fill in the form:
   - **Certificate ID**: Unique identifier (e.g., `CERT-2024-001`)
   - **Recipient Name**: Name of the certificate holder
   - **Issuer Name**: Organization issuing the certificate
   - **Certificate File**: Upload PDF or image file
3. Click "Issue Certificate"
4. View and download the QR code for sharing

### Verify a Certificate

**Method 1: Scan QR Code**
- Use any QR code scanner pointing to the verification link

**Method 2: Manual Hash Entry**
1. Go to "Verify Certificate" page
2. Enter the certificate hash
3. Click "Verify Certificate"
4. View verification status and details

### Dashboard

- View all issued certificates
- See QR codes for each certificate
- Quick access to verification links
- Refresh to update certificate list

## 🔐 Smart Contract Details

### CertificateVerifier.sol

#### Main Functions

- **`issueCertificate(certificateId, certificateHash)`** - Issue a new certificate
- **`verifyCertificate(certificateHash)`** - Verify certificate authenticity and status
- **`revokeCertificate(certificateHash)`** - Revoke a compromised certificate
- **`authorizIssuer(issuerAddress)`** - Add authorized certificate issuer
- **`removeIssuer(issuerAddress)`** - Remove issuer access

#### Events
- `CertificateIssued` - Emitted when certificate is issued
- `CertificateRevoked` - Emitted when certificate is revoked
- `IssuerAuthorized` - Emitted when new issuer is authorized

## 📊 Certificate Data Structure

```json
{
  "certificateId": "CERT-2024-001",
  "certificateHash": "0x...",
  "recipientName": "John Doe",
  "issuerName": "University of XYZ",
  "issuedDate": "2024-03-26",
  "qrCode": "data:image/png;base64,...",
  "blockchainTxHash": "0x..."
}
```

## 🔄 Verification Flow

```
1. User scans QR code or enters certificate hash
   ↓
2. Server queries local storage first
   ↓
3. If not found locally, queries smart contract
   ↓
4. Returns verification status:
   - Valid: Certificate exists and is not revoked
   - Invalid: Certificate doesn't exist or has been revoked
   ↓
5. Display detailed information and blockchain proof
```

## 🧪 Testing

### Test Certificate Issuance
```bash
curl -X POST http://localhost:5000/api/certificates/issue \
  -F "certificate=@test.pdf" \
  -F "certificateId=TEST-001" \
  -F "recipientName=John Doe" \
  -F "issuerName=Test Org"
```

### Test Certificate Verification
```bash
curl -X POST http://localhost:5000/api/certificates/verify \
  -H "Content-Type: application/json" \
  -d '{"certificateHash":"0x..."}'
```

## 🚧 Future Enhancements

- [ ] MetaMask wallet integration
- [ ] IPFS integration for storing actual certificate files
- [ ] Multi-chain support (Polygon, Arbitrum)
- [ ] Role-based access control (admin, issuer, verifier)
- [ ] Batch certificate issuance
- [ ] Certificate revocation reasons tracking
- [ ] Analytics dashboard
- [ ] Email notifications
- [ ] Mobile app
- [ ] Compliance with national standards

## 📝 API Documentation

### Issue Certificate
```http
POST /api/certificates/issue
Content-Type: multipart/form-data

certificate: <file>
certificateId: string
recipientName: string
issuerName: string

Response:
{
  "success": true,
  "certificateId": "CERT-2024-001",
  "certificateHash": "0x...",
  "qrCode": "data:image/png;base64,...",
  "blockchainTxHash": "0x..."
}
```

### Verify Certificate
```http
POST /api/certificates/verify
Content-Type: application/json

{
  "certificateHash": "0x..."
}

Response:
{
  "isVerified": true,
  "localData": {...},
  "blockchainData": {...},
  "verificationTime": "2024-03-26T10:30:00Z"
}
```

### Get All Certificates
```http
GET /api/certificates

Response:
{
  "certificates": [...]
}
```

## 🔒 Security Considerations

1. **Hash Verification**: Uses SHA-256 for certificate hashing
2. **Blockchain Immutability**: Data stored on blockchain cannot be altered
3. **Access Control**: Only authorized issuers can issue certificates
4. **Revocation Support**: Compromised certificates can be revoked
5. **Local Fallback**: Verification works even if blockchain is temporarily unavailable

## 📞 Support & Contribution

For issues, questions, or contributions, please open an issue or submit a pull request.

## 📄 License

MIT License - see LICENSE file for details

## 🎯 Project Status

- ✅ Phase 1: Initial setup and core functionality
- ✅ Phase 2: Smart contract deployment
- ✅ Phase 3: Frontend integration
- 🔄 Phase 4: Testing and optimization
- ⏳ Phase 5: Production deployment

---

**Built with ❤️ for secure certificate verification**

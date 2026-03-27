// require("dotenv").config();
console.log("Server starting");
const express = require("express");
const cors = require("cors");
const multer = require("multer");
const crypto = require("crypto");
const QRCode = require("qrcode");
const { ethers } = require("ethers");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors());
app.use(express.json());

// Multer setup for file uploads
const upload = multer({ dest: "uploads/" });

// Initialize Ethereum connection
const CONTRACT_ADDRESS = process.env.CONTRACT_ADDRESS || "0x...";
const CONTRACT_ABI = require("../contracts/CertificateVerifier.json").abi || [];
const PROVIDER_URL = process.env.PROVIDER_URL || "http://localhost:8545";

let provider, contract, signer;

/*
async function initializeEthereumConnection() {
    try {
        provider = new ethers.JsonRpcProvider(PROVIDER_URL);
        signer = await provider.getSigner();
        contract = new ethers.Contract(CONTRACT_ADDRESS, CONTRACT_ABI, signer);
        console.log("Ethereum connection initialized");
    } catch (error) {
        console.log("Ethereum connection will be initialized when contract is deployed");
    }
}

initializeEthereumConnection();
*/

// Helper function to generate SHA256 hash
function generateHash(data) {
    return crypto.createHash("sha256").update(data).digest("hex");
}

// Helper function to generate QR Code
async function generateQRCode(data) {
    try {
        const qrCode = await QRCode.toDataURL(data);
        return qrCode;
    } catch (error) {
        console.error("QR Code generation error:", error);
        throw error;
    }
}

// Routes

// Health check
app.get("/health", (req, res) => {
    res.json({ status: "Server is running", timestamp: new Date().toISOString() });
});

// Upload and issue certificate
app.post("/api/certificates/issue", upload.single("certificate"), async (req, res) => {
    try {
        if (!req.file) {
            return res.status(400).json({ error: "No file uploaded" });
        }

        const { certificateId, recipientName, issuerName } = req.body;

        if (!certificateId || !recipientName || !issuerName) {
            return res.status(400).json({ error: "Missing required fields" });
        }

        // Read the uploaded file and generate hash
        const fileBuffer = fs.readFileSync(req.file.path);
        const certificateHash = "0x" + generateHash(fileBuffer);

        // Generate QR code
        const qrData = JSON.stringify({
            certificateId,
            hash: certificateHash,
            verifyUrl: `${process.env.VERIFY_URL || "http://localhost:3000"}/verify?hash=${certificateHash}`,
        });

        const qrCode = await generateQRCode(qrData);

        // Store metadata locally (in production, store in database)
        const metadata = {
            certificateId,
            certificateHash,
            recipientName,
            issuerName,
            issuedDate: new Date().toISOString(),
            filePath: req.file.path,
            qrCode,
        };

        const metadataPath = path.join("certificates", `${certificateId}-metadata.json`);
        if (!fs.existsSync("certificates")) {
            fs.mkdirSync("certificates");
        }
        fs.writeFileSync(metadataPath, JSON.stringify(metadata, null, 2));

        // Try to issue on blockchain (if contract is available)
        let blockchainTxHash = null;
        if (contract && CONTRACT_ADDRESS !== "0x...") {
            try {
                const tx = await contract.issueCertificate(certificateId, certificateHash);
                blockchainTxHash = tx.hash;
                await tx.wait();
            } catch (error) {
                console.log("Blockchain issuance skipped:", error.message);
            }
        }

        res.json({
            success: true,
            certificateId,
            certificateHash,
            qrCode,
            blockchainTxHash,
            message: "Certificate issued successfully",
        });
    } catch (error) {
        console.error("Error issuing certificate:", error);
        res.status(500).json({ error: error.message });
    }
});

// Verify certificate
app.post("/api/certificates/verify", async (req, res) => {
    try {
        const { certificateHash } = req.body;
        console.log("Verifying certificate:", certificateHash);

        let isVerified = false;
        let localData = null;
        let blockchainData = null;

        // Check local storage first
        if (fs.existsSync("certificates")) {
            const files = fs.readdirSync("certificates").filter((f) => f.endsWith("-metadata.json"));
            for (const file of files) {
                const metadata = JSON.parse(fs.readFileSync(path.join("certificates", file)));
                if (metadata.certificateHash === certificateHash) {
                    localData = metadata;
                    isVerified = true;
                    break;
                }
            }
        }

        // Check blockchain if contract is available
        if (contract && CONTRACT_ADDRESS !== "0x...") {
            try {
                console.log("Checking blockchain...");
                const result = await contract.verifyCertificate(certificateHash);

                // Convert BigInt fields to strings for JSON serialization
                blockchainData = {
                    isValid: result[0],
                    issuer: result[1]?.toString(),
                    issuedDate: result[2]?.toString(),
                    isRevoked: result[3]
                };

                console.log("Blockchain result:", blockchainData);

                // Certificate is verified if it's valid on blockchain and not revoked
                if (blockchainData.isValid && !blockchainData.isRevoked) {
                    isVerified = true;
                }
            } catch (error) {
                console.log("Blockchain verification failed:", error.message);
            }
        }

        res.json({
            isVerified,
            localData,
            blockchainData,
            verificationTime: new Date().toISOString()
        });
    } catch (error) {
        console.error("Error verifying certificate:", error);
        res.status(500).json({ error: error.message });
    }
});

// Get certificate details
app.get("/api/certificates/:certificateId", (req, res) => {
    try {
        const { certificateId } = req.params;
        const metadataPath = path.join("certificates", `${certificateId}-metadata.json`);

        if (!fs.existsSync(metadataPath)) {
            return res.status(404).json({ error: "Certificate not found" });
        }

        const metadata = JSON.parse(fs.readFileSync(metadataPath));
        res.json(metadata);
    } catch (error) {
        console.error("Error fetching certificate:", error);
        res.status(500).json({ error: error.message });
    }
});

// Get all certificates (admin)
app.get("/api/certificates", (req, res) => {
    try {
        if (!fs.existsSync("certificates")) {
            return res.json({ certificates: [] });
        }

        const files = fs.readdirSync("certificates").filter((f) => f.endsWith("-metadata.json"));
        const certificates = files.map((file) => JSON.parse(fs.readFileSync(path.join("certificates", file))));

        res.json({ certificates });
    } catch (error) {
        console.error("Error fetching certificates:", error);
        res.status(500).json({ error: error.message });
    }
});

// Set contract configuration
app.post("/api/config/contract", (req, res) => {
    try {
        const { contractAddress, abi, providerUrl } = req.body;

        if (contractAddress) {
            process.env.CONTRACT_ADDRESS = contractAddress;
        }
        if (providerUrl) {
            process.env.PROVIDER_URL = providerUrl;
        }

        initializeEthereumConnection();

        res.json({
            success: true,
            message: "Contract configuration updated",
            contractAddress: process.env.CONTRACT_ADDRESS,
        });
    } catch (error) {
        console.error("Error updating contract config:", error);
        res.status(500).json({ error: error.message });
    }
});

// Error handling middleware
// app.use((err, req, res, next) => {
//     console.error("Error:", err);
//     res.status(500).json({ error: err.message });
// });

app.listen(PORT, () => {
    console.log(`Server is running on http://localhost:${PORT}`);
});

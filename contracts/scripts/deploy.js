const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("Deploying CertificateVerifier contract...");

    const CertificateVerifier = await hre.ethers.getContractFactory("CertificateVerifier");
    const certificateVerifier = await CertificateVerifier.deploy();

    await certificateVerifier.waitForDeployment();
    const address = await certificateVerifier.getAddress();

    console.log("CertificateVerifier deployed to:", address);

    // Save contract details
    const contractData = {
        address: address,
        abi: CertificateVerifier.interface.formatJson(),
        network: hre.network.name,
        deployedAt: new Date().toISOString(),
    };

    const outputPath = path.join(__dirname, "..", "contract-deployment.json");
    fs.writeFileSync(outputPath, JSON.stringify(contractData, null, 2));

    console.log("Contract details saved to contract-deployment.json");

    return address;
}

main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });

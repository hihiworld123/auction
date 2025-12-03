import {expect} from "chai";
import {network} from "hardhat";

const {ethers, ignition} = await network.connect();

describe("testNFT", function () {
    // We define a fixture to reuse the same setup in every test.
    // We use loadFixture to run this setup once, snapshot that state,
    // and reset Hardhat Network to that snapshot in every test.
    async function deployNftFixture() {

        // Contracts are deployed using the first signer/account by default
        const [owner, otherAccount] = await ethers.getSigners();
        const nft = await ethers.deployContract("NFT", ["MyNFT", "NFT"], owner);

        return {nft, owner, otherAccount};
    }

    describe("Mint", function () {
        it("Should mint correctly", async function () {
            const {nft, owner, otherAccount} = await deployNftFixture();
            console.log("owner: ", owner, ", otherAccount: ", otherAccount);

            let address = await nft.getAddress();
            console.log("deploy contract address: ", address);

            const addr = await owner.getAddress();
            console.log("addr: ", addr);

            // let contractTransactionResponse = await nft.mint(addr, "http://www.baidu.com");
            // console.log("contractTransactionResponse: ", contractTransactionResponse);

            expect(await nft.tokenURI(0)).to.equal("http://www.baidu.com");

            let balanceOf = await nft.balanceOf(owner);
            console.log("balanceOf: ", balanceOf);

            let ids = new Array();
            for (let i = 0; i < balanceOf; i++) {
                ids[i] = await nft.tokenOfOwnerByIndex(owner, i);
            }
            console.log("ids: ", ids);

            let addr1 = await nft.tokenOfOwnerByIndex(owner, 0);
            console.log("addr1: ", addr1);

        });
    });

});
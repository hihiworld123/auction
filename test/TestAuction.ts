import {network} from "hardhat";
import {expect} from "chai";

const {ethers, provider} = await network.connect();

describe("testAuction", () => {
    //部署NFT合约
    async function deployNftFixture() {
        const [owner, otherAccount] = await ethers.getSigners();
        const nft = await ethers.deployContract("NFT", ["MyNFT", "NFT"], owner);
        return {nft, owner, otherAccount};
    }

    //部署NFT拍卖合约
    async function deployNFTAuctionFixture() {
        const [owner, otherAccount] = await ethers.getSigners();
        const nftAuction = await ethers.deployContract("NFTAuction", [], owner);
        return {nftAuction, owner, otherAccount};
    }

    it("Should be able to deploy", async () => {

        //1.部署NFT和拍卖合约
        let {nft, owner, otherAccount} = await deployNftFixture();
        let {nftAuction} = await deployNFTAuctionFixture();

        let auctionAddr = await nftAuction.getAddress();

        //2.生成NFT
        for (let i = 0; i < 10; i++) {
            await nft.mint(owner.address, i + 1, "https://www.baidu.com/?q=" + (i + 1));
        }

        expect(await nft.tokenURI(1)).to.equal("https://www.baidu.com/?q=1");

        //给代理合约授权
        await nft.connect(owner).setApprovalForAll(auctionAddr, true);

        //初始化询价合约地址
        //ETH/USD
        await nftAuction.setPriceETHFeed(ethers.ZeroAddress, "0x694AA1769357215DE4FAC081bf1f309aDC325306");
        //USDC/USD
        await nftAuction.setPriceETHFeed("0xbe72E441BF55620febc26715db68d3494213D8Cb", "0xA2F78ab2355fe2f984D808B5CeE7FD0A93D5270E");

        let ethPrice = await nftAuction.getLatestPrice(ethers.ZeroAddress);
        console.log("---ethPrice---", ethPrice);

        let usdcPrice = await nftAuction.getLatestPrice("0xbe72E441BF55620febc26715db68d3494213D8Cb");
        console.log("---usdcPrice---", usdcPrice);

        //3.创建拍卖合约
        const tokenId = 1;
        await nftAuction.createAuction(
            10,
            ethers.parseEther("0.000001"),
            auctionAddr,
            tokenId,
            ethers.ZeroAddress
        );


        //获取部署的拍卖合约信息
        let auctionId = 0;
        let auction = await nftAuction.auctions(auctionId);
        console.log("创建拍卖成功，Auction: ", auction);

        //购买者参与拍卖NFT
        let bidPrice = ethers.parseEther("0.000001");
        let placeBid = await nftAuction.connect(otherAccount).placeBid(auctionId, 0, "0x694AA1769357215DE4FAC081bf1f309aDC325306", {value: bidPrice});
        console.log("PlaceBid: ", placeBid);


        //结束拍卖
        //等待10秒后操作
        // await new Promise(resolve => setTimeout(resolve, 1000 * 1)); // 10000毫秒 = 10秒

        await nftAuction.connect(owner).endAuction(auctionId);

        //验证结果
        auction = await nftAuction.auctions(auctionId);
        console.log("Auction end: ", auction);

        //验证出价结果
        expect(auction.highestBidder).to.equal(otherAccount.address);
        expect(auction.highestBid).to.equal(bidPrice);


        //验证NFT所有权
        let ownerOf = await nft.ownerOf(tokenId);
        console.log("Owner: ", ownerOf, ",otherAccount: ", otherAccount);
        expect(ownerOf).to.equal(otherAccount.address);

    });

});
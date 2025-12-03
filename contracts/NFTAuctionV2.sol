// SPDX-License-Identifier: UNLICENSED
pragma solidity ^0.8.10;

import {AggregatorV3Interface} from "@chainlink/contracts/src/v0.8/shared/interfaces/AggregatorV3Interface.sol";
import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {IERC721} from "@openzeppelin/contracts/token/ERC721/IERC721.sol";
import {console} from "hardhat/console.sol";

contract NFTAuctionV2 {

    function version() public pure returns (string memory) {
        return "2.0.0";
    }

    struct Auction {
        //卖家
        address seller;
        //拍卖持续时间
        uint256 duration;
        //起拍价格
        uint256 startPrice;
        //开始拍卖时间
        uint256 startTime;
        //拍卖是否结束
        bool ended;
        //最高出价者地址
        address highestBidder;
        //最高出价的价格
        uint256 highestBid;
        //nft合约地址
        address nftContract;
        //nft的id
        uint256 tokenId;
        //参与竞价的资产类型,0x00000000000000000000:ETH合约,其他:ERC20合约地址
        address tokenAddress;
    }

    //状态变量
    mapping(uint256 => Auction) public auctions;
    //下一个拍卖id
    uint256 public nextAuctionId;
    //管理员地址
    address public admin;

    //合约价格
    mapping(address => AggregatorV3Interface) public priceFeeds;

    constructor() {
        admin = msg.sender;
    }

    receive() external payable {}

    fallback() external payable {}

    //获取ETH价格
    function getLatestPrice(address tokenAddr) public view returns (int256) {
        console.log("---getLatestPrice---,tokenAddr=", tokenAddr);

        (
        /* uint80 roundId */
            ,
            int256 price,
        /*uint256 startedAt*/
            ,
        /*uint256 updatedAt*/
            ,
        /*uint80 answeredInRound*/
        ) = priceFeeds[tokenAddr].latestRoundData();

//        (, int256 price, , ,) = priceFeeds[tokenAddr].latestRoundData();


        return price;
    }

    //不同类型的资产，设置不同的请求价格的合约地址
    function setPriceETHFeed(address tokenAddr, address _priceETHFeed) public {
        priceFeeds[tokenAddr] = AggregatorV3Interface(_priceETHFeed);
    }

    //创建拍卖
    function createAuction(
        uint256 _duration,
        uint256 _startPrice,
        address _nftAddress,
        uint256 _tokenId,
        address _tokenAddress
    ) public {
        console.log("createAuction");
        //检查参数
        require(_duration >= 10, "Duration mast be greater than 10s");
        require(_startPrice > 0, "Start price must be greater than 0");

        //转移NFT到合约
        IERC721(_nftAddress).approve(address(this), _tokenId);

        auctions[nextAuctionId] = Auction({
            seller: msg.sender,
            duration: _duration,
            startPrice: _startPrice,
            startTime: block.timestamp,
            ended: false,
            highestBid: 0,
            highestBidder: address(0),
            nftContract: _nftAddress,
            tokenId: _tokenId,
            tokenAddress: _tokenAddress
        });

        console.log("--createAuction--nextAuctionId =", nextAuctionId);
        nextAuctionId++;
    }

    //买家参与竞拍
    function placeBid(
        uint256 _auctionBid,
        uint256 amount,
        address tokenAddr
    ) external payable {
        Auction storage auction = auctions[_auctionBid];
        //判断当前拍卖是否结束
        require(
            !auction.ended &&
            (auction.startTime + auction.duration) > block.timestamp,
            "Auction has ended"
        );
        //判断出价是否大于当前最高出价
        require(
            msg.value > auction.highestBid && msg.value >= auction.startPrice,
            "Bid must be higher than the current highest bid"
        );
        //退回之前的最高出价者
        uint256 payValue;
        if (tokenAddr != address(0)) {
            //处理ERC20资产
            payValue = amount * uint(getLatestPrice(tokenAddr));
        } else {
            //处理eth
            amount = msg.value;
            payValue = amount * uint(getLatestPrice(address(0)));
        }

        console.log("---placeBid---,amount:", amount);
        console.log("---placeBid---,payValue:", payValue);

        uint256 rate2 = uint(getLatestPrice(auction.tokenAddress));
        uint256 startPriceVal = auction.startPrice * rate2;
        uint256 highestBid = auction.highestBid * rate2;

        console.log("---placeBid---,rate2:", rate2);
        console.log("---placeBid---,startPriceVal:", startPriceVal);
        console.log("---placeBid---,highestBid:", highestBid);

        require(
            payValue >= startPriceVal && payValue > highestBid,
            "Bid must be higher than the current highest bid"
        );

        //转移出价到合约
        if (auction.tokenAddress == address(0)) {
            payable(auction.highestBidder).transfer(auction.highestBid);
        } else {
            IERC20(tokenAddr).transferFrom(msg.sender, address(this), amount);
            IERC20(auction.tokenAddress).transfer(
                auction.highestBidder,
                auction.highestBid
            );
        }
        auction.tokenAddress = tokenAddr;
        auction.highestBidder = msg.sender;
        auction.highestBid = amount;

        console.log(
            "--placeBid--highestBidder=",
            auction.highestBidder,
            ", highestBid=",
            auction.highestBid
        );
        console.log("--placeBid--contract.balance=", address(this).balance);
    }

    //结束拍卖
    function endAuction(uint256 _auctionId) external {
        Auction storage auction = auctions[_auctionId];

        console.log(
            "auction.ended= ",
            auction.ended,
            "timestamp= ",
            block.timestamp
        );
        console.log(
            "auction.startTime + auction.duration= ",
            (auction.startTime + auction.duration)
        );
        console.log(
            "(auction.startTime + auction.duration) <= block.timestamp= ",
            (auction.startTime + auction.duration) <= block.timestamp
        );

        //判断当前拍卖是否结束
        require(
            !auction.ended &&
            (auction.startTime + auction.duration) <= block.timestamp,
            "Auction has not ended"
        );

        //转移NFT到最高出价者
        IERC721(auction.nftContract).safeTransferFrom(
            auction.seller,
            auction.highestBidder,
            auction.tokenId
        );

        console.log("auction.seller=", auction.seller);
        console.log("auction.highestBidder=", auction.highestBidder);
        console.log("auction.nftContract=", auction.nftContract);

        //转移资金给到卖家
        payable(auction.seller).transfer(address(this).balance);
        auction.ended = true;
    }

    //版本升级代码
    uint256 public num;

    function testSetNum(uint256 _num) public {
        num = _num;
    }


}

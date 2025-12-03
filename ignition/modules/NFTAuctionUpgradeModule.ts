import {buildModule} from "@nomicfoundation/hardhat-ignition/modules";

import NFTAuctionModule from "./NFTAuctionProxyModule.js";

const upgradeModule = buildModule("UpgradeModule", (m) => {
    const proxyAdminOwner = m.getAccount(0);

    const {proxyAdmin, proxy} = m.useModule(NFTAuctionModule);

    const nftAuction = m.contract("NFTAuctionV2");

    const encodedFunctionCall = m.encodeFunctionCall(nftAuction, "testSetNum", [
        1,
    ]);

    m.call(proxyAdmin, "upgradeAndCall", [proxy, nftAuction, encodedFunctionCall], {
        from: proxyAdminOwner,
    });

    return {proxyAdmin, proxy};
});

const nftAuctionV2Module = buildModule("NFTAuctionV2Module", (m) => {
    const {proxy} = m.useModule(upgradeModule);

    const nftAuctionV2 = m.contractAt("NFTAuctionV2", proxy);

    return {nftAuctionV2};
});

export default nftAuctionV2Module;



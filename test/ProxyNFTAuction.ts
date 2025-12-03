import {network} from "hardhat";

import assert from "node:assert/strict";
import {describe, it} from "node:test";

import NFTAuctionModule from "../ignition/modules/NFTAuctionProxyModule.js";
import UpgradeModule from "../ignition/modules/NFTAuctionUpgradeModule.js";

describe("NFTAuction Proxy", async function () {
    const {ethers, ignition, viem} = await network.connect();

    describe("Proxy interaction", function () {
        it("Should be usable via proxy", async function () {
            const [, otherAccount] = await viem.getWalletClients();

            const {nftAuction} = await ignition.deploy(NFTAuctionModule);

            assert.equal(
                await nftAuction.read.version({account: otherAccount.account.address}),
                "1.0.0",
            );
        });
    });

    describe("Upgrading", function () {
        it("Should have upgraded the proxy to DemoV2", async function () {
            const [, otherAccount] = await viem.getWalletClients();

            const {nftAuctionV2} = await ignition.deploy(UpgradeModule);

            assert.equal(
                await nftAuctionV2.read.version({account: otherAccount.account.address}),
                "2.0.0",
            );
        });

        it("Should have set the name during upgrade", async function () {
            const [, otherAccount] = await viem.getWalletClients();

            const {nftAuctionV2} = await ignition.deploy(UpgradeModule);
            await nftAuctionV2.write.testSetNum([1n]);

            assert.equal(
                await nftAuctionV2.read.num({account: otherAccount.account.address}),
                1n,
            );
        });
    });
});
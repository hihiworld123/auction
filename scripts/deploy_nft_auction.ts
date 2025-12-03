import {buildModule} from "@nomicfoundation/hardhat-ignition/modules";


const proxyModule = buildModule("ProxyModule", (m) => {
    const proxyAdminOwner = m.getAccount(0);
    const nftAuction = m.contract("NFTAuction");
    const proxy = m.contract("TransparentUpgradeableProxy", [
        nftAuction,
        proxyAdminOwner,
        "0x",
    ]);

    const proxyAdminAddress = m.readEventArgument(
        proxy,
        "AdminChanged",
        "newAdmin",
    );

    const proxyAdmin = m.contractAt("ProxyAdmin", proxyAdminAddress);
    return {proxyAdmin, proxy};
});


const demoModule = buildModule("DemoModule", (m) => {
    const {proxy, proxyAdmin} = m.useModule(proxyModule);

    const demo = m.contractAt("Demo", proxy);

    return {demo, proxy, proxyAdmin};
});
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {Script, console} from "forge-std/Script.sol";
import {PropTrustAuction} from "../src/PropTrustAuction.sol";

/**
 * @title DeployPropTrust
 * @notice Base Sepolia 배포 스크립트
 * @dev 실행: forge script script/Deploy.s.sol --rpc-url base_sepolia --broadcast --verify
 */
contract DeployPropTrust is Script {
    function run() external returns (PropTrustAuction auction) {
        // 배포자 주소 (PRIVATE_KEY 환경변수 필요)
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address deployer = vm.addr(deployerKey);

        console.log("Deploying PropTrustAuction...");
        console.log("Deployer:", deployer);
        console.log("Chain ID:", block.chainid);
        console.log("Balance:", deployer.balance);

        vm.startBroadcast(deployerKey);

        auction = new PropTrustAuction();

        // 배포자를 오퍼레이터로 등록
        auction.addOperator(deployer);

        vm.stopBroadcast();

        console.log("PropTrustAuction deployed at:", address(auction));
        console.log("Owner:", auction.owner());

        // 배포 정보를 파일로 저장
        string memory deployInfo = string.concat(
            '{"contractAddress":"',
            vm.toString(address(auction)),
            '","deployer":"',
            vm.toString(deployer),
            '","chainId":',
            vm.toString(block.chainid),
            ',"blockNumber":',
            vm.toString(block.number),
            "}"
        );
        vm.writeFile("./deployments/latest.json", deployInfo);
        console.log("Deployment info saved to deployments/latest.json");
    }
}

/**
 * @title SetupTestAuction
 * @notice 테스트용 경매 생성 스크립트 (개발 환경)
 */
contract SetupTestAuction is Script {
    function run() external {
        uint256 deployerKey = vm.envUint("PRIVATE_KEY");
        address contractAddr = vm.envAddress("CONTRACT_ADDRESS");

        PropTrustAuction auction = PropTrustAuction(contractAddr);

        vm.startBroadcast(deployerKey);

        // 테스트 경매 생성 (커밋 마감: 1시간 후, 공개 마감: 2시간 후)
        uint256 commitDeadline = block.timestamp + 1 hours;
        uint256 revealDeadline = block.timestamp + 2 hours;

        auction.createAuction(1, commitDeadline, revealDeadline);
        console.log("Test auction created: ID=1");
        console.log("Commit deadline:", commitDeadline);
        console.log("Reveal deadline:", revealDeadline);

        vm.stopBroadcast();
    }
}

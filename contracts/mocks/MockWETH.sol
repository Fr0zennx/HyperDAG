// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

/// @title MockWETH
/// @notice Mock Wrapped ETH token for testing purposes
contract MockWETH is ERC20 {
    constructor() ERC20("Wrapped Ether", "WETH") {
        // Mint initial supply to deployer for testing
        _mint(msg.sender, 10000 * 10 ** decimals());
    }

    /// @notice Allows anyone to mint tokens (for testing only)
    function mint(address to, uint256 amount) public {
        _mint(to, amount);
    }

    /// @notice Wrap ETH to WETH
    function deposit() public payable {
        _mint(msg.sender, msg.value);
    }

    /// @notice Unwrap WETH to ETH
    function withdraw(uint256 amount) public {
        require(balanceOf(msg.sender) >= amount, "Insufficient balance");
        _burn(msg.sender, amount);
        payable(msg.sender).transfer(amount);
    }

    /// @notice Allow contract to receive ETH
    receive() external payable {
        deposit();
    }
}


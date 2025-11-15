// SPDX-License-Identifier: MIT
// Compatible with OpenZeppelin Contracts ^5.5.0
pragma solidity ^0.8.27;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import {ERC20Permit} from "@openzeppelin/contracts/token/ERC20/extensions/ERC20Permit.sol";

contract MyToken is ERC20, ERC20Permit {
    constructor() ERC20("MyToken", "MTK") ERC20Permit("MyToken") {
        // Mint initial supply to deployer for testing (100 million tokens)
        _mint(msg.sender, 100_000_000 * 10 ** decimals());
    }

    /// @notice Allows anyone to mint tokens (for testing purposes)
    /// @dev In production, this should be restricted or removed
    function mint(address to, uint256 amount) public {
        _mint(to, amount);
    }
}


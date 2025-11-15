// SPDX-License-Identifier: MIT
pragma solidity ^0.8.27;

import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

/// @title PriceOracle
/// @notice Manual price feed oracle controlled by the owner
/// @dev Prices are stored with 18 decimals (1e18 = $1 USD)
contract PriceOracle is Ownable {
    // Token address => Price in USD (with 18 decimals)
    mapping(address => uint256) private prices;

    event PriceUpdated(address indexed token, uint256 newPrice);

    constructor() Ownable(msg.sender) {}

    /// @notice Set the price for a token
    /// @param token The token address
    /// @param price The price in USD with 18 decimals (e.g., 1e18 = $1)
    function setPrice(address token, uint256 price) external onlyOwner {
        require(token != address(0), "Invalid token address");
        require(price > 0, "Price must be greater than zero");
        
        prices[token] = price;
        emit PriceUpdated(token, price);
    }

    /// @notice Get the price of a token
    /// @param token The token address
    /// @return The price in USD with 18 decimals
    function getPrice(address token) external view returns (uint256) {
        uint256 price = prices[token];
        require(price > 0, "Price not set for this token");
        return price;
    }

    /// @notice Check if a token has a price set
    /// @param token The token address
    /// @return True if price is set, false otherwise
    function hasPrice(address token) external view returns (bool) {
        return prices[token] > 0;
    }
}


# FourMeme Protocol Reference

## Addresses

- **FourMeme Internal Pool**: `0x5c952063c7fc8610FFDB798152D69F0B9550762b`
- **WBNB**: `0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c`
- **USD1**: `0x8d0D000Ee44948FC98c9B98A4FA4921476f08B0d`
- **USDT**: `0x55d398326f99059fF775485246999027B3197955`

## ERC20 Transfer Event

Topic0: `0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef`

This is `keccak256("Transfer(address,address,uint256)")`.

## ERC20 ABI (relevant methods)

```
balanceOf(address) -> uint256   selector: 0x70a08231
name() -> string                selector: 0x06fdde03
symbol() -> string              selector: 0x95d89b41
decimals() -> uint8             selector: 0x313ce567
```

## Internal Pool Progress Calculation

```
MAX_BALANCE = 1,000,000,000 * 10^18    (1B tokens with 18 decimals)
THRESHOLD   = 200,000,000 * 10^18      (200M tokens)
RANGE       = MAX_BALANCE - THRESHOLD   (800M tokens)

progress = (1 - (balance - THRESHOLD) / RANGE) * 100

When balance >= MAX_BALANCE: progress = 0%
When balance == THRESHOLD:   progress = 100%
When balance < THRESHOLD:    progress > 100% (migrated to external)
```

## Token Resolution from Transaction

1. Get transaction receipt
2. Iterate through logs
3. Find Transfer events (match topic0)
4. Collect all contract addresses that emitted Transfer
5. Filter out whitelist tokens (WBNB, USD1, USDT)
6. The remaining address is the meme token CA
7. Determine pair token: if USD1 seen -> "USD1", if USDT seen -> "USDT", else "BNB"

## BSCScan API

### Get transactions for address

```
GET https://api.bscscan.com/api
  ?module=account
  &action=txlist
  &address=<target>
  &startblock=<n>
  &endblock=999999999
  &page=1
  &offset=1000
  &sort=asc
  &apikey=<key>
```

### Response

```json
{
  "status": "1",
  "message": "OK",
  "result": [
    {
      "blockNumber": "...",
      "timeStamp": "...",
      "hash": "...",
      "from": "...",
      "to": "...",
      "value": "...",
      "isError": "0"
    }
  ]
}
```

## BSC Public RPC Endpoints

```
https://bsc-rpc.publicnode.com
https://bsc-dataseed1.binance.org/
https://bsc-dataseed2.binance.org/
https://bsc-dataseed3.binance.org/
https://bsc-dataseed4.binance.org/
https://bsc-dataseed1.defibit.io/
https://bsc-dataseed2.defibit.io/
https://bsc-dataseed3.defibit.io/
https://bsc-dataseed4.defibit.io/
https://bsc-dataseed1.ninicoin.io/
https://bsc-dataseed2.ninicoin.io/
https://bsc-dataseed3.ninicoin.io/
https://bsc-dataseed4.ninicoin.io/
https://rpc-bsc.48.club
https://bsc.nodereal.io
https://bsc-dataseed.bnbchain.org
https://bsc-dataseed.defibit.io
https://bsc-dataseed.ninicoin.io
```

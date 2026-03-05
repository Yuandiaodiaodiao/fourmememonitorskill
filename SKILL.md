---
name: fourmeme-monitor
description: |
  BSC FourMeme token launch monitor service built with Bun + TypeScript.
  Monitors the FourMeme internal pool address for new token launches, detects when tokens migrate
  from internal pool to external DEX (PancakeSwap), and pushes notifications via WebSocket and HTTP API.
  Use this skill whenever the user wants to monitor FourMeme token launches, track meme token migrations on BSC,
  set up a real-time token launch notification service, or build any BSC token monitoring with WS/HTTP endpoints.
  Also trigger when user mentions "fourmeme", "four.meme", "meme coin monitor", "token launch detection",
  or "BSC new token alert".
---

# FourMeme Token Launch Monitor

A real-time BSC token launch monitoring service that detects FourMeme token migrations from internal pool to external DEX.

## How FourMeme Works

FourMeme is a token launch platform on BSC. When a token is created:

1. **Internal pool phase**: The FourMeme pool address (`0x5c952063c7fc8610FFDB798152D69F0B9550762b`) holds up to 1,000,000,000 (1B) tokens
2. **Buying phase**: As users buy tokens, the pool balance decreases
3. **Migration threshold**: When pool balance drops below 200,000,000 (200M) tokens, the token migrates to an external DEX (PancakeSwap)
4. **External pool**: Token is now tradeable on PancakeSwap

The progress formula: `progress = (1 - (balance - 200M) / 800M) * 100`

## Architecture

```
BSCScan API (tx polling)
        |
   Scanner (polls target address txs)
        |
   Token Resolver (extract ERC20 CA from tx logs)
        |
   Token Info (name, symbol via RPC)
        |
   ┌────┴────┐
   WS Push   HTTP API
```

## Quick Start

The complete source code is in the `src/` directory of this skill. To deploy:

```bash
cd <skill-path>/
bun install
bun run src/index.ts
```

## Configuration

Environment variables (or `.env` file):

| Variable | Default | Description |
|----------|---------|-------------|
| `BSC_API_KEY` | (required) | BSCScan API key |
| `BSC_API_URL` | `https://api.bscscan.com/api` | BSCScan API endpoint |
| `WS_PORT` | `8080` | WebSocket server port |
| `HTTP_PORT` | `3000` | HTTP server port |
| `SCAN_INTERVAL_MS` | `10000` | Polling interval in ms |
| `FOURMEME_POOL` | `0x5c952063c7fc8610FFDB798152D69F0B9550762b` | FourMeme pool address |
| `MIGRATION_THRESHOLD` | `200000000` | Token count threshold for migration (without decimals) |

## API

### WebSocket (ws://localhost:8080)

On connection, clients receive a welcome message. New token launches are pushed as:

```json
{
  "type": "new_token",
  "data": {
    "ca": "0x...",
    "symbol": "MEME",
    "name": "MemeCoin",
    "pairToken": "BNB",
    "progress": 100.5,
    "detectedAt": "2025-09-01T12:00:00.000Z",
    "txHash": "0x..."
  }
}
```

### HTTP (http://localhost:3000)

- `GET /tokens` — Recent migrated tokens (last 100)
- `GET /tokens?limit=10` — With limit
- `GET /health` — Service health check

## Key Implementation Details

- **RPC Pool**: Multiple BSC RPC endpoints with round-robin and blacklist failover (see `src/rpc-pool.ts`)
- **Token filtering**: Ignore WBNB, USDT, USD1 (whitelist tokens) when extracting ERC20 CA from transfer logs
- **Dedup**: Track processed tx hashes to avoid duplicate notifications
- **ERC20 info**: Read `name()` and `symbol()` from token contracts via RPC calls

## Reference

See `references/fourmeme-protocol.md` for detailed protocol documentation including contract ABIs and event signatures.

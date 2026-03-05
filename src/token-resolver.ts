import { rpcPool } from "./rpc-pool";

const TRANSFER_TOPIC = "0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef";

const WHITELIST = new Set([
  "0xbb4cdb9cbd36b01bd1cbaebf2de08d9173bc095c", // WBNB
  "0x8d0d000ee44948fc98c9b98a4fa4921476f08b0d", // USD1
  "0x55d398326f99059ff775485246999027b3197955", // USDT
]);

const USD1_ADDR = "0x8d0d000ee44948fc98c9b98a4fa4921476f08b0d";
const USDT_ADDR = "0x55d398326f99059ff775485246999027b3197955";

export type PairToken = "BNB" | "USDT" | "USD1";

export async function resolveTokenFromTx(txHash: string): Promise<{ ca: string; pairToken: PairToken } | null> {
  const receipt = await rpcPool.getTransactionReceipt(txHash);
  if (!receipt || receipt.status !== "0x1") return null;

  const transferContracts = new Set<string>();
  let hasUsd1 = false;
  let hasUsdt = false;

  for (const log of receipt.logs) {
    if (log.topics.length > 0 && log.topics[0].toLowerCase() === TRANSFER_TOPIC) {
      const addr = log.address.toLowerCase();
      transferContracts.add(addr);
      if (addr === USD1_ADDR) hasUsd1 = true;
      if (addr === USDT_ADDR) hasUsdt = true;
    }
  }

  const pairToken: PairToken = hasUsd1 ? "USD1" : hasUsdt ? "USDT" : "BNB";

  for (const addr of transferContracts) {
    if (!WHITELIST.has(addr)) {
      return { ca: addr, pairToken };
    }
  }

  return null;
}

function decodeString(hex: string): string {
  if (!hex || hex === "0x") return "";
  const clean = hex.startsWith("0x") ? hex.slice(2) : hex;
  if (clean.length < 128) return "";
  const offset = parseInt(clean.slice(0, 64), 16) * 2;
  const length = parseInt(clean.slice(offset, offset + 64), 16);
  const strHex = clean.slice(offset + 64, offset + 64 + length * 2);
  const bytes = new Uint8Array(strHex.match(/.{2}/g)!.map((b) => parseInt(b, 16)));
  return new TextDecoder().decode(bytes);
}

export async function getTokenInfo(ca: string): Promise<{ name: string; symbol: string }> {
  try {
    const [nameHex, symbolHex] = await Promise.all([
      rpcPool.ethCall(ca, "0x06fdde03"),
      rpcPool.ethCall(ca, "0x95d89b41"),
    ]);
    return {
      name: decodeString(nameHex),
      symbol: decodeString(symbolHex),
    };
  } catch {
    return { name: "Unknown", symbol: "???" };
  }
}

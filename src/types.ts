export interface TokenInfo {
  ca: string;
  symbol: string;
  name: string;
  pairToken: "BNB" | "USDT" | "USD1";
  progress: number;
  detectedAt: string;
  txHash: string;
}

export interface WsMessage {
  type: "new_token" | "welcome" | "ping";
  data?: TokenInfo | string;
}

export interface BscScanTx {
  blockNumber: string;
  timeStamp: string;
  hash: string;
  from: string;
  to: string;
  value: string;
  isError: string;
}

export interface BscScanResponse {
  status: string;
  message: string;
  result: BscScanTx[] | string;
}

export interface TxReceiptLog {
  address: string;
  topics: string[];
  data: string;
}

export interface TxReceipt {
  status: string;
  logs: TxReceiptLog[];
}

export interface Config {
  bscApiKey: string;
  bscApiUrl: string;
  wsPort: number;
  httpPort: number;
  scanIntervalMs: number;
  fourmemePool: string;
  migrationThreshold: bigint;
}

export function loadConfig(): Config {
  return {
    bscApiKey: process.env.BSC_API_KEY || "",
    bscApiUrl: process.env.BSC_API_URL || "https://api.bscscan.com/api",
    wsPort: parseInt(process.env.WS_PORT || "8080"),
    httpPort: parseInt(process.env.HTTP_PORT || "3000"),
    scanIntervalMs: parseInt(process.env.SCAN_INTERVAL_MS || "10000"),
    fourmemePool: process.env.FOURMEME_POOL || "0x5c952063c7fc8610FFDB798152D69F0B9550762b",
    migrationThreshold: BigInt(process.env.MIGRATION_THRESHOLD || "200000000") * 10n ** 18n,
  };
}

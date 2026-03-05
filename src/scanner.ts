import type { Config, BscScanResponse, BscScanTx, TokenInfo } from "./types";
import { resolveTokenFromTx, getTokenInfo } from "./token-resolver";
import { checkProgress } from "./progress-checker";

export class Scanner {
  private config: Config;
  private lastScannedBlock = 0;
  private processedTxs = new Set<string>();
  private running = false;
  private onToken: (token: TokenInfo) => void;

  constructor(config: Config, onToken: (token: TokenInfo) => void) {
    this.config = config;
    this.onToken = onToken;
  }

  async start() {
    console.log(`[Scanner] Initializing scan position...`);
    await this.initPosition();
    this.running = true;
    console.log(`[Scanner] Starting from block ${this.lastScannedBlock}, interval ${this.config.scanIntervalMs}ms`);
    this.loop();
  }

  stop() {
    this.running = false;
    console.log("[Scanner] Stopped");
  }

  private async initPosition() {
    const url = new URL(this.config.bscApiUrl);
    url.searchParams.set("module", "account");
    url.searchParams.set("action", "txlist");
    url.searchParams.set("address", this.config.fourmemePool);
    url.searchParams.set("startblock", "0");
    url.searchParams.set("endblock", "999999999");
    url.searchParams.set("page", "1");
    url.searchParams.set("offset", "1");
    url.searchParams.set("sort", "desc");
    url.searchParams.set("apikey", this.config.bscApiKey);

    for (let retry = 0; retry < 5; retry++) {
      try {
        const res = await fetch(url.toString(), { signal: AbortSignal.timeout(10000) });
        const json = (await res.json()) as BscScanResponse;
        if (json.status === "1" && Array.isArray(json.result) && json.result.length > 0) {
          this.lastScannedBlock = parseInt(json.result[0].blockNumber);
          return;
        }
      } catch (e) {
        console.error(`[Scanner] Init retry ${retry + 1}:`, e);
      }
      await Bun.sleep(2000);
    }
    throw new Error("Failed to initialize scan position");
  }

  private async loop() {
    while (this.running) {
      try {
        await this.scanNewBlocks();
      } catch (e) {
        console.error("[Scanner] Scan error:", e);
      }
      await Bun.sleep(this.config.scanIntervalMs);
    }
  }

  private async scanNewBlocks() {
    const url = new URL(this.config.bscApiUrl);
    url.searchParams.set("module", "account");
    url.searchParams.set("action", "txlist");
    url.searchParams.set("address", this.config.fourmemePool);
    url.searchParams.set("startblock", String(this.lastScannedBlock + 1));
    url.searchParams.set("endblock", "999999999");
    url.searchParams.set("page", "1");
    url.searchParams.set("offset", "1000");
    url.searchParams.set("sort", "asc");
    url.searchParams.set("apikey", this.config.bscApiKey);

    const res = await fetch(url.toString(), { signal: AbortSignal.timeout(15000) });
    const json = (await res.json()) as BscScanResponse;

    if (json.status !== "1" || !Array.isArray(json.result)) return;

    const txs = json.result as BscScanTx[];
    if (txs.length === 0) return;

    console.log(`[Scanner] Found ${txs.length} new transactions`);

    let maxBlock = this.lastScannedBlock;

    const promises = txs
      .filter((tx) => tx.isError === "0" && !this.processedTxs.has(tx.hash))
      .map(async (tx) => {
        this.processedTxs.add(tx.hash);
        const blockNum = parseInt(tx.blockNumber);
        if (blockNum > maxBlock) maxBlock = blockNum;

        try {
          await this.processTx(tx.hash);
        } catch (e) {
          console.error(`[Scanner] Error processing tx ${tx.hash}:`, e);
        }
      });

    await Promise.allSettled(promises);

    if (maxBlock > this.lastScannedBlock) {
      this.lastScannedBlock = maxBlock;
    }

    // Trim processedTxs to prevent memory leak
    if (this.processedTxs.size > 10000) {
      const arr = [...this.processedTxs];
      this.processedTxs = new Set(arr.slice(arr.length - 5000));
    }
  }

  private async processTx(txHash: string) {
    const resolved = await resolveTokenFromTx(txHash);
    if (!resolved) return;

    const { ca, pairToken } = resolved;
    const [info, prog] = await Promise.all([
      getTokenInfo(ca),
      checkProgress(ca, this.config),
    ]);

    // Only push tokens that have migrated to external pool
    if (!prog.isExternal) return;

    const token: TokenInfo = {
      ca,
      symbol: info.symbol,
      name: info.name,
      pairToken,
      progress: prog.progress,
      detectedAt: new Date().toISOString(),
      txHash,
    };

    console.log(`[Scanner] New migrated token: ${token.symbol} (${token.name}) CA=${token.ca}`);
    this.onToken(token);
  }
}

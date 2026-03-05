const RPC_URLS = [
  "https://bsc-rpc.publicnode.com",
  "https://bsc-dataseed1.binance.org/",
  "https://bsc-dataseed2.binance.org/",
  "https://bsc-dataseed3.binance.org/",
  "https://bsc-dataseed4.binance.org/",
  "https://bsc-dataseed1.defibit.io/",
  "https://bsc-dataseed2.defibit.io/",
  "https://bsc-dataseed3.defibit.io/",
  "https://bsc-dataseed4.defibit.io/",
  "https://bsc-dataseed1.ninicoin.io/",
  "https://bsc-dataseed2.ninicoin.io/",
  "https://bsc-dataseed3.ninicoin.io/",
  "https://bsc-dataseed4.ninicoin.io/",
  "https://rpc-bsc.48.club",
  "https://bsc.nodereal.io",
  "https://bsc-dataseed.bnbchain.org",
  "https://bsc-dataseed.defibit.io",
  "https://bsc-dataseed.ninicoin.io",
];

const BLACKLIST_DURATION_MS = 5000;

interface BlacklistEntry {
  until: number;
}

export class RpcPool {
  private urls: string[];
  private blacklist = new Map<string, BlacklistEntry>();
  private currentIndex = 0;

  constructor(urls?: string[]) {
    this.urls = urls || [...RPC_URLS];
  }

  private getAvailable(): string[] {
    const now = Date.now();
    for (const [url, entry] of this.blacklist) {
      if (now > entry.until) this.blacklist.delete(url);
    }
    return this.urls.filter((u) => !this.blacklist.has(u));
  }

  private next(): string {
    const available = this.getAvailable();
    if (available.length === 0) {
      this.blacklist.clear();
      return this.urls[0];
    }
    const url = available[this.currentIndex % available.length];
    this.currentIndex++;
    return url;
  }

  private markFailed(url: string) {
    this.blacklist.set(url, { until: Date.now() + BLACKLIST_DURATION_MS });
  }

  async call(method: string, params: unknown[], maxRetries = 3): Promise<unknown> {
    let lastError: Error | null = null;

    for (let i = 0; i < maxRetries; i++) {
      const url = this.next();
      try {
        const res = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
          signal: AbortSignal.timeout(10000),
        });
        const json = (await res.json()) as { result?: unknown; error?: { message: string } };
        if (json.error) throw new Error(json.error.message);
        return json.result;
      } catch (e) {
        this.markFailed(url);
        lastError = e as Error;
      }
    }
    throw lastError || new Error("RPC call failed");
  }

  async getTransactionReceipt(txHash: string) {
    return (await this.call("eth_getTransactionReceipt", [txHash])) as {
      status: string;
      logs: { address: string; topics: string[]; data: string }[];
    } | null;
  }

  async ethCall(to: string, data: string): Promise<string> {
    return (await this.call("eth_call", [{ to, data }, "latest"])) as string;
  }
}

export const rpcPool = new RpcPool();

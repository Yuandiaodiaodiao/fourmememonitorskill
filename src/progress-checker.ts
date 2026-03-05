import { rpcPool } from "./rpc-pool";
import type { Config } from "./types";

const MAX_BALANCE = 1_000_000_000n * 10n ** 18n;

export async function checkProgress(ca: string, config: Config): Promise<{ progress: number; isExternal: boolean }> {
  const holder = config.fourmemePool;
  const paddedHolder = holder.slice(2).padStart(64, "0");
  const data = "0x70a08231" + paddedHolder;

  const resultHex = await rpcPool.ethCall(ca, data);
  const balance = BigInt(resultHex);

  const threshold = config.migrationThreshold;
  const range = MAX_BALANCE - threshold;

  let progress: number;
  if (balance >= MAX_BALANCE) {
    progress = 0;
  } else {
    // Use Number conversion for the ratio calculation
    const numerator = balance - threshold;
    progress = (1 - Number(numerator) / Number(range)) * 100;
    if (progress < 0) progress = 0;
  }

  return {
    progress,
    isExternal: balance < threshold,
  };
}

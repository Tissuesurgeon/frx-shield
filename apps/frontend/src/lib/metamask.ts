/** Ask MetaMask to drop a locally queued pending tx (e.g. after FRX deny). */
export async function cancelMetaMaskPendingTx(txHash: string): Promise<boolean> {
  const ethereum = (
    window as Window & {
      ethereum?: { request: (args: { method: string; params?: unknown[] }) => Promise<unknown> };
    }
  ).ethereum;

  if (!ethereum) return false;

  try {
    await ethereum.request({
      method: 'wallet_cancelTransaction',
      params: [{ hash: txHash.toLowerCase() }],
    });
    return true;
  } catch {
    try {
      await ethereum.request({
        method: 'wallet_cancelTransaction',
        params: [{ hash: txHash }],
      });
      return true;
    } catch {
      return false;
    }
  }
}

export interface BhxhRpcResult {
  ok: boolean;
  json?: string | null;
  error?: string;
}
export function bootBhxhApp(opts: {
  rpc: (fn: string, args: unknown[]) => Promise<BhxhRpcResult>;
}): void;

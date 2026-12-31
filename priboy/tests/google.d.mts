export interface FakeGoogle { bought: Map<string, { sku: string; acct?: string; state?: number; order?: string; test?: boolean }>; logins: number; asked: number; used: string[]; down: boolean; pass: string; port: number; env: Record<string, string>; close(): Promise<unknown> }
export function fakeGoogle(): Promise<FakeGoogle>;

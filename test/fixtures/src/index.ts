export type NearAccountId = `${string}.near` | `${string}.testnet`;
export function yoctoToNear(amount: bigint): string { return (Number(amount) / 1e24).toString(); }

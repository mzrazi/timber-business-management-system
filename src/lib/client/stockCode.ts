export function resolveStockCode(generated: string, manual: string | null): string {
  return manual ?? generated;
}

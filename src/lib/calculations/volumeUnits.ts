export const CFT_PER_CBM = 35.3146667;

export function convertVolume(value: number, from: 'CFT' | 'CBM', to: 'CFT' | 'CBM') {
  if (from === to) return value;
  return from === 'CBM' ? value * CFT_PER_CBM : value / CFT_PER_CBM;
}

export function totalInventoryVolumeCft(items: readonly {
  totalVolume: number;
  volumeUnit?: 'CFT' | 'CBM';
  timberType: 'CUT_TIMBER' | 'RAW_LOG';
}[]): number {
  return items.reduce((sum, item) => sum + convertVolume(
    item.totalVolume || 0,
    item.volumeUnit ?? (item.timberType === 'RAW_LOG' ? 'CBM' : 'CFT'),
    'CFT'
  ), 0);
}

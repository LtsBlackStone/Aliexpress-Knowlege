import { ForumRecord } from '@/types';

/**
 * 将数据分块，每块默认 250 条（200-300 的中间值）
 */
export function chunkData(
  records: ForumRecord[],
  chunkSize = 250
): ForumRecord[][] {
  const chunks: ForumRecord[][] = [];
  for (let i = 0; i < records.length; i += chunkSize) {
    chunks.push(records.slice(i, i + chunkSize));
  }
  return chunks;
}

import * as XLSX from 'xlsx';
import { ForumRecord } from '@/types';

// 常见的中文列名到标准字段的映射
const COLUMN_MAP: Record<string, keyof ForumRecord> = {
  '文章主题': 'title',
  '帖子主题': 'title',
  '主题': 'title',
  '标题': 'title',
  'title': 'title',
  '内容': 'content',
  '帖子内容': 'content',
  'content': 'content',
  '回复': 'reply',
  '回复内容': 'reply',
  'reply': 'reply',
  '评论': 'reply',
  '评论内容': 'reply',
  'comment': 'reply',
  '作者': 'author',
  '发帖人': 'author',
  '用户': 'author',
  'author': 'author',
  '日期': 'date',
  '发帖时间': 'date',
  '时间': 'date',
  'date': 'date',
};

function decodeBuffer(buffer: ArrayBuffer): string {
  try {
    const decoder = new TextDecoder('utf-8', { fatal: true });
    return decoder.decode(buffer);
  } catch {
    const decoder = new TextDecoder('gbk');
    return decoder.decode(buffer);
  }
}

function normalizeColumns(
  rawRecords: Record<string, unknown>[]
): ForumRecord[] {
  return rawRecords.map((row) => {
    const record: ForumRecord = {};
    for (const [key, value] of Object.entries(row)) {
      const trimmedKey = key.trim().toLowerCase();
      // 查找映射
      const mappedField =
        COLUMN_MAP[key.trim()] ||
        COLUMN_MAP[trimmedKey] ||
        undefined;

      if (mappedField) {
        record[mappedField] = String(value ?? '').trim();
      } else {
        // 未映射的列也保留
        record[key.trim()] = String(value ?? '').trim();
      }
    }
    return record;
  });
}

export async function parseFile(file: File): Promise<ForumRecord[]> {
  const buffer = await file.arrayBuffer();
  const fileName = file.name.toLowerCase();

  let workbook: XLSX.WorkBook;

  if (fileName.endsWith('.csv')) {
    // CSV 文件：先解码（处理 GBK），再解析
    const text = decodeBuffer(buffer);
    workbook = XLSX.read(text, { type: 'string' });
  } else {
    // .xlsx 文件：直接读取二进制
    workbook = XLSX.read(buffer, { type: 'array' });
  }

  // 遍历所有 Sheet，展平为一个数组
  const allRecords: Record<string, unknown>[] = [];
  for (const sheetName of workbook.SheetNames) {
    const sheet = workbook.Sheets[sheetName];
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, {
      defval: '',
    });
    allRecords.push(...rows);
  }

  if (allRecords.length === 0) {
    throw new Error('文件中没有找到任何数据，请检查文件内容');
  }

  return normalizeColumns(allRecords);
}

import { ForumRecord } from '@/types';

/**
 * 获取记录中所有文本内容字段的值
 */
function getContentFields(record: ForumRecord): string[] {
  const fields: string[] = [];
  for (const value of Object.values(record)) {
    if (value && typeof value === 'string' && value.trim()) {
      fields.push(value.trim());
    }
  }
  return fields;
}

/**
 * 代码级数据清洗：
 * 1. 删除所有字段为空/空白的行
 * 2. 删除内容/回复为纯数字的记录
 * 3. 删除内容/回复长度 < 3 字符的无意义回复
 */
export function cleanData(records: ForumRecord[]): ForumRecord[] {
  return records.filter((record) => {
    const contentFields = getContentFields(record);

    // 规则1：所有字段都为空白，删除
    if (contentFields.length === 0) {
      return false;
    }

    // 获取主要内容字段（reply 或 content）
    const mainContent = (record.reply || record.content || '').trim();

    // 如果没有主要内容字段但有标题，保留（可能是主帖）
    if (!mainContent && record.title?.trim()) {
      return true;
    }

    // 如果有主要内容字段，检查清洗规则
    if (mainContent) {
      // 规则2：纯数字回复，删除
      if (/^\d+$/.test(mainContent)) {
        return false;
      }

      // 规则3：长度小于3个字符的无意义回复，删除
      if (mainContent.length < 3) {
        return false;
      }
    }

    return true;
  });
}

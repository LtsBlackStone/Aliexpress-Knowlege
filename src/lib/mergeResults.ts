interface QASection {
  heading: string;
  content: string[];
}

/**
 * 解析 Markdown 文本，提取按 ## 分组的各个 section
 */
function parseSections(markdown: string): QASection[] {
  const sections: QASection[] = [];
  const lines = markdown.split('\n');
  let currentHeading = '';
  let currentContent: string[] = [];

  for (const line of lines) {
    if (line.startsWith('## ')) {
      // 保存之前的 section
      if (currentHeading) {
        sections.push({ heading: currentHeading, content: currentContent });
      }
      currentHeading = line.trim();
      currentContent = [];
    } else if (currentHeading) {
      currentContent.push(line);
    }
  }

  // 保存最后一个 section
  if (currentHeading) {
    sections.push({ heading: currentHeading, content: currentContent });
  }

  return sections;
}

/**
 * 从 Q&A 内容中提取问题文本（用于去重比较）
 */
function extractQuestions(contentLines: string[]): string[] {
  const questions: string[] = [];
  for (const line of contentLines) {
    // 匹配 **Q: xxx** 或 Q: xxx 格式
    const match = line.match(/\*{0,2}Q[:：]\s*(.+?)\*{0,2}$/);
    if (match) {
      questions.push(match[1].trim());
    }
  }
  return questions;
}

/**
 * 提取单个 Q&A 块（从 Q 到下一个 Q 之前）
 */
function extractQABlocks(contentLines: string[]): string[][] {
  const blocks: string[][] = [];
  let currentBlock: string[] = [];

  for (const line of contentLines) {
    if (line.match(/\*{0,2}Q[:：]/)) {
      if (currentBlock.length > 0) {
        blocks.push(currentBlock);
      }
      currentBlock = [line];
    } else {
      currentBlock.push(line);
    }
  }

  if (currentBlock.length > 0) {
    blocks.push(currentBlock);
  }

  return blocks;
}

/**
 * 合并多个分块的 LLM 结果，按标题分组并去除重复 Q&A
 */
export function mergeResults(chunkResults: string[]): string {
  // 如果只有一个块，直接返回
  if (chunkResults.length === 1) {
    return chunkResults[0].trim();
  }

  // 过滤掉"数据不足"的结果
  const validResults = chunkResults.filter(
    (r) => !r.includes('数据不足，无法提取有效Q&A')
  );

  if (validResults.length === 0) {
    return '数据不足，无法提取有效Q&A';
  }

  // 解析所有 sections
  const allSections: QASection[] = [];
  for (const result of validResults) {
    allSections.push(...parseSections(result));
  }

  // 按标题分组
  const groupedSections = new Map<string, string[][]>();
  for (const section of allSections) {
    const heading = section.heading;
    if (!groupedSections.has(heading)) {
      groupedSections.set(heading, []);
    }
    const blocks = extractQABlocks(section.content);
    groupedSections.get(heading)!.push(...blocks);
  }

  // 构建最终结果，去除重复问题
  const outputLines: string[] = [];

  for (const [heading, qaBlocks] of groupedSections) {
    const seenQuestions = new Set<string>();
    const uniqueBlocks: string[][] = [];

    for (const block of qaBlocks) {
      const questions = extractQuestions(block);
      const questionKey = questions.join('|').toLowerCase();

      if (questionKey && seenQuestions.has(questionKey)) {
        continue; // 跳过重复问题
      }

      if (questionKey) {
        seenQuestions.add(questionKey);
      }
      uniqueBlocks.push(block);
    }

    if (uniqueBlocks.length > 0) {
      outputLines.push(heading);
      outputLines.push('');
      for (const block of uniqueBlocks) {
        outputLines.push(...block);
      }
      outputLines.push('');
    }
  }

  return outputLines.join('\n').trim();
}

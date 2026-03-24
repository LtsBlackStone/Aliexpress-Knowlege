'use client';

import { useState, useCallback, useEffect } from 'react';
import { ForumRecord, ProcessingState, ProgressInfo, SSEEvent } from '@/types';
import { parseFile } from '@/lib/parseFile';
import { cleanData } from '@/lib/cleanData';
import { chunkData } from '@/lib/chunkData';
import { mergeResults } from '@/lib/mergeResults';
import { exportToPdf } from '@/lib/exportPdf';
import FileUpload from '@/components/FileUpload';
import ProgressBar from '@/components/ProgressBar';
import MarkdownPreview from '@/components/MarkdownPreview';
import ExportButton from '@/components/ExportButton';
import ResetButton from '@/components/ResetButton';

export default function Home() {
  const [processingState, setProcessingState] = useState<ProcessingState>('idle');
  const [progress, setProgress] = useState<ProgressInfo>({ current: 0, total: 0 });
  const [resultMarkdown, setResultMarkdown] = useState('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [rawCount, setRawCount] = useState(0);
  const [cleanedCount, setCleanedCount] = useState(0);

  // 防止意外关闭页面导致数据丢失
  useEffect(() => {
    const handler = (e: BeforeUnloadEvent) => {
      if (resultMarkdown || processingState === 'processing') {
        e.preventDefault();
      }
    };
    window.addEventListener('beforeunload', handler);
    return () => window.removeEventListener('beforeunload', handler);
  }, [resultMarkdown, processingState]);

  const handleFileSelected = useCallback(async (file: File) => {
    setErrorMessage(null);
    setResultMarkdown('');

    // 第1步：解析文件
    setProcessingState('parsing');
    let rawRecords: ForumRecord[];
    try {
      rawRecords = await parseFile(file);
    } catch (err) {
      setErrorMessage('文件解析失败: ' + (err instanceof Error ? err.message : String(err)));
      setProcessingState('error');
      return;
    }
    setRawCount(rawRecords.length);

    // 第2步：数据清洗
    setProcessingState('cleaning');
    const cleaned = cleanData(rawRecords);
    setCleanedCount(cleaned.length);

    if (cleaned.length === 0) {
      setErrorMessage('清洗后无有效数据，请检查上传文件的内容是否正确');
      setProcessingState('error');
      return;
    }

    // 第3步：分块
    const chunks = chunkData(cleaned);
    setProgress({ current: 0, total: chunks.length });

    // 第4步：发送到服务端处理
    setProcessingState('processing');
    try {
      const response = await fetch('/api/process', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ chunks }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({ error: '请求失败' }));
        throw new Error(errData.error || `HTTP ${response.status}`);
      }

      const reader = response.body!.getReader();
      const decoder = new TextDecoder();
      const chunkResults: string[] = [];
      let buffer = '';
      let completed = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          const jsonStr = line.slice(6).trim();
          if (!jsonStr) continue;

          let event: SSEEvent;
          try {
            event = JSON.parse(jsonStr);
          } catch {
            continue;
          }

          switch (event.type) {
            case 'progress':
              setProgress({
                current: event.current!,
                total: event.total!,
              });
              break;
            case 'chunk_result':
              if (event.data) {
                chunkResults.push(event.data);
              }
              break;
            case 'complete':
              completed = true;
              if (chunkResults.length > 0) {
                const merged = mergeResults(chunkResults);
                setResultMarkdown(merged);
                setProcessingState('done');
              } else {
                setErrorMessage('所有数据块处理均未返回有效结果');
                setProcessingState('error');
              }
              break;
            case 'error':
              console.warn('处理警告:', event.message);
              break;
          }
        }
      }

      // 如果流结束但没有收到 complete 事件
      if (!completed && chunkResults.length > 0) {
        const merged = mergeResults(chunkResults);
        setResultMarkdown(merged);
        setProcessingState('done');
      }
    } catch (err) {
      setErrorMessage('处理过程出错: ' + (err instanceof Error ? err.message : String(err)));
      setProcessingState('error');
    }
  }, []);

  const handleExport = useCallback(async () => {
    await exportToPdf('pdf-content', '速卖通QA知识库');
  }, []);

  const handleReset = useCallback(() => {
    setProcessingState('idle');
    setProgress({ current: 0, total: 0 });
    setResultMarkdown('');
    setErrorMessage(null);
    setRawCount(0);
    setCleanedCount(0);
  }, []);

  const isProcessing =
    processingState === 'processing' ||
    processingState === 'parsing' ||
    processingState === 'cleaning';

  return (
    <main className="max-w-4xl mx-auto px-4 py-8">
      {/* 标题 */}
      <div className="text-center mb-8">
        <h1 className="text-2xl font-bold text-gray-800">
          速卖通论坛 Q&A 知识库生成器
        </h1>
        <p className="text-sm text-gray-500 mt-2">
          上传论坛数据表格，AI 自动提取高质量问答对
        </p>
      </div>

      <div className="space-y-6">
        {/* 上传区 */}
        <FileUpload onFileSelected={handleFileSelected} disabled={isProcessing} />

        {/* 进度条 */}
        <ProgressBar
          state={processingState}
          progress={progress}
          rawCount={rawCount}
          cleanedCount={cleanedCount}
        />

        {/* 错误提示 */}
        {errorMessage && (
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start">
            <svg
              className="h-5 w-5 text-red-500 mr-2 mt-0.5 flex-shrink-0"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <div>
              <p className="text-sm text-red-700">{errorMessage}</p>
              <button
                onClick={() => setErrorMessage(null)}
                className="text-xs text-red-500 hover:text-red-700 mt-1"
              >
                关闭
              </button>
            </div>
          </div>
        )}

        {/* 结果预览 */}
        <MarkdownPreview markdown={resultMarkdown} />

        {/* 操作按钮 */}
        {(resultMarkdown || processingState !== 'idle') && (
          <div className="flex items-center justify-between">
            <ResetButton onReset={handleReset} hasResults={!!resultMarkdown} />
            <ExportButton
              disabled={!resultMarkdown}
              onExport={handleExport}
            />
          </div>
        )}
      </div>
    </main>
  );
}

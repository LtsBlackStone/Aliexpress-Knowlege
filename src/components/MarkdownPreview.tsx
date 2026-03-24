'use client';

import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

interface MarkdownPreviewProps {
  markdown: string;
}

export default function MarkdownPreview({ markdown }: MarkdownPreviewProps) {
  if (!markdown) return null;

  return (
    <div className="border rounded-xl bg-white overflow-hidden">
      <div className="px-4 py-2 bg-gray-50 border-b flex items-center justify-between">
        <h3 className="text-sm font-medium text-gray-700">Q&A 知识库预览</h3>
      </div>
      <div
        id="pdf-content"
        className="p-6 max-h-[600px] overflow-y-auto prose prose-slate max-w-none
          prose-h2:text-lg prose-h2:border-b prose-h2:pb-2 prose-h2:mt-6
          prose-strong:text-blue-700 prose-li:text-sm"
        style={{
          fontFamily: '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif',
        }}
      >
        <ReactMarkdown remarkPlugins={[remarkGfm]}>{markdown}</ReactMarkdown>
      </div>
    </div>
  );
}

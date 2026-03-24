'use client';

import { ProcessingState, ProgressInfo } from '@/types';

interface ProgressBarProps {
  state: ProcessingState;
  progress: ProgressInfo;
  cleanedCount?: number;
  rawCount?: number;
}

const STEPS = [
  { key: 'parsing', label: '解析文件' },
  { key: 'cleaning', label: '数据清洗' },
  { key: 'processing', label: 'AI 处理' },
  { key: 'done', label: '完成' },
] as const;

function getStepIndex(state: ProcessingState): number {
  switch (state) {
    case 'parsing':
      return 0;
    case 'cleaning':
      return 1;
    case 'processing':
      return 2;
    case 'done':
      return 3;
    case 'error':
      return -1;
    default:
      return -1;
  }
}

export default function ProgressBar({
  state,
  progress,
  cleanedCount,
  rawCount,
}: ProgressBarProps) {
  if (state === 'idle') return null;

  const currentStep = getStepIndex(state);
  const percentage =
    state === 'processing' && progress.total > 0
      ? Math.round((progress.current / progress.total) * 100)
      : state === 'done'
        ? 100
        : 0;

  return (
    <div className="space-y-3">
      {/* 步骤指示器 */}
      <div className="flex items-center justify-between">
        {STEPS.map((step, index) => (
          <div key={step.key} className="flex items-center">
            <div
              className={`
                w-7 h-7 rounded-full flex items-center justify-center text-xs font-medium
                ${
                  index < currentStep
                    ? 'bg-green-500 text-white'
                    : index === currentStep
                      ? state === 'error'
                        ? 'bg-red-500 text-white'
                        : 'bg-blue-500 text-white animate-pulse'
                      : 'bg-gray-200 text-gray-500'
                }
              `}
            >
              {index < currentStep ? (
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                </svg>
              ) : (
                index + 1
              )}
            </div>
            <span
              className={`ml-1.5 text-xs ${
                index <= currentStep ? 'text-gray-700 font-medium' : 'text-gray-400'
              }`}
            >
              {step.label}
            </span>
            {index < STEPS.length - 1 && (
              <div
                className={`w-12 h-0.5 mx-2 ${
                  index < currentStep ? 'bg-green-500' : 'bg-gray-200'
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {/* 进度条 */}
      {state === 'processing' && (
        <div>
          <div className="flex justify-between text-xs text-gray-500 mb-1">
            <span>
              正在处理第 {progress.current} / {progress.total} 块
            </span>
            <span>{percentage}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-2">
            <div
              className="bg-blue-500 h-2 rounded-full transition-all duration-500"
              style={{ width: `${percentage}%` }}
            />
          </div>
        </div>
      )}

      {/* 数据统计 */}
      {cleanedCount !== undefined && rawCount !== undefined && (
        <p className="text-xs text-gray-500">
          原始数据: {rawCount} 条 | 清洗后: {cleanedCount} 条 | 已过滤: {rawCount - cleanedCount} 条
        </p>
      )}
    </div>
  );
}

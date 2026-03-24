export interface ForumRecord {
  title?: string;
  content?: string;
  reply?: string;
  author?: string;
  date?: string;
  [key: string]: string | undefined;
}

export type ProcessingState =
  | 'idle'
  | 'parsing'
  | 'cleaning'
  | 'processing'
  | 'done'
  | 'error';

export interface ProgressInfo {
  current: number;
  total: number;
}

export interface SSEEvent {
  type: 'progress' | 'chunk_result' | 'complete' | 'error';
  data?: string;
  current?: number;
  total?: number;
  message?: string;
}

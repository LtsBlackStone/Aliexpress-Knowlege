import OpenAI from 'openai';
import { SYSTEM_PROMPT, formatChunkAsText } from '@/lib/promptTemplate';
import { ForumRecord } from '@/types';

export const maxDuration = 300; // 5 minutes max for serverless

export async function POST(request: Request) {
  const apiKey = process.env.POE_API_KEY;
  if (!apiKey) {
    return new Response(
      JSON.stringify({ error: '服务端未配置 POE_API_KEY 环境变量' }),
      { status: 500, headers: { 'Content-Type': 'application/json' } }
    );
  }

  let body: { chunks: ForumRecord[][] };
  try {
    body = await request.json();
  } catch {
    return new Response(
      JSON.stringify({ error: '请求体格式错误' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const { chunks } = body;
  if (!Array.isArray(chunks) || chunks.length === 0) {
    return new Response(
      JSON.stringify({ error: '数据块为空' }),
      { status: 400, headers: { 'Content-Type': 'application/json' } }
    );
  }

  const client = new OpenAI({
    apiKey,
    baseURL: 'https://api.poe.com/v1',
  });

  const encoder = new TextEncoder();
  const stream = new ReadableStream({
    async start(controller) {
      try {
        for (let i = 0; i < chunks.length; i++) {
          // 发送进度事件
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'progress',
                current: i + 1,
                total: chunks.length,
              })}\n\n`
            )
          );

          const userMessage = formatChunkAsText(chunks[i]);

          let result = '';
          try {
            const response = await client.chat.completions.create({
              model: 'Claude-Opus-4.6',
              messages: [
                { role: 'system', content: SYSTEM_PROMPT },
                { role: 'user', content: userMessage },
              ],
              temperature: 0.3,
              max_tokens: 4096,
            });

            result = response.choices[0]?.message?.content || '';
          } catch (err: unknown) {
            const errorMsg = err instanceof Error ? err.message : String(err);

            // 单块失败，发送警告但继续处理
            controller.enqueue(
              encoder.encode(
                `data: ${JSON.stringify({
                  type: 'error',
                  message: `第 ${i + 1} 块处理失败: ${errorMsg}`,
                })}\n\n`
              )
            );
            continue;
          }

          // 发送块结果
          controller.enqueue(
            encoder.encode(
              `data: ${JSON.stringify({
                type: 'chunk_result',
                data: result,
              })}\n\n`
            )
          );
        }

        // 发送完成事件
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({ type: 'complete' })}\n\n`
          )
        );
      } catch (err: unknown) {
        const errorMsg = err instanceof Error ? err.message : String(err);
        controller.enqueue(
          encoder.encode(
            `data: ${JSON.stringify({
              type: 'error',
              message: `处理过程出错: ${errorMsg}`,
            })}\n\n`
          )
        );
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}

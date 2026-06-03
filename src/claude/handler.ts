/**
 * Claude API integration (direct API calls).
 * Processes WeChat messages through Claude API and returns text responses.
 */
import Anthropic from "@anthropic-ai/sdk";
import type { BotConfig, PermissionMode } from "../store.js";

export type ClaudeResponse = {
  text: string;
  durationMs: number;
  costUsd?: number;
  messages?: Anthropic.MessageParam[];
};

export type ClaudeOptions = Pick<Required<BotConfig>, "model" | "maxTurns" | "systemPrompt" | "cwd" | "permissionMode"> & {
  sessionId?: string;
  history?: Anthropic.MessageParam[];
};

// 创建Anthropic客户端，使用小米mimo的API
const client = new Anthropic({
  apiKey: process.env.ANTHROPIC_AUTH_TOKEN,
  baseURL: process.env.ANTHROPIC_BASE_URL,
});

/**
 * Send a prompt to Claude API and collect the text response.
 */
export async function askClaude(prompt: string, opts: ClaudeOptions): Promise<ClaudeResponse> {
  const start = Date.now();

  const model = opts.model || "mimo-v2.5";

  console.log(`  📡 调用 API: ${model}, BaseURL: ${process.env.ANTHROPIC_BASE_URL}`);

  // 构建消息历史
  const messages: Anthropic.MessageParam[] = [
    ...(opts.history || []),
    { role: "user", content: prompt },
  ];

  try {
    const apiResponse = await client.messages.create({
      model: model,
      max_tokens: 4096,
      messages: messages,
      ...(opts.systemPrompt ? { system: opts.systemPrompt } : {}),
    });

    // 提取文本内容
    const textBlocks = apiResponse.content.filter(
      (block): block is Anthropic.TextBlock => block.type === "text"
    );
    const text = textBlocks.map((block) => block.text).join("\n").trim() || "(Claude 没有返回文本内容)";

    const durationMs = Date.now() - start;

    // 计算费用（估算）
    const costUsd = (apiResponse.usage.input_tokens * 0.003 + apiResponse.usage.output_tokens * 0.015) / 1000;

    console.log(`  📊 Token 使用: input=${apiResponse.usage.input_tokens}, output=${apiResponse.usage.output_tokens}`);

    // 更新对话历史
    const newMessages: Anthropic.MessageParam[] = [
      ...messages,
      { role: "assistant", content: apiResponse.content },
    ];

    return {
      text,
      durationMs,
      costUsd,
      messages: newMessages,
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    console.error(`  ❌ API 调用失败:`, err);
    throw new Error(`Claude API 调用失败: ${msg}`);
  }
}

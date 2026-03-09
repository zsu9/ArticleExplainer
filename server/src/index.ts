import cors from 'cors';
import express from 'express';
import OpenAI from 'openai';
import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

type ExplainRequestBody = {
  text?: string;
  contextSentence?: string;
};

const port = Number(process.env.PORT ?? 3002);
const model = process.env.OPENAI_MODEL ?? 'gpt-4.1-mini';
const apiKey = process.env.OPENAI_API_KEY;

if (!apiKey) {
  throw new Error('Missing OPENAI_API_KEY in environment variables.');
}

const openai = new OpenAI({ apiKey });
const app = express();

app.use(
  cors({
    origin: true,
    credentials: false
  })
);
app.use(express.json({ limit: '1mb' }));

const buildResult = async (prompt: string): Promise<string> => {
  const response = await openai.responses.create({
    model,
    input: prompt
  });

  return response.output_text.trim();
};

const requireText = (body: ExplainRequestBody): string => {
  const text = body.text?.trim() ?? '';
  if (!text) {
    throw new Error('`text` is required.');
  }
  return text;
};

app.post('/api/summarize', async (req, res) => {
  try {
    const text = requireText(req.body as ExplainRequestBody);
    const limitedText = text.slice(0, 12000);

    const result = await buildResult(
      [
        '你是中文文章助手。',
        '任务：请用简体中文总结以下文章内容。',
        '要求：',
        '1) 先给3-5条要点。',
        '2) 再给一个不超过120字的总结段落。',
        '3) 语言清晰，不要编造。',
        '',
        '文章内容：',
        limitedText
      ].join('\n')
    );

    res.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to summarize.';
    const status = message.includes('required') ? 400 : 500;
    res.status(status).json({ error: message });
  }
});

app.post('/api/explain', async (req, res) => {
  try {
    const body = req.body as ExplainRequestBody;
    const text = requireText(body);
    const limitedText = text.slice(0, 4000);
    const contextSentence = body.contextSentence?.trim() ?? '';
    const limitedContext = contextSentence.slice(0, 800);

    const result = await buildResult(
      [
        '你是 英文语境解释助手。',
        '根据用户提供的 标注词或短语 和 上下文句子，用中文解释其含义。',
        '',
        '输入：',
        'Word/Phrase: {limitedText}',
        'Sentence: {limitedContext 或 [未提供]}',
        '',
        '任务：',
        '1) 判断该词或短语在句子中的词性（使用标准缩写，如 n., v., adj., adv., prep., phr.v., idiom）。',
        '2) 给出该词或短语的常见字典义（简短中文）。',
        '3) 用中文解释该词在当前句子中的含义。',
        '4) 将整句话翻译为自然中文。',
        '',
        '规则：',
        '- 必须结合句子解释词义。',
        '- 若是短语、习语或短语动词，必须整体解释。',
        '- 只保留 一个最符合语境的意思。',
        '- 翻译必须自然流畅。',
        '- 整句翻译必须仅翻译提供的那一句，不要扩展、延伸或补充额外信息。',
        '- 整句翻译长度控制在1句中文，优先简洁表达。',
        '- 如果没有句子，整句翻译标注为“片段翻译”。',
        '- 严格按输出格式返回，不得增加任何其他内容。',
        '',
        '重要要求：',
        'Follow the output format strictly.',
        'Do not output explanations outside the format.',
        '',
        '输出格式（必须完全一致）：',
        'Word/Phrase | POS | Dictionary Meaning',
        '语境含义: ...',
        '整句翻译: ...',
        '',
        '示例：',
        '输入：',
        'Word/Phrase: sustain',
        'Sentence: The company struggled to sustain its rapid growth during the economic downturn.',
        '',
        '输出：',
        'sustain | v. | 维持；保持',
        '语境含义: 在这里表示公司在经济下行时期难以继续保持原有的快速增长状态。',
        '整句翻译: 在经济低迷时期，这家公司难以维持其快速增长。',
        '',
        'Word/Phrase:',
        limitedText,
        '',
        'Sentence:',
        limitedContext || '[未提供]'
      ].join('\n')
    );

    res.json({ result });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Failed to explain text.';
    const status = message.includes('required') ? 400 : 500;
    res.status(status).json({ error: message });
  }
});

app.get('/health', (_req, res) => {
  res.json({ ok: true });
});

app.listen(port, () => {
  console.log(`Article Explainer server running on http://localhost:${port}`);
});

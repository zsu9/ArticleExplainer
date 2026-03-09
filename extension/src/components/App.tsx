import { useMemo, useState } from 'react';
import type {
  ApiError,
  ApiSuccess,
  ExtensionRequest,
  ExtensionResponse,
  ExtensionSuccessResponse
} from '../types/messages';

type ActionMode = 'summary' | 'explain';

const API_BASE_URL = 'http://localhost:3002';

const getActiveTabId = async (): Promise<number> => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (!tab?.id) {
    throw new Error('无法识别当前标签页。');
  }
  return tab.id;
};

const sendToContent = async (
  request: ExtensionRequest
): Promise<{ text: string; contextSentence?: string }> => {
  const tabId = await getActiveTabId();

  let response: ExtensionResponse | undefined;
  try {
    response = (await chrome.tabs.sendMessage(tabId, request)) as ExtensionResponse | undefined;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    if (message.includes('Receiving end does not exist')) {
      throw new Error('当前页面尚未注入扩展脚本。请刷新该页面后重试。');
    }
    throw new Error(`页面通信失败：${message}`);
  }

  if (!response) {
    throw new Error('当前页面暂不支持，请刷新后重试。');
  }

  if (!response.ok) {
    throw new Error(response.error);
  }

  const success = response as ExtensionSuccessResponse;
  return { text: success.text, contextSentence: success.contextSentence };
};

const postJson = async (
  path: '/api/summarize' | '/api/explain',
  payload: { text: string; contextSentence?: string }
): Promise<string> => {
  const response = await fetch(`${API_BASE_URL}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload)
  });

  const contentType = response.headers.get('content-type') ?? '';
  const raw = await response.text();
  const isJson = contentType.toLowerCase().includes('application/json');

  if (!isJson) {
    const snippet = raw.replace(/\s+/g, ' ').slice(0, 180);
    throw new Error(
      `服务返回了非 JSON 响应（HTTP ${response.status}）。通常是后端未启动或端口配置错误。响应片段: ${snippet || '[empty]'}`
    );
  }

  let body: ApiSuccess | ApiError;
  try {
    body = JSON.parse(raw) as ApiSuccess | ApiError;
  } catch {
    const snippet = raw.replace(/\s+/g, ' ').slice(0, 180);
    throw new Error(`服务返回了无效 JSON（HTTP ${response.status}）。响应片段: ${snippet || '[empty]'}`);
  }

  if (!response.ok) {
    if ('error' in body) {
      throw new Error(body.error);
    }
    throw new Error('请求失败，请稍后重试。');
  }

  if (!('result' in body)) {
    throw new Error('服务返回格式无效。');
  }

  return body.result;
};

export const App = () => {
  const [mode, setMode] = useState<ActionMode>('summary');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState('');

  const buttonLabel = useMemo(() => {
    return mode === 'summary' ? '总结当前文章' : '解释高亮文本';
  }, [mode]);

  const runAction = async () => {
    setLoading(true);
    setError(null);

    try {
      const output = (() => {
        if (mode === 'summary') {
          return sendToContent({ type: 'GET_ARTICLE' }).then(({ text }) =>
            postJson('/api/summarize', { text })
          );
        }

        return sendToContent({ type: 'GET_SELECTION' }).then(({ text, contextSentence }) =>
          postJson('/api/explain', { text, contextSentence })
        );
      })();

      setResult(await output);
    } catch (unknownError) {
      const message = unknownError instanceof Error ? unknownError.message : '发生未知错误。';
      setError(message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="container">
      <header className="header">
        <div className="brandRow">
          <h1>Article Explainer</h1>
        </div>
        <p>中文快速理解网页内容</p>
      </header>

      <section className="toggle" role="tablist" aria-label="Actions">
        <button
          type="button"
          className={mode === 'summary' ? 'tab active' : 'tab'}
          onClick={() => setMode('summary')}
          disabled={loading}
        >
          文章总结
        </button>
        <button
          type="button"
          className={mode === 'explain' ? 'tab active' : 'tab'}
          onClick={() => setMode('explain')}
          disabled={loading}
        >
          划词解释
        </button>
      </section>

      <button type="button" className="primary" onClick={runAction} disabled={loading}>
        {loading ? '处理中...' : `AI ${buttonLabel}`}
      </button>

      {error ? <section className="status error">{error}</section> : null}

      {result ? (
        <section className="result">
          <h2>结果</h2>
          <pre>{result}</pre>
        </section>
      ) : (
        <section className="status hint">
          {mode === 'summary' ? '点击按钮总结当前文章。' : '先在页面选中文本，再点击按钮解释。'}
        </section>
      )}
    </main>
  );
};

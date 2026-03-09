import { Readability } from '@mozilla/readability';
import type { ExtensionRequest, ExtensionResponse } from './types/messages';

const MINIMUM_ARTICLE_LENGTH = 200;

const extractReadableText = (): string => {
  try {
    const clone = document.cloneNode(true) as Document;
    const parsed = new Readability(clone).parse();
    const text = parsed?.textContent?.trim() ?? '';

    if (text.length >= MINIMUM_ARTICLE_LENGTH) {
      return text;
    }
  } catch {
    // Fallback below.
  }

  return (document.body?.innerText ?? '').trim();
};

const extractSelectedText = (): string => {
  const selected = window.getSelection()?.toString().trim() ?? '';
  return selected;
};

const normalizeSpaces = (text: string): string => text.replace(/\s+/g, ' ').trim();

const BLOCK_TAGS = new Set([
  'P',
  'LI',
  'DIV',
  'SECTION',
  'ARTICLE',
  'MAIN',
  'BLOCKQUOTE',
  'H1',
  'H2',
  'H3',
  'H4',
  'H5',
  'H6'
]);

const getContextRoot = (node: Node): HTMLElement => {
  let current: Node | null = node.nodeType === Node.ELEMENT_NODE ? node : node.parentElement;

  while (current && current !== document.body) {
    if (current instanceof HTMLElement && BLOCK_TAGS.has(current.tagName)) {
      return current;
    }
    current = current.parentNode;
  }

  return document.body;
};

const extractSentenceAroundSelection = (selection: Selection, selectedText: string): string | undefined => {
  if (selection.rangeCount === 0) {
    return undefined;
  }

  const range = selection.getRangeAt(0);
  const root = getContextRoot(range.commonAncestorContainer);
  const fullText = root.textContent ?? '';
  if (!fullText.trim()) {
    return undefined;
  }

  let startIndex = 0;
  let endIndex = 0;

  try {
    const beforeRange = document.createRange();
    beforeRange.selectNodeContents(root);
    beforeRange.setEnd(range.startContainer, range.startOffset);
    startIndex = beforeRange.toString().length;

    const throughRange = document.createRange();
    throughRange.selectNodeContents(root);
    throughRange.setEnd(range.endContainer, range.endOffset);
    endIndex = throughRange.toString().length;
  } catch {
    return undefined;
  }

  if (endIndex <= startIndex) {
    return undefined;
  }

  let sentenceStart = startIndex;
  while (sentenceStart > 0 && !/[.!?。！？\n]/.test(fullText[sentenceStart - 1] ?? '')) {
    sentenceStart -= 1;
  }

  let sentenceEnd = endIndex;
  while (sentenceEnd < fullText.length && !/[.!?。！？\n]/.test(fullText[sentenceEnd] ?? '')) {
    sentenceEnd += 1;
  }

  const sentence = normalizeSpaces(fullText.slice(sentenceStart, sentenceEnd));
  const selected = normalizeSpaces(selectedText);
  if (sentence.length >= selected.length && sentence.includes(selected)) {
    return sentence;
  }

  return undefined;
};

const extractSelectionWithContext = (): { text: string; contextSentence?: string } => {
  const selection = window.getSelection();
  const text = selection?.toString().trim() ?? '';
  if (!text) {
    return { text: '' };
  }

  const contextSentence = selection ? extractSentenceAroundSelection(selection, text) : undefined;
  return { text, contextSentence };
};

chrome.runtime.onMessage.addListener(
  (
    request: ExtensionRequest,
    _sender: chrome.runtime.MessageSender,
    sendResponse: (response: ExtensionResponse) => void
  ) => {
    if (request.type === 'GET_ARTICLE') {
      const text = extractReadableText();
      if (!text) {
        sendResponse({ ok: false, error: '无法读取当前页面内容。' });
        return;
      }

      sendResponse({ ok: true, text });
      return;
    }

    if (request.type === 'GET_SELECTION') {
      const { text, contextSentence } = extractSelectionWithContext();
      if (!text) {
        sendResponse({ ok: false, error: '请先在页面中选中一段文字。' });
        return;
      }

      sendResponse({ ok: true, text, contextSentence });
    }
  }
);

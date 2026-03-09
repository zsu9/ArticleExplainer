export type ExtensionRequest =
  | { type: 'GET_ARTICLE' }
  | { type: 'GET_SELECTION' };

export type ExtensionSuccessResponse = {
  ok: true;
  text: string;
  contextSentence?: string;
};

export type ExtensionErrorResponse = {
  ok: false;
  error: string;
};

export type ExtensionResponse =
  | ExtensionSuccessResponse
  | ExtensionErrorResponse;

export interface ApiSuccess {
  result: string;
}

export interface ApiError {
  error: string;
}

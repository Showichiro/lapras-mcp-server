import type { TextContent } from "@modelcontextprotocol/sdk/types.js";
import { getScopedApiKey } from "./apiKeyContext.js";
import { createErrorResponse } from "./createErrorResponse.js";

/**
 * APIキーの検証を行う関数
 * @returns 有効なAPIキーがある場合はAPIキーを、ない場合はエラーレスポンスを返す
 */
export function validateApiKey():
  | { apiKey: string; isInvalid: false }
  | {
      errorResponse: ReturnType<typeof createErrorResponse>;
      isInvalid: true;
    } {
  const scopedApiKey = getScopedApiKey();
  const lapras_api_key = (scopedApiKey ?? process.env.LAPRAS_API_KEY)?.trim();
  if (!lapras_api_key) {
    return {
      errorResponse: createErrorResponse(
        new Error("LAPRAS_API_KEY is required"),
        "LAPRAS_API_KEYの設定が必要です。https://lapras.com/config/api-key から取得して、mcp.json（stdio接続）またはx-lapras-api-keyヘッダー（HTTP接続）で渡してください。",
      ),
      isInvalid: true,
    };
  }
  return { apiKey: lapras_api_key, isInvalid: false };
}

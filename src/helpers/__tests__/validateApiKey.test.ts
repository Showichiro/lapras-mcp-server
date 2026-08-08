import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { runWithApiKey } from "../apiKeyContext.js";
import { validateApiKey } from "../validateApiKey.js";

describe("validateApiKey", () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterEach(() => {
    process.env = originalEnv;
  });

  it("LAPRAS_API_KEYが設定されていない場合、エラーレスポンスを返す", () => {
    process.env.LAPRAS_API_KEY = undefined;
    const result = validateApiKey();
    expect(result.isInvalid).toBe(true);
    if (result.isInvalid) {
      expect(result.errorResponse.isError).toBe(true);
      expect(result.errorResponse.content[0].text).toContain("LAPRAS_API_KEYの設定が必要です");
    }
  });

  it("LAPRAS_API_KEYが設定されている場合、APIキーを返す", () => {
    const testApiKey = "test-api-key";
    process.env.LAPRAS_API_KEY = testApiKey;
    const result = validateApiKey();
    expect(result.isInvalid).toBe(false);
    if (!result.isInvalid) {
      expect(result.apiKey).toBe(testApiKey);
    }
  });

  it("LAPRAS_API_KEYが空白文字を含む場合、トリムされたAPIキーを返す", () => {
    const testApiKey = "  test-api-key  ";
    process.env.LAPRAS_API_KEY = testApiKey;
    const result = validateApiKey();
    expect(result.isInvalid).toBe(false);
    if (!result.isInvalid) {
      expect(result.apiKey).toBe(testApiKey.trim());
    }
  });

  it("リクエストスコープのAPIキーが環境変数より優先される", () => {
    process.env.LAPRAS_API_KEY = "env-api-key";
    const result = runWithApiKey("scoped-api-key", () => validateApiKey());
    expect(result.isInvalid).toBe(false);
    if (!result.isInvalid) {
      expect(result.apiKey).toBe("scoped-api-key");
    }
  });

  it("リクエストスコープのAPIキーが空の場合、環境変数にフォールバックせずエラーを返す", () => {
    process.env.LAPRAS_API_KEY = "env-api-key";
    const result = runWithApiKey("", () => validateApiKey());
    expect(result.isInvalid).toBe(true);
  });

  it("リクエストスコープのAPIキーは非同期処理を跨いで維持される", async () => {
    process.env.LAPRAS_API_KEY = undefined;
    const result = await runWithApiKey("scoped-api-key", async () => {
      await new Promise((resolve) => setTimeout(resolve, 0));
      return validateApiKey();
    });
    expect(result.isInvalid).toBe(false);
    if (!result.isInvalid) {
      expect(result.apiKey).toBe("scoped-api-key");
    }
  });
});

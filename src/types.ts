import type { TextContent } from "@modelcontextprotocol/sdk/types.js";
import type { z } from "zod";

/**
 * Zodスキーマから型を抽出するユーティリティ型
 */
export type InferZodParams<T extends Record<string, z.ZodType>> = {
  [K in keyof T]: z.infer<T[K]>;
};

/**
 * ツールの実行結果
 */
export interface MCPToolResult {
  // CallToolResultは追加フィールドを許すpassthrough型なので、同じ形にしておく
  [key: string]: unknown;
  /** モデルに渡るテキスト表現 */
  content: TextContent[];
  /** ビューの描画用データ。MCP Appsではモデルのコンテキストに載らない */
  structuredContent?: Record<string, unknown>;
  /** モデルにもビューの描画にも使わない付随データ */
  _meta?: Record<string, unknown>;
  isError?: boolean;
}

export interface IMCPTool<TParams extends Record<string, z.ZodType> = Record<string, z.ZodType>> {
  /**
   * ツール名
   */
  readonly name: string;

  /**
   * ツールの説明
   */
  readonly description: string;

  /**
   * パラメータの定義
   */
  readonly parameters: TParams;

  /**
   * 結果を表示するMCP AppsビューのURI。
   * 指定するとアプリツールとして登録され、対応ホストがビューを描画する。
   */
  readonly uiResourceUri?: string;

  /**
   * ツールを実行する
   * @param args パラメータ
   * @returns 実行結果
   */
  execute(args: InferZodParams<TParams>): Promise<MCPToolResult>;
}

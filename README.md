# LAPRAS MCP Server

https://lapras.com 公式のMCP Server

[![npm version](https://img.shields.io/npm/v/@lapras-inc/lapras-mcp-server.svg)](https://www.npmjs.com/package/@lapras-inc/lapras-mcp-server)
[![npm downloads](https://img.shields.io/npm/dt/@lapras-inc/lapras-mcp-server.svg)](https://www.npmjs.com/package/@lapras-inc/lapras-mcp-server)
[![Docker Pulls](https://img.shields.io/docker/pulls/laprascom/lapras-mcp-server)](https://hub.docker.com/r/laprascom/lapras-mcp-server)
[![CI Status](https://img.shields.io/github/actions/workflow/status/Showichiro/lapras-mcp-server/ci.yml?branch=main)](https://github.com/Showichiro/lapras-mcp-server/actions)

> [!NOTE]
> これは [lapras-inc/lapras-mcp-server](https://github.com/lapras-inc/lapras-mcp-server) のフォークです。
> 本家のstdio接続に加えて、Cloudflare WorkersにデプロイしてStreamable HTTPで接続する経路を追加しています。
> ツールの実装と挙動は本家と同じです。詳細は [Cloudflare Workers](#cloudflare-workers) を参照してください。


##  Setup

MCP Serverの設定（[Cursor](https://docs.cursor.com/context/model-context-protocol#configuring-mcp-servers)、[Claude Desktop](https://modelcontextprotocol.io/quickstart/user)）を参考に、mcp.jsonまたはclaude_desktop_config.jsonに以下を追記してください。  
LAPRAS_API_KEYは職歴関連のツールを使う場合のみ必要です。https://lapras.com/config/api-key から取得できます。

### Desktop Extension (DXT)

Claude Desktopを使用している場合、Desktop Extension（.dxtファイル）を使って簡単にインストールできます。

1. [リリースページ](https://github.com/lapras-inc/lapras-mcp-server/releases)から最新の`lapras-mcp-server.dxt`をダウンロード
2. Claude Desktopの設定画面を開く
3. ダウンロードした`.dxt`ファイルを設定画面にドラッグ＆ドロップ
4. 必要に応じてLAPRAS_API_KEYを設定（LAPRAS_API_KEYを設定後はMCPの有効・無効の設定をトグルしてください）

### npx

```
{
  "mcpServers": {
    "lapras": {
      "command": "npx",
      "args": [
        "-y",
        "@lapras-inc/lapras-mcp-server"
      ],
      "env": {
        "LAPRAS_API_KEY": "<YOUR_LAPRAS_API_KEY>"
      }
    }
  }
}
```

> [!IMPORTANT]
> Node.jsの環境によってはサーバー接続に失敗する可能性があります。その場合は下記のDocker経由での利用をお試しください。
> また、WSL経由でnpxを実行する場合は、envの環境変数は読み取れません。argsで直接環境変数を指定する必要があります。
> 例: `"args": ["LAPRAS_API_KEY=<YOUR_LAPRAS_API_KEY>", "bash", "-c", "/home/bin/npx @lapras-inc/lapras-mcp-server"]`


### Docker

```
{
  "mcpServers": {
    "lapras": {
      "command": "docker",
      "args": [
        "run",
        "-i",
        "--rm",
        "-e",
        "LAPRAS_API_KEY",
        "laprascom/lapras-mcp-server:v0.4.0"
      ],
      "env": {
        "LAPRAS_API_KEY": "<YOUR_LAPRAS_API_KEY>"
      }
    }
  }
}
```

### Gemini CLI

GoogleのGemini CLIで利用する場合、上記の「**npx**」セクションにあるJSONコードを、お使いの`settings.json`ファイルに追記します。

設定ファイルは通常、OSごとに以下のパスに配置されています。
* **Windows**: `C:\Users\<ユーザー名>\.gemini\`
* **macOS / Linux**: `~/.gemini/`

> [!NOTE]
> `gemini.conf.toml` を使用する場合は、以下のTOML形式で記述することも可能です。
> ```toml
> [mcpServers.lapras]
> command = "npx"
> args = ["-y", "@lapras-inc/lapras-mcp-server"]
> 
> [mcpServers.lapras.env]
> LAPRAS_API_KEY = "<YOUR_LAPRAS_API_KEY>"
> ```


### Cloudflare Workers

このフォークでは、stdioの代わりにCloudflare Workers上のStreamable HTTPエンドポイントとして動かせます。

全ツールが `lapras.com` のHTTP APIを呼ぶだけでリクエストを跨いで保持する状態がないため、Durable Objectを使わないステートレス構成です。リクエストごとにMCPサーバーごと作り捨てます。

#### デプロイ

```
npm install
npx wrangler deploy
```

`wrangler dev` でローカル起動して `http://127.0.0.1:8787/mcp` に繋ぐこともできます。

#### 接続

APIキーは `x-lapras-api-key` ヘッダーで渡します。Worker側には保存されず、そのままLAPRAS APIへ中継されるだけなので、複数人が別々のキーで同じエンドポイントを共有できます。

```
claude mcp add --transport http lapras https://<your-worker>.workers.dev/mcp \
  --header "x-lapras-api-key: <YOUR_LAPRAS_API_KEY>"
```

mcp.jsonに直接書く場合:

```
{
  "mcpServers": {
    "lapras": {
      "type": "http",
      "url": "https://<your-worker>.workers.dev/mcp",
      "headers": {
        "x-lapras-api-key": "<YOUR_LAPRAS_API_KEY>"
      }
    }
  }
}
```

`search_jobs` と `get_job_detail` は公開エンドポイントを叩くためAPIキーなしでも動きます。それ以外のツールはキーがないとエラーを返します。

> [!WARNING]
> Worker Secretに `LAPRAS_API_KEY` を設定すると、ヘッダーが無いリクエストの既定値として使われます。
> この場合はURLを知っている全員がそのアカウントの職歴を更新・削除できるため、
> Cloudflare Accessなどのアクセス制御を必ず前段に置いてください。
> 複数人で共有する場合はSecretを設定せず、各自にヘッダーでキーを渡させる運用を推奨します。


## Interactive UI (MCP Apps)

`search_jobs` の検索結果は、[MCP Apps](https://modelcontextprotocol.io/docs/extensions/apps) に対応したホスト（Claude、Claude Desktop、VS Code GitHub Copilot など）では会話の中に求人一覧のビューとして表示されます。

- 求人カード（企業ロゴ・サムネイル・年収・勤務地・タグ）の一覧表示
- 検索結果内のフリーワード絞り込み
- 並び替えとページ送り（ホスト経由で `search_jobs` を呼び直す）
- 「LAPRASで開く」で求人ページを開く、「この求人について聞く」でAIに詳細を質問する

MCP Appsに未対応のホストではこれまで通りテキストのJSONだけが返るため、動作は変わりません。

ビューはホストのサンドボックスiframeで動作します。画像の読み込み元は `media.scout.lapras.com` のみをCSPで許可しています。

### ビューの開発

ビューのソースは `ui/` にあります。viteで単一HTMLにバンドルし、`src/ui/generated/` にTSモジュールとして埋め込んでからサーバーのビルドに含めます（Cloudflare Workersにはファイルシステムがないため、実行時にHTMLを読み込む方式は使えません）。

```
npm run build:ui       # ビューをビルドして src/ui/generated/ を生成
npm run dev:ui         # ビューの変更を監視してビルド
npm run typecheck:ui   # ビューの型チェック
```

`npm run build`（`npm install` 時の `prepare` からも実行される）が `build:ui` を含むので、通常は個別に実行する必要はありません。

## General notes
> [!WARNING]
> AIがMCPサーバー経由でLAPRASから取得した情報(個人情報等を含む)は、ご利用中のAIモデルに送信され、解釈・処理が行われます。
> 利用されるAIサービスのデータ取扱いポリシー等をご確認の上、個人情報や機密情報の取り扱いにはご留意ください。

## Examples

#### シンプルな求人の検索例

```
フルリモートワーク可能でRustが使えるバックエンドの求人を探してください。年収は800万以上で。
結果はMarkdownの表にまとめてください。
```

#### 自分にあった求人の検索例

```
<自分のキャリアがわかる画像 or URL を貼り付ける> 
これが私の職歴です。私に合いそうな求人を探してください。
```

#### 自分に合った求人の検索例

```
LAPRASで職歴を取得して、私に合いそうな求人を探してください。
```

#### 職歴を更新する例

```
<自分のキャリアがわかる画像 or URL を貼り付ける> 
これが私の職歴です。LARPASの職歴を更新してください。
```

#### LAPRASの職歴を改善する例

```
LAPRASの職歴を取得して、ブラッシュアップするための質問をしてください。
改善後、LAPRASの職歴を更新してください。
```

#### 職務要約を更新する例

```
私のこれまでの職歴を整理し職務要約を作成して、LAPRASに登録してください。
```

#### 今後のキャリアでやりたいことを更新する例

```
私の職歴を取得して、今後のキャリアでやりたいことについて質問してください。
回答をもとに、LAPRASの今後のキャリアでやりたいことを更新してください。
```

https://github.com/user-attachments/assets/9c61470f-f97d-4e6f-97ca-53718c796376

## Tools
###  `search_job` 求人検索
- キーワード、ページ番号、最低年収などのパラメータを使用して求人を検索
- 使用例: `search_job` ツールを呼び出し、特定の条件に合致する求人リストを取得

### `get_job_detail` 求人詳細取得
- 求人IDを指定して特定の求人の詳細情報を取得
- 使用例: `get_job_detail` ツールを呼び出し、特定の求人の詳細情報を取得

### `get_experiences` 職歴一覧取得
- LAPRASに登録されている職歴情報の一覧を取得
- 使用例: `get_experiences` ツールを呼び出し、登録済みの職歴一覧を取得

### `create_experience` 職歴新規追加
- LAPRASに新しい職歴情報を追加
- 使用例: `create_experience` ツールを呼び出し、新しい職歴を登録

### `update_experience` 職歴更新
- LAPRASに登録されている職歴情報を更新
- 使用例: `update_experience` ツールを呼び出し、既存の職歴を更新

### `delete_experience` 職歴削除
- LAPRASに登録されている職歴情報を削除
- 使用例: `delete_experience` ツールを呼び出し、指定した職歴を削除

### `get_job_summary` 職務要約取得
- LAPRASに登録されている職務要約を取得
- 使用例: `get_job_summary` ツールを呼び出し、登録済みの職務要約を取得

### `update_job_summary` 職務要約更新
- LAPRASに職務要約を登録または更新
- 使用例: `update_job_summary` ツールを呼び出し、職務要約を更新

### `get_want_to_do` キャリア志向取得
- LAPRASに登録されている今後のキャリアでやりたいことを取得
- 使用例: `get_want_to_do` ツールを呼び出し、やりたいことを取得

### `update_want_to_do` キャリア志向更新
- LAPRASに今後のキャリアでやりたいことを登録または更新
- 使用例: `update_want_to_do` ツールを呼び出し、やりたいことを更新

### `get_tech_skill` テックスキル取得
- LAPRASに登録されている経験技術・スキル・資格
一覧（スキルID・スキル名・経験年数）を取得
- 使用例: `get_tech_skill` ツールを呼び出し、現在のテックスキルの状況を確認

### `update_tech_skill` テックスキル更新
- 経験技術・スキル・資格と経験年数（実数値）を指定して、LAPRASのテックスキルを更新
- 使用例: `update_tech_skill` ツールを呼び出し、抽出したスキル情報をLAPRASに反映

> [!NOTE]
> 職歴関連のツールを使用するには、LAPRAS_API_KEYの設定が必要です。
> APIキーは https://lapras.com/config/api-key から取得できます。


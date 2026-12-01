---
name: tool-manager-update
description: Tool Manager アーティファクト（ツール台帳）を最新の状態に更新する手順。ユーザーが「更新」「ツール一覧を更新」「新しいアプリを反映」「Tool Manager を更新」などと言ったとき、または Vercel に新しいアプリを公開した・ツールを作ったと言われたときに必ず使う。Vercel のプロジェクトと台帳を突き合わせ、新しいアプリは中身を読んで説明文・主な機能・アイコンを登録する。
---

# Tool Manager の更新手順

ツール台帳は claude.ai のアーティファクトで、データはその共有データベースにあります。
ページのコードは `artifact/tool-manager.html`（このリポジトリ）。通常の「更新」はデータだけを書き換え、ページを再公開する必要はありません。

## 固定情報

- アーティファクト: `https://claude.ai/artifact/3VrLSuni2q16AUuyotXXXw`
- データ: コレクション `tools`、1ツール = 1ドキュメント。Vercel のアプリは **doc_id = Vercel プロジェクト名**
- Vercel チーム: `team_YmObEzbRfDsKeUzU3lg3E75j`
- アイコン変換: `node scripts/icon-to-datauri.cjs <icon-file> <out.png> > <out>.datauri.txt`

### ドキュメントの項目

| 項目 | 内容 |
|---|---|
| `name` | アプリの表示名（`<title>` やヘッダーの名前。なければプロジェクト名） |
| `category` | `"Web App"`（Vercel のアプリ）/ `"Utility"`（PC のローカルツール）など |
| `url` | 本番 URL（`https://…`）。ローカルツールはフォルダのパス |
| `vercelProject` | Vercel プロジェクト名 |
| `githubRepo` | `owner/repo`（分からなければ空） |
| `description` | 1〜2文の説明（下の書き方） |
| `instructions` | `【主要機能】\n・…` の箇条書き3〜6行 |
| `icon` | 128px PNG の data URL（`data:image/png;base64,…`）。なければ空文字 → 頭文字タイルが出る |
| `version` / `history` | 最新バージョン / `[{date, version, changes}]` |
| `pinned` / `hidden` | ★ピン留め / 非表示（データは残る） |
| `updatedAt` | `YYYY-MM-DD`（Vercel の更新日、または編集日） |

## 手順

1. **Vercel の一覧を取る**: `mcp__Vercel__list_projects`（teamId 上記, limit 100）。各プロジェクトの本番ドメインは `mcp__Vercel__list_project_domains`（production: "true"）。
2. **台帳を読む**: `ArtifactData` の `list`（collection `tools`, limit 1000）。各ドキュメントの `version` を控える（書き込みの `if_version` に使う）。
3. **突き合わせる**
   - Vercel にあって台帳にない → **新規**
   - 両方にある → `updatedAt` を Vercel の更新日に合わせる。`description` か `icon` が空なら、新規と同じ調べ方で埋める
   - 台帳にあって Vercel にない（ローカルツール以外）→ **報告だけ**。勝手に非表示・削除しない
   - `hidden: true` のものは、ユーザーが自分で外したので触らない（更新日だけは合わせてよい）
4. **中身を読んで説明を書く**（新規・空欄のもの。件数が多いときはサブエージェントに任せる）
   - `mcp__Vercel__web_fetch_vercel_url` で本番 URL の HTML を読む（`curl` で `*.vercel.app` はネットワークで止められる）
   - 中身が少ない SPA なら、HTML にある JS バンドル（`/assets/index-*.js` など）も読み、画面に出る日本語の文字列から機能を読み取る
   - リポジトリ: `mcp__Vercel__list_deployments`（projectId, target production, limit 1）の `meta.githubOrg` / `meta.githubRepo`
   - **名前だけから推測しない**。読めなかったら説明は空のまま、報告でそう伝える
   - 同じ HTML（ETag が同じ）を返すプロジェクトは同じアプリ。説明に「（○○ と同じアプリです）」と書き、名前の末尾にプロジェクトの識別子を付ける
5. **アイコンを取る**
   - HTML の `<link rel="icon">`・`<link rel="apple-touch-icon">`・manifest の `icons[]` から探す
   - **SVG を優先**: `web_fetch_vercel_url` で SVG の文字列を取り、ファイルに保存して変換スクリプトにかける。`/favicon.svg`・`/icon.svg` も一度だけ試す
   - `web_fetch_vercel_url` は PNG・ICO などのバイナリを壊して返すので使えない。PNG しかなければ GitHub から取る: `mcp__claude-code-remote__add_repo`（access "read"）→ `gh api repos/<owner>/<repo>/contents/public/<path>` の `.content`（base64）をデコードして変換
   - Vite の初期アイコン（`vite.svg`）しかない場合は使わない
   - 変換した 128px の PNG を Read で一度見て、空白でないことを確かめる
   - 取れなければ `icon` は空のまま（頭文字タイルが出る）
6. **書き込む**: `ArtifactData` の `batch`
   - 新規は `set`（`if_version` なし）。既存は `update` に、手順2で控えた `if_version` を付ける
   - アイコンなど大きい値は、ドキュメントごとに JSON ファイルを作って `file_path` で渡す
   - 新規の初期値: `category: "Web App"`, `pinned: false`, `hidden: false`, `history: []`, `version: ""`
   - 版が合わずに失敗したら、そのドキュメントだけ読み直してから書き直す（上書きしない）
7. **報告する**: 新規・更新・Vercel から消えたもの・アイコンが取れなかったものを表にまとめる。推察した説明は「画面の文字列から読み取った（操作はしていない）」と添える

## アーティファクトの「更新」ボタンとの関係

ページのヘッダーにある「更新」ボタンは、この手順の 1〜6 をページの中で実行する（`artifact/tool-manager.html` の `runSync`）。
- 使うもの: 閲覧者の Vercel コネクタ（`list_projects`・`list_project_domains`・`list_deployments`・`web_fetch_vercel_url`）と、閲覧者の Claude（`sample`）
- ボタンでできないこと: PNG しかないアイコンの取得（GitHub に届かないため）。SVG アイコンだけを取る
- ボタンは空欄だけを埋め、ユーザーが書いた説明や `hidden` のツールは書き換えない
- Claude Code で「更新」と言われたときは、この手順どおりに実行する。PNG アイコンも GitHub から取れるので、ボタンで取れなかったアイコンを補える
- 手順やデータの項目を変えたときは、`runSync` も合わせて直して再公開する

## 説明文の書き方

- です・ます調。`description` は「〜するためのWebアプリです。〜できます。」の1〜2文
- `instructions` は `【主要機能】` の後に `・` で始まる3〜6行。実際に画面で見た機能だけを書く
- 例: 「境界標・基準点・現況写真を整理して、A4の写真台帳（PDF）を作るためのWebアプリです。現場で撮影しながら点名ごとに写真を記録し、撮影順の連番ZIPも出力できます。」

## ローカルツール（Vercel 以外）

ユーザーに名前・フォルダのパス・GitHub リポジトリを聞き、`category: "Utility"`、doc_id は英小文字のスラッグ（例 `sitesorter`）で `set` する。GitHub リポジトリがあれば README から説明と機能を書き、アイコンは手順5の GitHub 経路で探す。

## ページそのものを直すとき

`artifact/tool-manager.html` を編集し、Artifact ツールで `url` に上記 URL を渡して再公開する（別の会話からは先に `action: "read"`）。`capabilities` は省略すれば引き継がれる。

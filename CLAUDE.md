# tool-manager

自作ツールの台帳。2つの形がある。

- `src/` … React + Vite の Web アプリ（Vercel: tool-manager-khaki.vercel.app）。データは `public/tools.json` と localStorage。
- `artifact/tool-manager.html` … claude.ai のアーティファクト版（https://claude.ai/artifact/3VrLSuni2q16AUuyotXXXw）。データはアーティファクトの共有データベース（コレクション `tools`）。Claude デスクトップアプリからデスクトップアプリとしてインストールできる。

## 「更新」と言われたら

`.claude/skills/tool-manager-update/SKILL.md` の手順に従う（Vercel のプロジェクトと台帳を突き合わせ、新しいアプリは中身を読んで説明文・主な機能・アイコンを登録する）。

## 書き方

- ユーザーへの返答と台帳の文章は日本語（です・ます調）。
- アイコンは `scripts/icon-to-datauri.cjs` で 128px PNG の data URL にしてから保存する。

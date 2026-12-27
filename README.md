# データベース設計スタジオ

**図を配置・接続するだけで、SQLを生成。**

コードを覚える前でも、テーブルとカラムを選びながらデータベースの設計ができます。

[▶ ブラウザで今すぐ試す](https://unify-bot.github.io/database-design-studio/)

![操作の流れを示す図](flow.svg)

## 使い方

1. テーブルを追加し、上部をドラッグして図に配置します。
2. テーブル名・カラム名・型・主キー・一意制約・NULL・既定値・自動採番などを設定します。
3. 「関係を追加」で参照するカラムと参照先を選ぶと、線でつながります。
4. PostgreSQL、MySQL、SQLiteから選択して、SQLをコピーまたは保存します。

設計は端末に自動保存され、JSON形式でも保存・読み込みできます。データベースへの接続やSQLの実行は行いません。

| 対応するデータベース | 生成するSQL |
| --- | --- |
| PostgreSQL 10以降 | CREATE TABLE・索引・外部キー・IDENTITY |
| MySQL 8.0以降（InnoDB） | CREATE TABLE・索引・外部キー・AUTO_INCREMENT |
| SQLite 3 | CREATE TABLE・索引・外部キー・AUTOINCREMENT |

## 検証・制限

- 複合主キーと単一カラムの外部キーに対応。複合外部キーや任意のSQL式・既存DB移行は対象外です。
- 型は共通の9種類。短い文字列は255文字、小数は精度12・小数部2桁を目安とし、SQLiteでは型の強制はされません。
- MySQLの長文型索引、危険または不正な既定値、型不一致の関係は生成を止めます。テーブル30件、各カラム40件、外部キー100件まで。
- PostgreSQL・MySQLは空のデータベースに向けた構文検証を行います。実DBエンジンでの実行は未検証です。SQLiteはメモリ上の隔離DBで実行検証済みです。
- SQLは新規作成用です。利用前に対象バージョン・設計・バックアップ方針を確認してください。実DBの状態は取得しません。

```sh
node --test test.js
python test-sqlite.py
```

依存ライブラリ不要（テストにはNode.js 20以上、Python 3.9以上）。ローカルで利用する場合はZIPを展開し `index.html` を開いてください。

参考：[PostgreSQLの自動採番](https://www.postgresql.org/docs/current/ddl-identity-columns.html)・[MySQLのテーブル作成](https://dev.mysql.com/doc/refman/8.4/en/create-table.html)・[SQLiteの外部キー](https://www.sqlite.org/foreignkeys.html)

[MITライセンス](LICENSE)

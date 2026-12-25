/** 文档模块的表结构：文档与标签各一张表，实体整行存 JSON（ADR 0007）。 */
export const DOCS_DDL = `
  CREATE TABLE documents (id TEXT PRIMARY KEY, data TEXT NOT NULL);
  CREATE TABLE tags (id TEXT PRIMARY KEY, data TEXT NOT NULL);
`

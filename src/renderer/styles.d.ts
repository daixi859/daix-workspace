/**
 * 模块包导出的样式入口只提供副作用（往 tokens.component 层里加变量）。
 * Vite 会把它打进 CSS bundle；TypeScript 6 对无类型的副作用 import 报 TS2882，
 * 这里显式声明（ADR 0012）。新增模块若也导出 "./styles"，在这里补一行。
 */
declare module '@workbench/module-community/styles'
declare module '@workbench/module-2dgd/styles'

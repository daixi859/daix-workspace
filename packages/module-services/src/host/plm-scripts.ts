/** 前端 package.json 脚本表与服务实例的对应关系：纯规则，便于 node --test 直接跑。 */

/**
 * 前端服务的编译命令：优先同名模块脚本 build:<服务名>（build-module.js 按脚本名挑模块），
 * 没有就编整个项目的 build；两者都没有则没有编译按钮。
 */
export function frontendBuildCmd(
  scripts: Record<string, unknown>,
  name: string,
): string | undefined {
  if (typeof scripts['build:' + name] === 'string') return 'npm run build:' + name
  return typeof scripts['build'] === 'string' ? 'npm run build' : undefined
}

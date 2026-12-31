import assert from 'node:assert/strict'
import { describe, test } from 'node:test'
import type { PlmVersion, Service } from '@workbench/contracts/types'
import { parseNetstat, parseTasklist, portOwners } from '../src/host/ports.ts'

// 真实 netstat -ano 的片段（中文系统的表头 + 混合状态与协议）
const NETSTAT = [
  '',
  '活动连接',
  '',
  '  协议  本地地址          外部地址        状态           PID',
  '  TCP    0.0.0.0:135            0.0.0.0:0              LISTENING       1152',
  '  TCP    0.0.0.0:8080           0.0.0.0:0              LISTENING       4321',
  '  TCP    [::]:8080              [::]:0                 LISTENING       4321',
  '  TCP    127.0.0.1:5173         127.0.0.1:52344        ESTABLISHED     9001',
  '  UDP    0.0.0.0:500            *:*                                    7344',
].join('\r\n')

function svc(version: PlmVersion, project: string, name: string, port: string): Service {
  return {
    version,
    name,
    port,
    project,
    key: name,
    cmd: '',
    projectPath: '/plm/' + project,
    serviceKey: '/plm/' + project + ':' + name,
    selected: false,
    isDuplicate: false,
  }
}

describe('监听端口解析', () => {
  test('只留 LISTENING 的 TCP 行，IPv6 双栈按端口 + 进程去重', () => {
    assert.deepEqual(parseNetstat(NETSTAT), [
      { port: 135, pid: 1152 },
      { port: 8080, pid: 4321 },
    ])
  })

  test('空输出不抛，得到空列表', () => {
    assert.deepEqual(parseNetstat(''), [])
  })
})

describe('进程名解析', () => {
  test('tasklist 的 CSV 按 PID 取进程名', () => {
    const csv = [
      '"node.exe","4321","Console","1","120,000 K"',
      '"System","4","Services","0","140 K"',
    ].join('\r\n')

    assert.deepEqual(
      [...parseTasklist(csv)],
      [
        [4321, 'node.exe'],
        [4, 'System'],
      ],
    )
  })
})

describe('服务端口归属', () => {
  test('端口转成数字键，同端口被多个版本声明时合并成一条', () => {
    const owners = portOwners([
      svc('v20', 'plm-web', 'web', '8081'),
      svc('v11', 'plm-legacy', 'legacy', '8081'),
      svc('v20-backend', 'v20 后端', 'pdm', '8083'),
    ])

    assert.equal(owners.get(8081), 'v20 · plm-web · web、v11 · plm-legacy · legacy')
    assert.equal(owners.get(8083), 'v20 后端 · v20 后端 · pdm')
  })

  test('没有端口（空串、0、非数字）的服务不进表', () => {
    const owners = portOwners([
      svc('v20', 'plm-web', 'no-port', ''),
      svc('v20', 'plm-web', 'zero', '0'),
      svc('v20', 'plm-web', 'text', 'abc'),
    ])

    assert.equal(owners.size, 0)
  })
})

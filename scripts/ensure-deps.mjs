// 从 GitHub 下载（或 clone）的仓库不含 node_modules，这里让 npm run dev / build
// 在缺依赖时先自动装一次，装好之后这条命令会立刻返回，不产生额外开销。
import { existsSync } from 'node:fs'
import { execSync } from 'node:child_process'

const missing = ['vite', 'three'].filter(name => !existsSync(`node_modules/${name}/package.json`))
if (!missing.length) process.exit(0)

console.log(`检测到还没有安装依赖（${missing.join('、')}），正在自动安装，只需联网一次...`)
try {
  execSync(existsSync('package-lock.json') ? 'npm ci --no-audit --no-fund' : 'npm install --no-audit --no-fund', { stdio: 'inherit' })
} catch {
  console.error('依赖安装失败，请检查网络后重新运行，或双击 start.bat 启动。')
  process.exit(1)
}

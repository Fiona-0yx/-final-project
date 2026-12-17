import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

// 单个 HTML 同时用于桌面窗口和无 WebView2 时的离线浏览器后备模式。
const read = path => readFileSync(path,'utf8')
const desktop = process.argv.includes('--desktop')
const [bundle] = await build({
  configFile:false,
  build:{
    write:false, target:'es2020', minify:'esbuild',
    lib:{entry:'src/main.js',formats:['iife'],name:'Sandline'},
  },
})
const chunks = bundle.output.filter(f=>f.type==='chunk')
if (chunks.length!==1 || bundle.output.length!==1) throw Error('Expected a single game script')
const notices = [
  'Three.js',read('node_modules/three/LICENSE'),
  ...(desktop ? ['Microsoft WebView2 SDK',read('.qa/windows/LICENSE.txt'),read('.qa/windows/NOTICE.txt')] : []),
].join('\n').replaceAll('&','&amp;').replaceAll('<','&lt;')
const inline = chunks[0].code.replace(/<\/script/gi,'<\\/script')
const html = read('index.html')
  .replace(/<script data-offline>.*?<\/script>/s,'')
  .replace('<link rel="stylesheet" href="/src/style.css" />',()=>'<style>'+read('src/style.css')+'</style>')
  .replace('<script type="module" src="/src/main.js"></script>',()=>`
  <details id="licenses" hidden style="text-align:left;font-size:13px;color:#cfd7e4">
    <summary style="cursor:pointer">第三方许可</summary>
    <pre style="padding:12px;background:#141a2a;max-height:25vh;overflow:auto;white-space:pre-wrap;overflow-wrap:anywhere;user-select:text">${notices}</pre>
  </details>
  <script>
    try {
      ${inline}
      const credits = document.getElementById('licenses')
      document.getElementById('help').addEventListener('click',()=>{
        credits.hidden = false
        credits.open = false
        document.getElementById('content').append(credits)
      })
    } catch(error) {
      console.error(error)
      document.body.textContent = '游戏启动失败。请检查电脑是否支持 WebGL 2，并更新显卡驱动或 WebView2。'
      document.body.style.cssText = 'background:#202a3b;padding:48px;line-height:2'
    }
  </script>`)
if (html.includes('data-offline') || html.includes('src="/src/') || html.includes('href="/src/') || !html.includes(inline)) {
  throw Error('Incomplete offline bundle')
}
writeFileSync(desktop ? '.qa/windows/game.html' : 'dist/Sandline.html',html)

import { config as C } from './config.js'
import { chapterSize, remaining } from './levels.js'
import { phaseOf } from './boss.js'

export const byId = id => document.getElementById(id)
const set = (id,text) => {
  const node = byId(id)
  if (node.textContent !== String(text)) node.textContent = text
}
const segments = Array.from({length:C.view.healthSegments}, () =>
  byId('bar').appendChild(document.createElement('i')))
set('max','/ '+C.player.health)

export function hud(g) {
  const p = g.player
  const endless = g.mode === 'endless'
  set('hp',p.health)
  segments.forEach((el,i)=>el.style.setProperty('--fill',
    Math.min(1,Math.max(0,segments.length*p.health/C.player.health-i))*100+'%'))
  set('score',String(g.score).padStart(C.view.scoreDigits,'0'))
  set('stock',p.ammo)
  for (const kind of ['normal','he']) byId(kind).classList.toggle('active',kind===p.weapon)
  byId('damage').style.opacity = g.over ? 0 : Math.max(0,1-(C.player.immunity-p.immune)/C.view.flashTime)
  const map = C.mapNames[g.map]
  set('mission',endless ? '无尽模式  /  '+map+'  ·  难度 '+(g.stage+1) : '第 '+g.level+' 关  /  '+map)
  set('objective',endless ? '补给 '+Math.ceil(g.supplyIn)+'s  ·  距换图 '+((g.stage+1)*C.endless.threshold-g.score)+' 分'
    : '剩余敌人  '+remaining(g))
  const boss = g.enemies.find(e=>e.type==='boss')
  byId('boss').hidden = !boss
  if (boss) {
    const hp = C.units.boss.health
    set('boss-hp',boss.hp+' / '+hp)
    set('phase',boss.attack ? C.boss[boss.attack.kind].label : ['第一阶段','第二阶段','狂暴阶段'][phaseOf(boss)])
    byId('boss-bar').style.width = (boss.hp/hp*100)+'%'
  }
  set('notice',!g.started ? '移动或射击，开始战斗' : g.noticeTime>0 ? g.notice : '')
}

export function closeDialog() {
  byId('overlay').hidden = true
  byId('home').inert = byId('hud').inert = false
}

export function dialog(title,content,actions,type='') {
  byId('overlay').hidden = false
  byId('home').inert = byId('hud').inert = true
  byId('overlay').className = type
  set('title',title)
  byId('content').innerHTML = content
  byId('actions').replaceChildren()
  actions.forEach(([label,handler],idx)=>{
    const btn = document.createElement('button')
    btn.textContent = label
    btn.className = idx===0 ? 'gold' : 'muted'
    btn.onclick = handler
    byId('actions').append(btn)
  })
  byId('actions').firstChild.focus({preventScroll:true})
}

export function selectLevel(cleared,select,back) {
  const rows = C.maps.map((name,chapter)=>{
    const cells = Array.from({length:chapterSize},(_,i)=>{
      const n = chapter*chapterSize+i+1
      const done = cleared.has(n)
      const status = done ? '已通关' : '可挑战'
      return '<button data-level="'+n+'" aria-label="第 '+n+' 关，'+status+'" class="'+
        (done ? 'cleared' : 'gold')+'">'+String(n).padStart(2,'0')+(done ? ' ✓' : '')+'</button>'
    })
    return '<div class="chapter '+name+'"><strong>'+C.mapNames[name]+'</strong>'+cells.join('')+'</div>'
  })
  dialog('选择关卡',rows.join('')+'<p>已通关 '+cleared.size+' / '+C.levels.length+'　·　可自由选择任意关卡</p>',[['返回主菜单',back]],'levels')
  for (const button of document.querySelectorAll('[data-level]')) {
    button.onclick = ()=>select(Number(button.dataset.level))
  }
  const grid = byId('content')
  const first = grid.querySelector('[data-level]:not(.cleared)') ?? grid.querySelector('[data-level]')
  first.focus()
}

export function help(back) {
  dialog('玩法说明',`
    <p><b>移动与射击</b>　WASD 移动，鼠标瞄准，按住左键连射。Esc 暂停。</p>
    <p><b>弹药</b>　Q 切换，1 选普通弹，2 选高爆弹。普通弹无限，高爆弹有 30 发，能炸伤周围敌人。</p>
    <p><b>无尽模式</b>　每 3000 分切换地图，敌人会越来越强。每 30 秒补给 10 发高爆弹。</p>
    <p><b>闯关模式</b>　15 关均可自由选择，每关补满生命和弹药。消灭全部敌人即可通关，第 15 关有 Boss。</p>
    <p><b>战斗提示</b>　橙色侦察兵速度快，紫色重型兵的炮弹也能击伤其他敌人。看到红色预警及时躲避。</p>
  `,[['返回主菜单',back]],'help')
}

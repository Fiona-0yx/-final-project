# 沙地突围 · Sandline

一款用 Three.js 和 Vite 开发的俯视角生存射击游戏。驾驶蓝色小坦克，在沙地上躲开从四面八方追来的红色机器人，尽可能长地存活并争取高分。

![游戏实机截图，蓝色坦克位于沙地中央，红色机器人从四周靠近](docs/gameplay.png)

## Windows 一键启动

1. 在 GitHub 仓库页面点击绿色的 **Code** 按钮，选择 **Download ZIP**。
2. 右键点击下载的 ZIP 文件，选择 **全部解压**。打开解压后的文件夹，找到与 `README.md` 同级的 **[start.bat](start.bat)**。
3. 双击 **start.bat**，等待浏览器自动打开游戏。第一次移动或射击后，机器人开始追击。

**首次启动需要联网。** 脚本会优先使用电脑上兼容的 Node.js 和 npm。若缺少可用版本，它会从 [Node.js 官网](https://nodejs.org/dist/v24.24.0/) 下载便携版，校验 SHA-256 后解压到项目的 `.runtime/` 目录。随后从 npm 安装 Three.js、Vite 等依赖。无需管理员权限，支持 Windows 10/11 的 x64 和 ARM64 系统。

**玩游戏时请保留命令行窗口。** 如果浏览器没有自动打开，复制窗口里 `Local` 后面的地址到浏览器。服务仅在本机运行，关闭命令行窗口即可停止。下次仍然双击 `start.bat`，依赖完整且锁文件未变时会跳过安装。

请使用支持 WebGL 2 的桌面浏览器和键鼠。不要在压缩包里直接运行脚本，也不要双击 `index.html` 启动游戏。

> 如果双击后窗口刷出一堆 `'xxx' 不是内部或外部命令`、`|| was unexpected at this time`，说明 `start.bat` 被存成了 Unix 换行（LF），cmd 无法解析。重新下载最新的 ZIP 即可——仓库里的 [.gitattributes](.gitattributes) 已经把 `*.bat` 固定为 CRLF。已经下载的旧文件也可以这样修：用 VS Code 打开 `start.bat`，右下角把 `LF` 点成 `CRLF` 后保存。

## 手动运行（可选）

适用于 macOS、Linux 或希望手动启动的 Windows 用户。请安装 Node.js 20.19 以上的 20.x 版本，或 22.12 及以上版本。

在项目根目录打开终端，执行以下命令。

```bash
npm run dev
```

从 GitHub 下载或 clone 下来的仓库不含 `node_modules`，所以首次运行会自动安装 Three.js 和 Vite（等价于先执行 `npm ci`），装好后每次启动都会直接跳过这一步。打开终端中 Vite 输出的 `Local` 地址。

## 操作与规则

| 操作 | 按键 |
| --- | --- |
| 移动 | W 上、A 左、S 下、D 右，可组合斜向移动 |
| 瞄准 | 移动鼠标，坦克朝向光标 |
| 射击 | 点击鼠标左键，按住可连续射击 |
| 重开 | 生命值归零后点击「重新开始」 |

每局初始生命值为 **100**。碰到机器人会损失 **10** 点生命值，随后有 **0.75 秒**的无敌时间。每击毁一个机器人得 **100 分**。岩石会挡住坦克和机器人，贴着石头边缘走可以顺势滑过去；仙人掌和草丛只是装饰，可以直接穿过。

## 实现与配置

正交相机以固定的斜俯视角跟随玩家平移。角色只在 XZ 平面移动，玩家、敌人和子弹都用平面圆形判定碰撞。装饰石头同样用圆判定体积：它们按 40×40 的图块无限重复，碰撞检测对每块石头取离角色最近的那一份副本，所以跨越图块边界时障碍物不会突然出现或消失。岩石之间互相重叠，被挤进凹缝时只会停下来，不会来回抖动。敌人的生成位置根据当前窗口的可见范围计算，确保它们从画面外进入。场景和角色均由基础几何体搭建。

游戏数值集中在 [src/config.js](src/config.js)。例如，调低 `enemy.interval` 会缩短敌人生成间隔，调高 `player.speed` 会加快移动速度，改 `obstacle.minRadius` 可以决定多小的石头才阻挡移动。时间单位为秒，距离单位为 Three.js 世界单位。

| 文件 | 职责 |
| --- | --- |
| [src/main.js](src/main.js) | 游戏循环、血量和分数显示、重新开始 |
| [src/input.js](src/input.js) | 键鼠输入、光标位置到地面坐标的换算 |
| [src/game.js](src/game.js) | 移动、追击、碰撞、伤害与计分 |
| [src/renderer.js](src/renderer.js) | 相机、光照、阴影与画面渲染 |
| [src/models.js](src/models.js) | 坦克和机器人的几何模型 |
| [src/scenery.js](src/scenery.js) | 装饰物的布局数据，渲染与石头碰撞共用 |
| [src/terrain.js](src/terrain.js) | 沙地纹理、地面标记与装饰物 |
| [scripts/ensure-deps.mjs](scripts/ensure-deps.mjs) | `npm run dev` / `build` 前自动补装依赖 |
| [test/game.test.js](test/game.test.js) | 游戏逻辑与碰撞边界测试 |

## 测试与构建

| 命令 | 用途 |
| --- | --- |
| `npm test` | 运行游戏逻辑测试 |
| `npm run build` | 构建生产版本，输出到 `dist/` |
| `npm run preview` | 在本地预览已构建的生产版本 |

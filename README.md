# 橡果卫队 · ACORN GUARD

用 Three.js 搭建的原创 3D 塔防游戏。四位林间卫士要在三座浮岛上守住城堡，挡下最后一波的荆棘之王。

[下载单文件游戏](https://github.com/y2ek/AcornGuard/raw/refs/heads/main/AcornGuard.html) · [下载宣传片](https://github.com/y2ek/AcornGuard/raw/refs/heads/main/AcornGuard-Trailer.mp4) · [查看卫队图鉴](media/guide.jpg)

![橡果卫队主菜单](media/main.jpg)

## 直接开始

下载后，双击 **AcornGuard.html** 即可离线游玩，推荐在启用硬件加速的 Chrome 或 Edge 中横屏打开。模型、场景、图标和声音都已内置，界面使用系统中文字体。游玩时无需安装 Node.js 或启动服务器。

在主菜单点击「开始冒险」后可以自由选择三关。每关有 12 点生命和 300 枚初始金币。先点击圆形地基上的加号选塔，再点击「开始迎战」。初次可以在第一道弯内侧放浣熊炮台，在附近建赤狐箭楼，留 100 枚金币给霜兔法塔。

| 关卡 | 波数 | 布防提示 |
| --- | --- | --- |
| 风铃溪谷 | 4 | 转弯处能让防御塔多打几次，别忘了后续波次有飞行怪物。 |
| 枫糖隘口 | 5 | 用兵营把野猪拦在炮火范围内，箭楼优先盯防夜翼蝠。 |
| 霜月之巅 | 6 | 第一波就要能对空。末波留意首领，陨石要稍微预判落点。 |

![风铃溪谷的建塔界面](media/build.jpg)

点击已建造的塔可以升到三级或回收部分金币。提前迎战会奖励金币，也会让不同波次的敌人同时出现在路上。陨石可攻击地面及空中目标，冷却 24 秒。每关满血通关获三星，保留至少 6 点生命获两星。最高星级和声音设置会保存在当前浏览器的本地存储中，切换浏览器或移动离线文件后存档可能不共享。

| 操作 | 作用 |
| --- | --- |
| 鼠标左键或触屏点按 | 选地基、建塔、升级、施放技能 |
| 滚轮、右键或中键拖动 | 缩放和移动镜头，点「全景」复位 |
| 1 / 2 / 3 / 4 | 选中地基后建箭楼、法塔、炮台、兵营 |
| U | 升级当前防御塔 |
| 空格 / F | 迎战下一波 / 选中陨石 |
| S / P / M | 切换 1×、2× / 暂停 / 静音 |
| Esc / 右键 | 退出面板或暂停 / 取消选择 |

## 宣传片

**AcornGuard-Trailer.mp4** 为 32 秒的 1080p、60 帧宣传片，含原创配乐与战斗音效。建塔和瞄准镜头保留游戏界面。特写使用游戏内的模型、路径和战斗系统，以脚本设置初始阵型、敌人位置、剩余血量、镜头和播放速度。宣传片由多个片段剪接而成。[查看分镜预览](media/trailer-sheet.jpg)。

宣传片随仓库一起提供。如果只想玩游戏，下载上方的单文件游戏即可，无需下载视频和源代码。

## 本地开发

在项目根目录使用 Node.js 22 或 24，先运行 `npm ci`。依赖版本由 package-lock.json 锁定。

| 命令 | 作用 |
| --- | --- |
| `npm run build` | 把 src/main.js 和 src/shell.html 打包成独立的 AcornGuard.html |
| `npm test` | 验证经济、拦截、空中单位、升级、通关与失败条件 |
| `npm run test:browser` | 在安装了 Chrome 的电脑上测试打包后的离线文件及完整通关流程 |
| `node tools/quick.cjs` | 用 Chrome 生成各界面的检查截图，写入已忽略的 media/checks 目录 |
| `node tools/record.cjs --preview` | 低帧率预览宣传片剪辑 |
| `npm run video` | 重新打包并逐帧渲染正式宣传片，需要 Chrome 和 FFmpeg |
| `python tools/score.py` | 重新合成配乐，需要 Python 和 NumPy，项目内已附合成好的 media/score.wav |

游戏逻辑可在 src/sim.js 调整数值和波次，src/levels.js 定义路径与塔位。src/world.js、models.js、stage.js、sky.js 和 view.js 负责场景、角色、光照及镜头。src/effects.js、audio.js 处理特效与声音。src/paint.js 和 ui.js 绘制标题和菜单。宣传片脚本在 src/trailer.js。

Three.js r170 的 MIT 许可见 THREE-LICENSE.txt。

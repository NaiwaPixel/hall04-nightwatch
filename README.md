# 四号馆 · 闭馆之后

**[在线试玩](https://naiwapixel.github.io/hall04-nightwatch/)**　·　[Windows 64 位](https://github.com/NaiwaPixel/hall04-nightwatch/releases/download/v0.3.0/Hall04-Windows-x64.zip)　·　[离线网页版](https://github.com/NaiwaPixel/hall04-nightwatch/releases/download/v0.3.0/Hall04-Web.zip)　·　[版本记录](https://github.com/NaiwaPixel/hall04-nightwatch/releases)

[![四号馆闭馆之后，封面上的奶蛙随光标转头](art/cover.jpg)](https://naiwapixel.github.io/hall04-nightwatch/)

闭馆前，最后一件展品还在中央展厅。值班室的窗外隔着一道防火卷帘。你只能调出监控，看看奶蛙还在不在原处。

NaiwaPixel 出品的第一人称 3D 守夜游戏。三个夜班，七路监控，一块备用电池。守到早上 06:00 就能交班。

## 开始值班

- **网页**　用支持 WebGL 2 的浏览器打开[试玩页](https://naiwapixel.github.io/hall04-nightwatch/)。首次载入约 15 MB，手机建议横屏。
- **离线**　完整解压 Windows 包后运行 `Hall04.exe`，或解压网页包后打开 `index.html`。Windows 版使用系统中的 Edge WebView2 运行时。
- **声音**　耳机有助于辨别声音方向。游戏含突发近景与音效，可在「值班守则」中减弱。交班记录和偏好保存在本机。

| 操作 | 键盘和鼠标 |
| --- | --- |
| 查看两侧 | 拖动画面或将光标移到屏幕边缘，S 回正 |
| 收放监控 | 空格或点击桌上的屏幕 |
| 切换机位 | 数字 1–7、左右方向键或点击平面图 |
| 检查门口 | 按住 A 照西门，按住 D 照东门 |
| 操作卷闸 | Q 控制西闸，E 控制东闸 |
| 操作设备 | 机位 01 按 R 鸣钟，机位 07 按 R 复位电路 |
| 暂停、静音、全屏 | Esc 或 P、M、F |

## 从源码运行

使用 Node.js 24，在仓库根目录执行以下命令。

```sh
npm ci
npm run build
npm test
```

构建完成后，用浏览器打开 `dist/Hall04.html`。已编译的试玩版也可直接从 `docs/index.html` 打开。

| 目录 | 内容 |
| --- | --- |
| [src](src) | 三维场景、角色动画、监控切换、声音、巡逻与供电逻辑 |
| [assets](assets) | 带骨骼的奶蛙 GLB 模型及场景素材 |
| [art](art) | 封面实机截图、值班室概念参考与生成提示词 |
| [tests](tests) | 夜班规则、模型与闸门间距、视线、机位和触屏布局测试 |
| [packaging](packaging/BUILD.md) | Windows 启动器、打包脚本与发行说明 |

运行 `node tests/clearance.js` 检查角色动作与闸门间距。运行 `npm run check:browser` 检查浏览器内的完整流程，需要本机装有 Chrome。可通过环境变量 `CHROME_BIN` 指定可执行文件。

GitHub Pages 从 `main` 分支的 `docs/` 发布。更新试玩版时运行 `npm run pages`，检查生成的页面，再将 `docs/` 与源码一起提交。

## 许可

NaiwaPixel 的原创代码、模型、美术、声音和其他原创资源统一采用 [GNU GPL 第 3 版](LICENSE)（`GPL-3.0-only`）。第三方组件保留各自的许可，详见[项目声明](NOTICE.txt)与 [Three.js 许可](THREE-LICENSE.txt)。

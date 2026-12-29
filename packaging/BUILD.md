# 四号馆发行包

Windows 版通过 WinForms 与 WebView2 装载随包提供的游戏。固定的虚拟域名只映射到本机 Game 目录，窗口版记录保存在本机用户目录的 NaiwaPixel/Hall04/WebView2 下。运行时无需开发环境。

## 从源码构建

在工程根目录使用 Node.js 24、Python 3 和 Windows PowerShell。Windows 打包使用 .NET Framework 4.6.2 或更新版的 64 位编译器，以及 Microsoft.Web.WebView2 NuGet SDK 1.0.3719.77。脚本默认查找用户 NuGet 缓存，可用参数 `-WebViewSDK` 指定已解压的 SDK 路径。

```powershell
npm ci
npm run pages
npm run models
npm test
npm run check:browser
npm run check:campaign
npm run check:models
npm run check:balance
node tests/clearance.js
.\packaging\windows.ps1
python .\packaging\release.py
```

`dist/Hall04-Windows-x64.zip` 是完整 Windows 包。请保留子目录和依赖许可。解压到普通目录后双击 Hall04.exe。启动器的 `--self-test` 参数使用临时测试配置，检查 WebGL、三只同场、机位切换、三夜旧档迁移以及第四夜的 04、06 联锁。退出码 0 表示通过。

`dist/Hall04-Web.zip` 包含根目录的 index.html、操作说明、许可证与项目声明。解压后可以双击 index.html 离线试玩。

`dist/Hall04-Models.zip` 包含三个独立 GLB、断网可用的模型查看器、奶鼠造型对照页、奶鼠设计图与双角色概念图。打包前运行 `npm run models`，再运行 `npm run check:models` 核对模型与设计图，生成预览和眼部特写。

`dist/Hall04-Source.zip` 包含可编辑的游戏源文件、素材、自动化检查和打包脚本。解压源码包后，先用 npm 构建 dist/Hall04.html。

发布时核对 `dist/SHA256SUMS.txt` 中四个压缩包的 SHA-256。网页、Windows 和 Pages 使用同一份 HTML。浏览器测试需要 Chrome，必要时将 `CHROME_BIN` 设为本机可执行文件。

# 四号馆发行包

Windows 版通过 WinForms 与 WebView2 装载随包提供的游戏。固定的虚拟域名只映射到本机 Game 目录，窗口版记录保存在本机用户目录的 NaiwaPixel/Hall04/WebView2 下。运行时无需开发环境。

## 从源码构建

在工程根目录使用 Node.js 24、Python 3 和 Windows PowerShell。Windows 打包使用 .NET Framework 4.6.2 或更新版的 64 位编译器，以及 Microsoft.Web.WebView2 NuGet SDK 1.0.3719.77。脚本默认查找用户 NuGet 缓存，可用参数 `-WebViewSDK` 指定已解压的 SDK 路径。

```powershell
npm ci
npm run build
npm test
.\packaging\windows.ps1
python .\packaging\release.py
```

`dist/Hall04-Windows-x64.zip` 是完整 Windows 试玩包。请保留子目录和依赖许可。解压到普通目录后双击 Hall04.exe。启动器的 `--self-test` 参数在独立测试配置下检查 WebGL、进入夜班和切换机位，退出码 0 表示通过。

`dist/Hall04-Web.zip` 包含根目录的 index.html、许可证与项目说明。解压后可以双击 index.html 离线试玩。

`dist/Hall04-Source.zip` 包含可编辑的游戏源文件、素材、自动化检查和打包脚本。解压源码包后，先用 npm 构建 dist/Hall04.html。

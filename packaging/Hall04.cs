using System;
using System.IO;
using System.Windows.Forms;
using System.Drawing;
using System.Reflection;
using System.Threading.Tasks;
using Microsoft.Web.WebView2.Core;
using Microsoft.Web.WebView2.WinForms;

[assembly: AssemblyTitle("四号馆 · 闭馆之后")]
[assembly: AssemblyCompany("NaiwaPixel")]
[assembly: AssemblyProduct("Hall 04 · After Hours")]
[assembly: AssemblyVersion("0.3.0.0")]
[assembly: AssemblyFileVersion("0.3.0.0")]

internal static class Entry {
    [STAThread]
    public static int Main(string[] args) {
        bool check = args.Length == 1 && args[0] == "--self-test";
        Application.EnableVisualStyles();
        Application.SetCompatibleTextRenderingDefault(false);
        try {
            using (var form = new GameWindow(check)) {
                Application.Run(form);
                return form.ExitCode;
            }
        } catch (Exception e) {
            if (check) Console.Error.WriteLine(e.ToString());
            else MessageBox.Show("未能加载游戏组件。请先完整解压，或用浏览器打开 Game 文件夹中的 Hall04.html。",
                                 "四号馆 · 闭馆之后", MessageBoxButtons.OK, MessageBoxIcon.Information);
            return 1;
        }
    }
}

internal sealed class GameWindow : Form {
    const string Host = "hall04.naiwapixel.example";
    readonly bool check;
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly WebView2 web = new WebView2();
    bool full;
    Rectangle saved;
    FormWindowState former;
    public int ExitCode { get; private set; }

    public GameWindow(bool selfTest) {
        check = selfTest;
        ExitCode = check ? 2 : 0;
        Text = "四号馆 · 闭馆之后    |    NaiwaPixel";
        BackColor = Color.FromArgb(8,14,12);
        Icon = Icon.ExtractAssociatedIcon(Application.ExecutablePath);
        StartPosition = FormStartPosition.CenterScreen;
        var area = Screen.FromPoint(Cursor.Position).WorkingArea;
        int width = Math.Min(1600, Math.Min((int)(area.Width*.9), (int)(area.Height*1.48)));
        ClientSize = check ? new Size(960,540) : new Size(width,width*9/16);
        MinimumSize = new Size(640,400);
        if (check) { Opacity = 0; ShowInTaskbar = false; }
        web.DefaultBackgroundColor = BackColor;
        web.Dock = DockStyle.Fill;
        Controls.Add(web);
        Shown += Boot;
    }

    void FullScreen(bool value) {
        if (full == value) return;
        full = value;
        if (full) {
            var target = Screen.FromControl(this).Bounds;
            former = WindowState;
            saved = former == FormWindowState.Normal ? Bounds : RestoreBounds;
            WindowState = FormWindowState.Normal;
            FormBorderStyle = FormBorderStyle.None;
            Bounds = target;
        } else {
            FormBorderStyle = FormBorderStyle.Sizable;
            Bounds = saved;
            WindowState = former;
        }
        web.Focus();
    }

    async void Boot(object sender, EventArgs args) {
        try {
            var content = Path.Combine(root, "Game");
            if (!File.Exists(Path.Combine(content, "Hall04.html"))) throw new FileNotFoundException("Game/Hall04.html");
            string profile = check ? Path.Combine(Path.GetTempPath(), "NaiwaPixel", "Hall04-Check")
                : Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"NaiwaPixel","Hall04","WebView2");
            CoreWebView2Environment.SetLoaderDllFolderPath(Path.Combine(root,"Runtime"));
            var env = await CoreWebView2Environment.CreateAsync(null,profile,null);
            if (IsDisposed) return;
            await web.EnsureCoreWebView2Async(env);
            if (IsDisposed) return;
            var core = web.CoreWebView2;
            core.Settings.AreDefaultContextMenusEnabled = false;
            core.Settings.IsStatusBarEnabled = false;
            core.Settings.IsZoomControlEnabled = false;
            core.Settings.IsPinchZoomEnabled = false;
            core.Settings.AreBrowserAcceleratorKeysEnabled = false;
            core.Settings.AreHostObjectsAllowed = false;
            core.Settings.IsWebMessageEnabled = false;
            core.IsMuted = check;
            core.SetVirtualHostNameToFolderMapping(Host,content,CoreWebView2HostResourceAccessKind.Deny);
            string address = "https://" + Host + "/Hall04.html";
            core.NavigationStarting += (s,e) => { if (e.Uri != address) e.Cancel = true; };
            core.NewWindowRequested += (s,e) => { e.Handled = true; };
            core.PermissionRequested += (s,e) => { e.State = CoreWebView2PermissionState.Deny; };
            core.ContainsFullScreenElementChanged += (s,e) => FullScreen(core.ContainsFullScreenElement);
            var loaded = new TaskCompletionSource<bool>();
            core.NavigationCompleted += (s,e) => loaded.TrySetResult(e.IsSuccess);
            core.Navigate(address);
            if (await Task.WhenAny(loaded.Task, Task.Delay(30000)) != loaded.Task || !loaded.Task.Result)
                throw new IOException("The local document did not load.");
            if (IsDisposed) return;
            web.Focus();
            if (check) {
                for (int i=0; i<160; ++i) {
                    string status = await core.ExecuteScriptAsync("document.body.dataset.screen");
                    if (status == "\"title\"") break;
                    await Task.Delay(175);
                }
                var statusText = await core.ExecuteScriptAsync(
                    "(function(){const $=s=>document.querySelector(s);"+
                    "if(document.body.dataset.screen!=='title'||!$('#statue')||!$('#statue').getContext('webgl2'))return 'NO_TITLE_OR_WEBGL';"+
                    "$('#start').click();$('#flip').click();document.querySelectorAll('[data-cam]')[1].click();return document.body.dataset.screen;})()");
                for(int i=0;i<95;i++){
                    if(await core.ExecuteScriptAsync("document.body.classList.contains('feed')")=="true")break;
                    await Task.Delay(170);
                }
                var camera = await core.ExecuteScriptAsync("document.getElementById('code').textContent");
                Console.WriteLine("Screen " + statusText + " / camera " + camera);
                if (statusText == "\"play\"" && camera == "\"CAM 02\"" && await core.ExecuteScriptAsync("document.body.classList.contains('feed')")=="true") ExitCode = 0;
                Close();
            }
        } catch (Exception e) {
            if (IsDisposed) return;
            ExitCode = 1;
            if (check) Console.Error.WriteLine(e.ToString());
            else MessageBox.Show(this,"无法启动游戏窗口。请确认已完整解压且电脑有 Microsoft Edge WebView2。也可以用 Edge 或 Chrome 打开 Game 文件夹里的 Hall04.html。",
                                  Text,MessageBoxButtons.OK,MessageBoxIcon.Information);
            Close();
        }
    }
}

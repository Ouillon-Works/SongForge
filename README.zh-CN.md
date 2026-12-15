# SongForge · 原创音乐工作台

[English](README.md) · **简体中文** ｜ Windows x64 · 0.2.0 预览版 · 中文界面

**把随手写下的几句话，变成自己能弹、能唱、还能接着改的歌。**

写到「晚风翻过了山岭」，下一句怎么唱？先听一遍旋律，再拿起吉他试弹。换一个和弦，六线谱、试听和导出的 MIDI 都会跟着变。副歌唱不稳，就把那四小节放慢，关掉旋律提示，自己唱一遍。

写歌、编配、练习和导出都能离线完成，无需注册或填写密钥。想换个角度写词，再用自己的 DeepSeek 账户。

**[下载 Windows 预览版](https://github.com/Ouillon-Works/SongForge/releases/tag/v0.2.0-preview) · [试听《山风来信》](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/mountain-letter/mountain-letter.wav) · [查看完整吉他谱](examples/mountain-letter/mountain-letter.pdf)**

![创作室：左边选作品，中间改词和换和弦，右边看指法、调节奏](docs/images/studio.png)

## 听听三种弹法

《山风来信》的两遍副歌里都有一句「等到月光照亮湖心」。第一次用 **Am**，第二次换成 **G7**，接回 **C**。听到 **00:12** 时，可以跟着下面四小节弹；再跳到 **00:37**，听听最后一句怎么收尾。

[![《山风来信》第 5–8 小节：歌词、和弦、六线谱、拍点和右手指法](docs/images/chorus.png)](examples/mountain-letter/mountain-letter.pdf)

| 示例曲 | 伴奏 | 试听 | 吉他谱 | 继续创作 |
| --- | --- | --- | --- | --- |
| **山风来信** | 民谣分解 · 78 BPM | [WAV · 0:50](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/mountain-letter/mountain-letter.wav) | [PDF](examples/mountain-letter/mountain-letter.pdf) · [PNG](examples/mountain-letter/mountain-letter.png) | [工程](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/mountain-letter/mountain-letter.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/mountain-letter/mountain-letter.mid) |
| **蓝色末班车** | 流行扫弦 · 94 BPM | [WAV · 0:21](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/last-train/last-train.wav) | [PDF](examples/last-train/last-train.pdf) · [PNG](examples/last-train/last-train.png) | [工程](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/last-train/last-train.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/last-train/last-train.mid) |
| **苔痕** | 交替低音 · 70 BPM | [WAV · 0:28](https://raw.githubusercontent.com/Ouillon-Works/SongForge/main/examples/moss/moss.wav) | [PDF](examples/moss/moss.pdf) · [PNG](examples/moss/moss.png) | [工程](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/moss/moss.songforge) · [MIDI](https://github.com/Ouillon-Works/SongForge/raw/refs/heads/main/examples/moss/moss.mid) |

这些示例都在软件里。WAV 来自 SongForge 的合成吉他和单音旋律提示，没有真人录音或 AI 演唱。打印谱按软件里的六线谱另行排版，预览版还不能直接导出 WAV 或 PDF。下载 `.songforge` 后，在「新建作品 → 导入文件」打开副本，就能试着改写。

## 先试一首歌

Windows 电脑需要 WebView2 运行时。使用免安装包时，先解压整个文件夹，把 `SongForge.exe` 和 `songforge-engine.exe` 放在一起，双击前者。无需安装 Python、Node.js 或 Rust。预览版未签名，请只运行来源可信的副本。

1. 打开示例《山风来信》，按空格试听。点第 4 小节的 **Fmaj7**，换成 **F**，再听一次。切到「六线谱」，就能看到两种按法的区别。示例也会自动保存，想保留初版可以先导出工程。
2. 点「新建作品」，粘贴下面几句，或导入 UTF-8 的 `.txt`、`.md`、`.markdown` 文件。

   > 街口的雨停了，屋檐还在响。<br>
   > 你说再走一站，就能看见江。

3. 选「保留原词」→「民谣 · 分解」→「生成弹唱谱」。逗号、句号和换行都会分句。点歌词直接改，按回车在下方加一行。点歌名可改标题、封面和灵感原文。
4. 打开「灵感库」，选回刚才的原文，改用「流行 · 扫弦」再写一版。两版作品分别保存，方便比较右手节奏和旋律。灵感库收的是**已创建作品**的原文，尚未生成的输入不会自动保存。
5. 点「导出」保存 `.songforge` 工程。要在编曲软件里接着写，另存一份双轨 `.mid`。

## 一首歌，三种看法

| 视图 | 适合做什么 | 怎么读 |
| --- | --- | --- |
| 弹唱谱 | 对着歌词试唱，找换和弦的位置 | 每行一个 4/4 小节，一个和弦。点小节号定位，点和弦名替换，点段落名切换主歌、副歌和桥段。 |
| 六线谱 | 核对哪根弦、哪一品、什么时候拨 | 从上到下为细弦到粗弦 `e B G D A E`。数字是品位，`0` 是空弦，竖直对齐的音在同一拍位。 |
| 旋律简谱 | 找第一个音，听一句旋律怎么走 | 固定 `1 = C`，每小节八格，数字标出起音。它是练唱提示，不是完整的出版简谱。 |

吉他谱、试听与 MIDI 读取同一份编配。试着把「分解和弦」换成「交替低音」，六线谱会跟着变，播放时也会听见低音位置变化。导出 MIDI 时保留整首歌的原速和两个声部，不带节拍器，也不受练习倍速、静音或循环区间影响。不同软件播放 MIDI 时，音色可能不同。

## 拿起吉他练四小节

![练习室：六线谱、区间循环、练习速度和声部开关](docs/images/practice.png)

以《山风来信》第 5–8 小节为例，先把练习速度调到 **0.5×**，设好起点和终点，打开节拍器。跟着 `Fmaj7 → G → Am → C` 只练左手换把，再加右手。

- **分解和弦**：`P` 是拇指，`i`、`m`、`a` 分别是食指、中指、无名指。先让拇指在第 1、3 拍落稳，再填高音弦。
- **交替低音**：先只弹低音，再加 `Pm`、`Pa` 这样的双音。两个字母表示两根手指同时拨弦。这是指弹伴奏练习，还不是旋律和低音合在一起的独奏谱。
- **扫弦**：`↓` 下扫，`↑` 上扫，`–` 留空。上扫只轻带高音三弦。

能跟上以后调到 **0.75×**，关掉「旋律提示」自己唱；最后回到 **1×**，关掉「吉他伴奏」自己弹。想加一点难度可以用 **1.25×**。创作室里的曲速可设为 40–180 BPM。窄窗口下，用顶部的调节按钮展开右侧设置。

**快捷键：** 空格播放或暂停；`Ctrl+Z` 撤销，`Ctrl+Shift+Z` 重做。焦点在输入框、下拉框或弹窗中时，全局快捷键暂停响应，文本编辑沿用系统操作。退出输入框后再按空格播放。

## 本地编配和 DeepSeek 写词有什么区别？

| | 保留原词（默认） | DeepSeek 写词（可选） |
| --- | --- | --- |
| 输入 | 歌词、日记、随笔 | 想改写成歌词的文字，至少 2 个字符 |
| 文字处理 | 本地按标点切分，长句每 8 个字符另起一行；根据风格和关键词选速度与和弦循环 | 发送原文分析情绪、主题和意象，再结合分析写词，返回歌曲草稿 |
| 旋律与吉他 | 本地规则生成 | 和弦、旋律、六线谱与播放仍由本机处理 |
| 费用 | 不调用 API | 使用你自己的 DeepSeek 账户额度；一次创作可能发起多次请求 |

桌面版在「设置」里输入自己的 API Key，可查询余额，也可在新建作品时填写。**只有选择「DeepSeek 写词」并点击「发送并生成弹唱谱」才会发送原文。** 单独查询余额不发送歌词。余额不足时会提示充值，不会自动扣款充值。网络或返回格式异常时，桌面版会提示失败，当前输入留在弹窗里，可以改用「保留原词」。

密钥只在当前窗口使用，不写入工程或作品库。关闭窗口或点「清除密钥」后需重新输入。不要把密钥贴到公开讨论、截图或仓库里；如果已经泄露，请先撤销并换新。

## 保存、迁移与隐私

- 作品列表及外观保存在当前 WebView 的本地存储中。它不等于云备份，也不随免安装文件夹搬家。清理应用数据、重装或换电脑前，请逐首导出工程。看到「未保存」时尤其要先备份。
- `.songforge` 是可读的 JSON，**包含灵感原文**、歌词、和弦、段落、速度和伴奏方式。发给别人前检查原文。用「新建作品 → 导入文件」重新打开会创建副本，也可导入兼容的旧版 Song JSON。MIDI 只存演奏数据，不能代替工程。
- 桌面版每次成功使用云端写词后，还会把生成时的原始 JSON 存到 `%LOCALAPPDATA%\com.songforge.desktop\songs`。之后的编辑不会同步到这份副本。从列表移除作品不会删除这些 JSON、已导出的文件或服务商端的数据。
- 单文件最多 512 KiB，文字输入上限 2,000 字符，每首最多 320 小节。导入 Markdown 时按纯文本处理。每小节最多 8 个旋律起音，长句不保证一字一音，必要时请手动拆行。

## 从源码运行

Windows x64 开发环境：Node.js 22.23 与 npm、Python 3.11、Rust MSVC 工具链（Rust ≥ 1.92）、Visual Studio C++ 构建工具、Windows SDK 和 WebView2。下面的 PowerShell 命令从仓库根目录执行。只体验离线网页时，运行前两行即可；启动后按终端提示打开本地地址，按 `Ctrl+C` 停止。

```powershell
npm ci --prefix frontend
npm run dev:web
```

桌面版先打包 Python 引擎，再启动 Tauri。修改引擎后需要重新打包。桌面应用通过标准输入输出调用引擎，不依赖常驻的 HTTP 服务。

```powershell
py -3.11 -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e './engine[dev]' pyinstaller
.\scripts\pack-engine.ps1
npm run app:dev
```

```powershell
# 编译桌面程序，不制作安装包
.\frontend\node_modules\.bin\tauri.cmd build --no-bundle
# 或制作 NSIS 安装包，首次运行需要联网下载打包工具
npm run app:build
```

输出在 `src-tauri/target/release/`。手工分发时，把 `app.exe` 改名为 `SongForge.exe` 后与同目录的 `songforge-engine.exe` 一起复制。NSIS 成功时安装程序位于 `bundle/nsis/`。

### 测试与参与开发

```powershell
npm --prefix frontend test
npm --prefix frontend run build
.\.venv\Scripts\python.exe -m pytest engine/tests -q
# 可选：在隔离的 Chromium 中检查布局、播放、导入导出
.\.venv\Scripts\python.exe -m pip install playwright
.\.venv\Scripts\python.exe -m playwright install chromium
.\.venv\Scripts\python.exe scripts/smoke.py
```

- [作品模型](frontend/src/project.ts) 负责离线起稿、示例曲和工程格式；[音乐模块](frontend/src/music) 负责指法、旋律、播放事件和 MIDI。
- [桌面壳](src-tauri/src/lib.rs) 用 Tauri 连接 WebView2 和[按需启动的 Python 引擎](engine/songforge_engine/ipc.py)。开发用 HTTP 服务与桌面版分开，打包版不读取开发环境 `.env` 的个人密钥。
- 反馈错位问题时，请附窗口尺寸、系统缩放比例和复现步骤。音乐问题请给出示例曲名、小节号、和弦与伴奏方式。用虚构歌词复现，别上传未发表作品或密钥。

## 预览版边界

当前试听是合成拨弦和单音旋律提示，**没有 AI 演唱**。自由编辑单个音符、完整独奏指弹、歌声合成、跟唱评分、PDF 与 MP3 导出都尚未实现。后续优先探索逐音修订与歌词对齐，再评估可选的开源和商业歌声音源。其他平台尚未验证。

## 分享 SongForge

扫码打开 SongForge 的 GitHub 主页，试听示例、查看吉他谱或下载 Windows 版。

<a href="https://github.com/Ouillon-Works/SongForge"><img src="docs/images/songforge-qr.png" alt="SongForge 项目主页二维码" width="200" height="200"></a>

[高清二维码 (PNG)](docs/images/songforge-qr.png) · [矢量二维码 (SVG)](docs/images/songforge-qr.svg) · [分享海报 (PNG)](docs/images/songforge-share.png)

## 许可

SongForge 的原创代码、文档、插画和随附示例作品采用 [Apache License 2.0](LICENSE)。第三方组件沿用各自的许可证，详见[第三方声明](THIRD_PARTY_NOTICES.md)。你导入的文字和自己创作的歌曲不会因为使用 SongForge 就自动采用本仓库的许可证。

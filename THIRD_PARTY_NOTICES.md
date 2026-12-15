# Third-party notices · 第三方声明

The [Apache 2.0 license](LICENSE) covers original SongForge material, not third-party components. The desktop preview ZIP includes `THIRD-PARTY-LICENSES.txt` with dependency notices and license texts. Some entries are build tools rather than runtime components.

SongForge 的 Apache 2.0 许可不替代第三方组件原有的许可。Windows 预览版压缩包中的 `THIRD-PARTY-LICENSES.txt` 汇集了第三方声明和许可文本，其中也列出部分构建工具。

| Component | Role | Upstream terms / sources |
| --- | --- | --- |
| React, React DOM, Scheduler | Studio UI | [MIT](https://github.com/facebook/react/blob/main/LICENSE) |
| Lucide React | Interface icons | [ISC and MIT](https://github.com/lucide-icons/lucide/blob/main/LICENSE) |
| Tauri, Wry and their dependencies | Windows host | [Tauri](https://github.com/tauri-apps/tauri), [Wry](https://github.com/tauri-apps/wry), [resolved crate versions](src-tauri/Cargo.lock) |
| Microsoft Edge WebView2 | System runtime, not shipped as a browser | [Microsoft WebView2](https://developer.microsoft.com/microsoft-edge/webview2/) |
| CPython, PyInstaller | Desktop engine runtime and packaging | [Python license](https://docs.python.org/3/license.html), [PyInstaller license and bootloader exception](https://pyinstaller.org/en/stable/license.html) |
| Pydantic, HTTPX and other Python packages | Validation, optional online requests and development tools | [Dependency list](engine/pyproject.toml) |
| alphaTab | Legacy score viewer source, not the studio playback engine | [MPL 2.0](https://github.com/CoderLine/alphaTab) |

For exact JavaScript dependency versions see the [frontend lockfile](frontend/package-lock.json). The Windows archive lists source locations for Rust crates and Python packages, including unmodified MPL-covered components. No DeepSeek API key, hosted API access or external voice model is distributed with SongForge. The example audio uses the project’s own [Web Audio player](frontend/src/music/player.ts).

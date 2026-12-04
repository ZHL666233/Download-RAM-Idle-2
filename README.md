# 内存下载放置 2 · 纯净汉化版

[在线游玩](https://zhl666233.github.io/Download-RAM-Idle-2/)

《Download RAM Idle 2》的非官方简体中文版，由锅巴汉化 · 人民汉化署名。汉化用爱发电，永不收费。[更多放置汉化游戏](https://gityx.com)

## 开始游戏

使用支持 WebGL 2 和 WebAssembly 的浏览器打开在线版。游戏以本地存档模式进入桌面，点击左上角的「GHz 发生器」，购买第一台发生器即可开始生产。首次加载约需下载 16 MB 游戏资源。

画面自动填满页脚上方的窗口空间。页脚右侧可以切换全屏，游戏「设置」里的「界面大小」可以调整文字和按钮的大小。

## 运行与存档

进度保存在当前浏览器。更换设备、浏览器，或从本地版迁移到在线版时，请先在游戏设置中选择「导出存档」，在新位置选择「导入存档」并粘贴完整文本。清除网站数据会影响本地存档。

Windows 本地游玩需要 Python 3。完整解压后，双击「启动游戏.cmd」即可打开游戏。也可在游戏目录手动启动服务：

```powershell
python -m http.server 8767 --bind 127.0.0.1
```

浏览器访问 <http://127.0.0.1:8767/>。本地续玩时请使用同一浏览器、地址和端口。

## GitHub Pages

站点从 `main` 分支根目录发布。`.nojekyll` 用于直接提供静态文件。更新游戏时请同步提交 `Build/`、加载脚本、翻译词典和页面引用的资源版本号。

## 来源与使用声明

二代基于 Squirrel404 发布的 Unity WebGL 构建制作。中文界面和术语参考一代汉化项目。[二代原作](https://github.com/Squirrel404/download_ram_2/tree/6dccbc19c71358933d1e529a280fc60d24ee6477) · [一代汉化](https://github.com/ZHL666233/Download-RAM-Idle)

原游戏的程序、美术、音效及其他原作内容归原作者或各自权利人。汉化内容的使用要求、免费原则和反馈渠道见随附声明。中文字体使用 Noto Sans SC。[汉化声明](NOTICE_zh.txt) · [字体许可证](OFL-NotoSansCJK.txt)

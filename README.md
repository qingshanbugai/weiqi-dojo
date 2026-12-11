# 方寸围棋 · 小学生围棋启蒙 & 冲段训练道场

一款专为零基础初学者与小学生打造的纯前端围棋学习与对弈程序，覆盖从认识“气”到 `19×19` 标准实战、再到 KataGo 职业级教练复盘的完整路径。

> **在线试玩（电脑 / 手机 / 平板点开即玩）**：  
> 👉 **https://qingshanbugai.github.io/weiqi-dojo/**

---

## 一、 功能特色
- **📖 围棋小课堂**：6 张图文卡片 3 分钟讲清“交叉点、气、打吃、禁着点、两个真眼、比地盘”。
- **🎯 13 关零断层启蒙**：认识气 → 连块数气 → 绝境逃生 → 粘/断 → 双打吃 → 门吃/征子/枷吃/倒扑 → 真眼/假眼 → 打劫与消劫。走错会自动演示 AI 反击结果，直观理解棋理。
- **🏆 冲段 SGF 题库**：内置 10 道分级死活/手筋/定式/官子题，自带思考秒表与**📕 自动错题本**，并支持点击 **`📂 导入 SGF`** 无限扩充本地题库。
- **♟️ 全路数实战**：支持 `5×5 吃子战`、`9×9 实战`、`13×13 进阶`、`19×19 标准`，支持 **执黑/执白切换、让 2~4 子、双人同屏、比赛 30s×3 读秒** 以及终局逐手复盘。
- **🤖 四档 AI 对手**：
  - 网页/APK 内置 `🌱 入门`、`⚡ 进阶`、`🔥 高手 (MCTS)` 三档纯本地 AI；
  - 支持连接本机或局域网 **`👑 KataGo`** 职业级引擎（含终局 `📊 AI 复盘`）。
- **🗣️ 视听与护眼体验**：48 条微软**晓晓**神经网络 MP3 语音讲解、五声音阶古风轻音乐（说话自动轻声）、🐼 熊猫围棋师父头像、3 套解锁皮肤、日/夜间护眼主题与段位晋升礼花。

---

## 二、 建议学习路线（给家长和孩子）
1. **第 1 步**：点击右上角 **`📖 小课堂`**，看懂基本规则。
2. **第 2 步**：通关 **`教学闯关`** 全部 13 关（保持开启“实时显示气数”）。
3. **第 3 步**：在 **`5×5 吃子战`** 和 **`9×9 实战`**（选 `🌱 入门 AI`）练手，卡住了点 **`💡 帮我想一招`** 听熊猫师父指点，下完用 **`◀ / ▶`** 复盘。
4. **第 4 步**：挑战 **`🏆 冲段题库`** 并导入更多 SGF 死活题，用 **让子棋 + `⚡ 进阶` / `🔥 高手` / `👑 KataGo`** 逐步过渡到 `13×13` 和 `19×19`。

---

## 三、 电视 / 键盘操作指南
本程序原生支持 **键盘** 与 **智能电视遥控器**：
- **方向键 `↑ ↓ ← →`**：移动棋盘呼吸光标
- **数字键 `1 ~ 9`**：直接瞬移到棋盘九宫格对应区域（`1` 左上、`5` 天元正中心、`9` 右下）
- **`OK` / `Enter` / `空格`**：在当前光标位置落子（或关闭弹窗）
- **大棋盘防误触**：`13×13` 与 `19×19` 默认开启“二次确认”，点击一次显示绿色预览准星，再点一次确认落子。

---

## 四、 下载并安装 Android TV / 平板版 APK
1. 打开本仓库顶部的 **[Actions](https://github.com/qingshanbugai/weiqi-dojo/actions)** 页面。
2. 点击最新的 **`Build Android TV APK`** 构建记录，在页面底部 **Artifacts** 下载 **`weiqi-dojo-tv-apk`** 压缩包并解压出 `app-debug.apk`。
3. 将 `app-debug.apk` 拷贝到 U 盘插到智能电视上（或直接发到安卓平板），在文件管理中点击安装即可（内置全部题库与晓晓语音包，**断网也能玩**）。

> **电视连电脑上的 KataGo**：确保电视和电脑在同一 Wi-Fi，电脑运行 `python3 katago_server.py`，然后在电视版右上角 **`⚙️ 设置`** 中填入电脑的局域网 IP（如 `10.88.12.151`）并点击 **`测试连接`** 即可。

---

## 五、 在自己电脑上本地部署（含 KataGo 启用）

### 方式 A：仅运行本地版（无需装 KataGo）
只要电脑安装了 Python 3（macOS 自带，Windows 可从官网安装）：
```bash
git clone https://github.com/qingshanbugai/weiqi-dojo.git
cd weiqi-dojo
python3 -m http.server 8799
```
然后浏览器打开 **`http://127.0.0.1:8799`** 即可游玩（同 Wi-Fi 下手机/电视可访问 `http://<你的电脑局域网IP>:8799`）。

### 方式 B：启用 `👑 KataGo` 职业级 AI 教练

#### macOS（Apple Silicon / Intel）
```bash
# 1. 安装 KataGo（自带 Metal GPU 加速与官方模型）
brew install katago

# 2. 链接模型与配置到 ~/katago/
mkdir -p ~/katago
ln -sf /opt/homebrew/share/katago/kata1-b18c384nbt-s9996604416-d4316597426.bin.gz ~/katago/model.bin.gz
ln -sf /opt/homebrew/share/katago/configs/gtp_example.cfg ~/katago/gtp.cfg

# 3. 启动 KataGo 桥接服务与网页服务
python3 katago_server.py &
python3 -m http.server 8799
```

#### Windows
1. 从 [KataGo Releases](https://github.com/lightvector/KataGo/releases) 下载 Windows 版本压缩包与一个 `.bin.gz` 神经网络权重文件。
2. 将 `katago.exe` 所在目录加入系统 `PATH`，并将模型与 `gtp_example.cfg` 放到 `C:\Users\<你的用户名>\katago\model.bin.gz` 和 `gtp.cfg`（或通过环境变量 `KATAGO_MODEL`、`KATAGO_CONFIG` 指定路径）。
3. 分别打开两个终端窗口运行：
   ```bat
   python katago_server.py
   python -m http.server 8799
   ```
4. 浏览器打开 `http://127.0.0.1:8799`，在 **`⚙️ 设置`** 中选择 **`👑 KataGo`** 即可对弈与复盘。

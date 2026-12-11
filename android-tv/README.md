# 方寸围棋 · Android TV 版打包说明

本工程已将《方寸围棋》全部网页代码与 48 条晓晓 MP3 语音包离线内置于 `app/src/main/assets/www/`，支持：
- Android TV 电视桌面图标（`LEANBACK_LAUNCHER`）与强制横屏
- 电视遥控器方向键、OK 键（`Enter`）与数字键 `1~9` 九宫格瞬移

## 获取 APK 的两种方式

### 方式一：GitHub 云端免费打包（本机免装 Android Studio）
1. 将本目录推到 GitHub 仓库（确保 `.github/workflows/build-apk.yml` 在仓库根目录的 `.github/workflows/` 下）。
2. 在 GitHub 仓库页面点击 **Actions** -> **Build Android TV APK** -> 下载生成的 `weiqi-dojo-tv-apk`（即 `app-debug.apk`）。
3. 将 APK 拷贝到 U 盘插到电视上安装即可。

### 方式二：本机编译
若本机已安装 Android Studio 或 Android SDK + Gradle，在 `weiqi-dojo-android` 目录下执行：
```bash
gradle assembleDebug
```
生成的 APK 位于 `app/build/outputs/apk/debug/app-debug.apk`。

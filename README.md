# 圣诞树网页（电脑版 + 手机版）

在线打开：<https://xiaobai-2.github.io/shengdan-shu/>

一个纯前端的圣诞树页面，打开就能用。不注册、不登录，照片和留言只留在你自己的浏览器里。

## 两个版本

- 电脑版：仓库首页 `index.html`，电脑上打开，左侧是文案，右边是树
- 手机版：`mobile.html`，手机上打开，星夜构图，双击撒星

下载页：<https://xiaobai-2.github.io/shengdan-shu/download.html>

## 下载

- 电脑版单文件：`xmas-desktop.html`，双击用浏览器打开。字体、脚本、示例照片都装在一个文件里，断网也能看。
- 电脑版压缩包：见 [Releases](https://github.com/XiaoBai-2/shengdan-shu/releases/latest)，解压后打开 `index.html`。
- 手机版单文件：`mobile.html`，发给别人用手机浏览器打开。

## 电脑版能做什么

- 拖动旋转、滚轮缩放
- 鼠标划过树，灯串和星星会亮
- 挂照片：用页面上的按钮选本机图片，照片会挂到树上
- 写一句话：填 TA 的名字和留言，页面上的文案会换掉
- 换一句祝福、换主题（松绿 / 冰雪蓝 / 金夜）
- 存卡片：把当前画面存成一张 PNG
- 打开摄像头：手掌张开和握拳控制树散开与收回。这个功能要联网加载手势模型，不联网时用鼠标也一样

## 想改文案

- 页面上的标题和说明在 `index.html` 里
- 祝福语在 `assets/app.js` 顶部的 `BLESSINGS`
- 默认挂的四张照片是 `gallery/1.jpg` 到 `gallery/4.jpg`，换成自己的同名图片即可
- 单文件版改完要重新打包，把 `assets` 里的内容内联进去

## 说明

页面没有后端，不上传任何数据；照片和留言只存在本机浏览器的 IndexedDB 和 localStorage 里。摄像头画面只在本地处理，不会发送出去。

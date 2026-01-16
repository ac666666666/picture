# 🖼️ AI Image Processor Extension (在线智能抠图/去水印插件)

这是一个基于浏览器插件和 Node.js 后端的开源图像处理工具。支持一键智能抠图、去除水印和人像动漫化效果。

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node.js](https://img.shields.io/badge/node-%3E%3D14.0.0-green.svg)

## ✨ 功能特性

- **🚀 智能抠图**：利用百度 AI 人体分析接口，精准识别并移除背景。
- **💧 去除水印**：接入 TextIn 图像处理能力，智能擦除图片水印。
- **🎨 动漫化**：一键将人像照片转换为二次元动漫风格。
- **🌓 深色模式**：支持浅色/深色主题切换。
- **🌐 多语言**：支持中文/英文界面切换。
- **🔒 安全隐私**：图片处理均通过私有后端代理，Key 不暴露在前端。

## 📂 目录结构

```
.
├── extension/          # 浏览器插件源代码 (前端)
│   ├── assets/        # 图标资源
│   ├── popup/         # 插件弹窗界面 (HTML/CSS/JS)
│   ├── manifest.json  # 插件配置文件
│   └── ...
├── server/             # Node.js 后端代理服务 (后端)
│   ├── server.js      # 服务端核心逻辑
│   ├── .env.example   # 环境变量配置模板
│   └── ...
└── README.md
```

## 🛠️ 安装与部署指南

本项目分为 **浏览器插件** 和 **后端服务** 两部分，需配合使用。

### 第一步：部署后端服务 (Server)

1.  **进入服务端目录**：
    ```bash
    cd server
    ```

2.  **安装依赖**：
    ```bash
    npm install
    ```

3.  **配置环境变量**：
    复制 `.env.example` 为 `.env`，并填入你的 API Key。
    ```bash
    cp .env.example .env
    ```
    
    > **🔑 API Key 获取指南**：
    > - **百度 AI (抠图/动漫化)**：访问 [百度智能云控制台](https://console.bce.baidu.com/ai/)，创建“人像分割”应用，获取 `API Key` 和 `Secret Key`。
    > - **TextIn (去水印)**：访问 [TextIn 官网](https://www.textin.com/)，注册账号并获取 `App ID` 和 `Secret Code`。

    **`.env` 文件示例**：
    ```env
    PORT=3000
    BAIDU_API_KEY=你的百度API_KEY
    BAIDU_SECRET_KEY=你的百度SECRET_KEY
    TEXTIN_APP_ID=你的TextIn_APP_ID
    TEXTIN_SECRET_CODE=你的TextIn_SECRET_CODE
    ```

4.  **启动服务**：
    ```bash
    # 开发模式
    npm run dev
    
    # 或生产模式
    npm start
    ```
    服务默认运行在 `http://localhost:3000`。

---

### 第二步：安装浏览器插件 (Extension)

1.  **修改 API 地址 (可选)**：
    如果你的后端不在本地 (`localhost:3000`)，请修改 `extension/popup/popup.js`：
    ```javascript
    // 找到这一行
    const API_BASE = "http://localhost:3000/api"; 
    // 修改为你部署的服务器 IP 或域名
    ```
    
    *注意：如果修改了 IP，还需要在 `extension/manifest.json` 的 `host_permissions` 中添加对应的地址权限。*

2.  **加载插件**：
    *   打开 Chrome/Edge 浏览器，进入扩展管理页面 (`chrome://extensions` 或 `edge://extensions`)。
    *   开启右上角的 **"开发者模式"**。
    *   点击 **"加载已解压的扩展程序"**。
    *   选择本项目中的 `extension` 文件夹。

3.  **开始使用**：
    点击浏览器工具栏上的插件图标，上传图片即可体验！

## 🤝 贡献

欢迎提交 Issue 或 Pull Request 来改进这个项目！

## 📄 开源协议

MIT License

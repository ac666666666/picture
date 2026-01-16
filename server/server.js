const express = require("express");
const cors = require("cors");
const multer = require("multer");
const axios = require("axios");
const FormData = require("form-data");
const fs = require("fs");
require("dotenv").config();

const app = express();
const port = process.env.PORT || 3001;

// Configuration
app.use(cors());
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ extended: true, limit: "50mb" }));

// Memory storage for multer (keep files in buffer)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
});

// --- Baidu AI Logic ---

let baiduAccessToken = null;
let tokenExpiresTime = 0;

async function getBaiduAccessToken() {
  const now = Date.now();
  if (baiduAccessToken && now < tokenExpiresTime) {
    return baiduAccessToken;
  }

  try {
    const apiKey = process.env.BAIDU_API_KEY
      ? process.env.BAIDU_API_KEY.trim()
      : "";
    const secretKey = process.env.BAIDU_SECRET_KEY
      ? process.env.BAIDU_SECRET_KEY.trim().replace(/^Bearer\s+/i, "")
      : "";

    if (!apiKey || !secretKey || apiKey === "your_baidu_api_key") {
      throw new Error("Baidu API credentials not configured correctly in .env");
    }

    const url = `https://aip.baidubce.com/oauth/2.0/token?grant_type=client_credentials&client_id=${apiKey}&client_secret=${secretKey}`;

    const response = await axios.post(url);
    if (response.data.access_token) {
      baiduAccessToken = response.data.access_token;
      // Token is valid for 30 days, refresh slightly earlier
      tokenExpiresTime = now + (response.data.expires_in - 3600) * 1000;
      return baiduAccessToken;
    } else {
      throw new Error("Failed to retrieve Baidu access token");
    }
  } catch (error) {
    if (error.response && error.response.status === 401) {
      console.error("\n========== 百度 AI 鉴权失败 ==========");
      console.error("错误代码: 401 Unauthorized");
      console.error("可能原因:");
      console.error(
        "1. 您填写了 IAM Access Key (以 bce-v3 开头)，这是错误的。请使用‘应用列表’中的 [API Key] 和 [Secret Key]。"
      );
      console.error("2. 您的 Secret Key 填写错误或仍为默认提示语。");
      console.error(
        "解决办法: 请登录 https://console.bce.baidu.com/ai/，进入‘人像分割’应用列表复制正确的密钥。"
      );
      console.error("======================================\n");
    }
    console.error("Error getting Baidu Token:", error.message);
    throw error;
  }
}

// 1. Remove Background (Baidu Body Seg)
app.post("/api/remove-bg", upload.single("image"), async (req, res) => {
  try {
    let imageBase64;

    if (req.file) {
      // If file uploaded via multipart/form-data
      imageBase64 = req.file.buffer.toString("base64");
    } else if (req.body.image) {
      // If base64 string sent directly
      imageBase64 = req.body.image.replace(/^data:image\/\w+;base64,/, "");
    } else {
      return res.status(400).json({ error: "No image provided" });
    }

    const apiKey = process.env.BAIDU_API_KEY
      ? process.env.BAIDU_API_KEY.trim()
      : "";
    let requestUrl;
    let headers = {
      "Content-Type": "application/x-www-form-urlencoded",
    };

    // Check if using IAM API Key (starts with bce-v3)
    if (apiKey.startsWith("bce-v3")) {
      // IAM Authentication Mode
      requestUrl = `https://aip.baidubce.com/rest/2.0/image-process/v1/segment`;
      // Ensure 'Bearer ' prefix is present
      const authValue = apiKey.startsWith("Bearer ")
        ? apiKey
        : `Bearer ${apiKey}`;
      headers["Authorization"] = authValue;
    } else {
      // Traditional OAuth 2.0 Mode (App Key / Secret Key)
      const accessToken = await getBaiduAccessToken();
      requestUrl = `https://aip.baidubce.com/rest/2.0/image-process/v1/segment?access_token=${accessToken}`;
    }

    // Baidu expects form-urlencoded body with 'image' parameter
    const params = new URLSearchParams();
    params.append("image", imageBase64);

    const response = await axios.post(requestUrl, params, {
      headers: headers,
    });

    if (response.data.error_code) {
      throw new Error(`Baidu API Error: ${response.data.error_msg}`);
    }

    // Baidu Smart Segmentation returns 'image' as base64 (not foreground)
    // Ref: User provided documentation screenshots
    const resultBase64 = response.data.image || response.data.foreground;

    res.json({
      success: true,
      image: `data:image/png;base64,${resultBase64}`,
    });
  } catch (error) {
    console.error("Remove BG Error:", error.message);
    res.status(500).json({
      success: false,
      error: error.message || "Internal Server Error",
    });
  }
});

// 2. Remove Watermark (TextIn)
app.post("/api/remove-watermark", upload.single("image"), async (req, res) => {
  try {
    let imageBuffer;

    if (req.file) {
      imageBuffer = req.file.buffer;
    } else if (req.body.image) {
      const base64Data = req.body.image.replace(/^data:image\/\w+;base64,/, "");
      imageBuffer = Buffer.from(base64Data, "base64");
    } else {
      return res.status(400).json({ error: "No image provided" });
    }

    const appId = process.env.TEXTIN_APP_ID
      ? process.env.TEXTIN_APP_ID.trim()
      : "";
    const secretCode = process.env.TEXTIN_SECRET_CODE
      ? process.env.TEXTIN_SECRET_CODE.trim()
      : "";

    if (
      !appId ||
      !secretCode ||
      appId === "your_textin_app_id" ||
      appId.startsWith("x-ti")
    ) {
      throw new Error(
        "TextIn credentials not configured correctly in .env. AppID should be a value, not the header name."
      );
    }

    // TextIn API URL from environment variable
    // Default to 'watermark_remove' based on user latest screenshot
    const url =
      process.env.TEXTIN_API_URL ||
      "https://api.textin.com/ai/service/v1/watermark_remove";

    // TextIn usually requires raw binary body or specific headers
    // Assuming standard TextIn behavior: POST binary data with headers

    const response = await axios.post(url, imageBuffer, {
      headers: {
        "x-ti-app-id": appId,
        "x-ti-secret-code": secretCode,
        "Content-Type": "application/octet-stream",
      },
      // TextIn crop_enhance_image returns JSON by default
    });

    // Handle different TextIn API response structures
    // 1. crop_enhance_image: result.image_list[0].image
    // 2. watermark_remove: result.image
    // 3. demount: result.image

    let resultBase64;

    if (response.data && response.data.result) {
      if (response.data.result.image) {
        // 'watermark_remove' or 'demount' usually returns this
        resultBase64 = response.data.result.image;
      } else if (
        response.data.result.image_list &&
        response.data.result.image_list.length > 0
      ) {
        // 'crop_enhance_image' returns this
        resultBase64 = response.data.result.image_list[0].image;
      }
    }

    // Fallback or Direct image handling
    if (!resultBase64) {
      if (response.data && response.data.image) {
        resultBase64 = response.data.image;
      } else {
        if (response.data && response.data.message) {
          throw new Error(`TextIn API Error: ${response.data.message}`);
        }
        throw new Error("Unexpected response format from TextIn");
      }
    }

    // Ensure raw base64
    resultBase64 = resultBase64.replace(/^data:image\/\w+;base64,/, "");

    res.json({
      success: true,
      image: `data:image/jpeg;base64,${resultBase64}`,
    });
  } catch (error) {
    console.error("Remove Watermark Error:", error.message);
    // If it's an axios error with response, try to read the buffer to see error message
    if (error.response && error.response.data) {
      try {
        const errJson = JSON.parse(error.response.data.toString());
        console.error("API Response:", errJson);
      } catch (e) {
        /* ignore */
      }
    }

    res.status(500).json({
      success: false,
      error: error.message || "Internal Server Error",
    });
  }
});

// 3. Selfie Anime (Baidu)
app.post("/api/anime", upload.single("image"), async (req, res) => {
  try {
    let imageBase64;

    if (req.file) {
      imageBase64 = req.file.buffer.toString("base64");
    } else if (req.body.image) {
      imageBase64 = req.body.image.replace(/^data:image\/\w+;base64,/, "");
    } else {
      return res.status(400).json({ error: "No image provided" });
    }

    const apiKey = process.env.BAIDU_API_KEY
      ? process.env.BAIDU_API_KEY.trim()
      : "";
    let requestUrl;
    let headers = {
      "Content-Type": "application/x-www-form-urlencoded",
    };

    if (apiKey.startsWith("bce-v3")) {
      requestUrl = `https://aip.baidubce.com/rest/2.0/image-process/v1/selfie_anime`;
      const authValue = apiKey.startsWith("Bearer ")
        ? apiKey
        : `Bearer ${apiKey}`;
      headers["Authorization"] = authValue;
    } else {
      const accessToken = await getBaiduAccessToken();
      requestUrl = `https://aip.baidubce.com/rest/2.0/image-process/v1/selfie_anime?access_token=${accessToken}`;
    }

    const params = new URLSearchParams();
    params.append("image", imageBase64);

    const response = await axios.post(requestUrl, params, {
      headers: headers,
    });

    if (response.data.error_code) {
      throw new Error(`Baidu API Error: ${response.data.error_msg}`);
    }

    // Baidu Anime returns 'image' as base64
    const resultBase64 = response.data.image;

    res.json({
      success: true,
      image: `data:image/png;base64,${resultBase64}`,
    });
  } catch (error) {
    console.error("Anime Error:", error.message);
    res.status(500).json({
      success: false,
      error: error.message || "Internal Server Error",
    });
  }
});

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

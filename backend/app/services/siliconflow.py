"""
硅基流动多模态大模型服务
用于识别微信、支付宝账单截图并提取JSON格式数据
"""

import httpx
import json
import base64
from typing import Optional, Dict, Any
from ..logger import get_logger
import mimetypes

logger = get_logger(__name__)


class SiliconFlowService:
    """硅基流动API服务"""

    def __init__(self, api_key: str, base_url: str = "https://api.siliconflow.cn/v1"):
        self.api_key = api_key
        self.base_url = base_url
        self.client = httpx.AsyncClient(timeout=90.0)

    async def close(self):
        """关闭HTTP客户端"""
        await self.client.aclose()

    def _get_image_mime_type(self, image_path: str) -> str:
        """
        检测图片文件的MIME类型

        Args:
            image_path: 图片文件路径

        Returns:
            MIME类型字符串，如 'image/jpeg', 'image/png' 等
        """
        # 首先尝试通过文件扩展名获取MIME类型
        mime_type, _ = mimetypes.guess_type(image_path)

        if mime_type and mime_type.startswith("image/"):
            return mime_type

        # 如果通过扩展名无法确定，则通过文件头部字节检测
        try:
            with open(image_path, "rb") as f:
                header = f.read(16)  # 读取前16个字节

            # 检测常见图片格式的文件头
            if header.startswith(b"\xff\xd8\xff"):
                mime_type = "image/jpeg"
            elif header.startswith(b"\x89PNG\r\n\x1a\n"):
                mime_type = "image/png"
            elif header.startswith(b"GIF87a") or header.startswith(b"GIF89a"):
                mime_type = "image/gif"
            elif header.startswith(b"RIFF") and b"WEBP" in header:
                mime_type = "image/webp"
            elif header.startswith(b"BM"):
                mime_type = "image/bmp"
            else:
                # 默认使用jpeg
                mime_type = "image/jpeg"
                logger.info(f"无法识别文件格式，使用默认格式: {mime_type}")

            logger.info(f"通过文件头检测到MIME类型: {mime_type}")
            return mime_type

        except Exception as e:
            logger.info(f"检测MIME类型时出错: {e}，使用默认格式: image/jpeg")
            return "image/jpeg"

    def _encode_image_to_base64(self, image_path: str) -> str:
        """将图片编码为base64"""
        with open(image_path, "rb") as image_file:
            image_data = image_file.read()
            base64_data = base64.b64encode(image_data).decode("utf-8")
            return base64_data

    async def recognize_bill(self, image_path: str) -> Optional[Dict[Any, Any]]:
        """
        识别账单截图并提取交易信息

        Args:
            image_path: 图片文件路径

        Returns:
            解析后的账单数据，格式如下：
            {
                "items": [
                    {
                        "time": "2025-09-10 15:23",
                        "type": "expense|income|transfer",
                        "amount": -143.25,
                        "merchant": "STRIPE"
                    }
                ]
            }
        """
        try:
            # 检测图片文件类型
            mime_type = self._get_image_mime_type(image_path)

            # 编码图片
            base64_image = self._encode_image_to_base64(image_path)

            # 构建请求
            headers = {
                "Authorization": f"Bearer {self.api_key}",
                "Content-Type": "application/json",
            }

            # 构建提示词
            system_prompt = """你是一个专业的账单识别助手，专门用于识别微信、支付宝等移动支付应用的账单截图。

请仔细分析图片中的每一笔交易记录，提取以下信息：
1. 交易时间（格式：YYYY-MM-DD HH:MM）
2. 交易类型（expense=支出, income=收入, transfer=转账）
3. 交易金额（正数表示收入，负数表示支出）
4. 商户名称或交易对象

注意事项：
- 如果是支出交易，金额应为负数
- 如果是收入交易，金额应为正数
- 时间格式要统一为 YYYY-MM-DD HH:MM
- 商户名称要尽量准确提取

请以JSON格式返回结果，严格按照以下格式：
{
  "items": [
    {
      "time": "2025-09-10 15:23",
      "type": "expense",
      "amount": -143.25,
      "merchant": "STRIPE"
    }
  ]
}

只返回JSON，不要包含任何其他文字说明。"""

            user_prompt = "请分析这张账单截图，提取其中的所有交易记录。"

            payload = {
                "model": "Qwen/Qwen2.5-VL-32B-Instruct",
                "messages": [
                    {"role": "system", "content": system_prompt},
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": user_prompt},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:{mime_type};base64,{base64_image}"
                                },
                            },
                        ],
                    },
                ],
                "temperature": 0.1,
                "max_tokens": 20480,
            }
            logger.info(
                f"构建API请求载荷完成 - 模型: {payload['model']}, 温度: {payload['temperature']}, 最大tokens: {payload['max_tokens']}"
            )

            # 发送请求
            api_url = f"{self.base_url}/chat/completions"
            response = await self.client.post(api_url, headers=headers, json=payload)
            logger.info(f"API请求完成 - 状态码: {response.status_code}")

            if response.status_code == 200:
                result = response.json()
                content = (
                    result.get("choices", [{}])[0].get("message", {}).get("content", "")
                )

                # 尝试解析JSON
                try:
                    # 清理内容，移除可能的markdown标记
                    content = content.strip()
                    if content.startswith("```json"):
                        content = content[7:]
                    if content.endswith("```"):
                        content = content[:-3]
                    content = content.strip()

                    parsed_data = json.loads(content)
                    return parsed_data

                except json.JSONDecodeError:
                    return {
                        "items": [],
                        "error": "JSON解析失败",
                        "raw_content": content,
                    }

            else:
                logger.info(f"API调用失败 - 状态码: {response.status_code}")
                logger.info(f"响应内容: {response.text}")
                return None

        except Exception as e:
            logger.info(f"账单识别异常: {e}", exc_info=True)
            return None

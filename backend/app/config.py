from pydantic_settings import BaseSettings
from typing import List


class Settings(BaseSettings):
    database_url: str = "sqlite:///./accounting.db"

    secret_key: str = "your-secret-key-here"
    algorithm: str = "HS256"
    access_token_expire_minutes: int = 30

    app_name: str = "个人记账本"
    app_version: str = "2.0.0"
    debug: bool = True

    allowed_origins: List[str] = ["http://localhost:3000", "http://127.0.0.1:3000"]

    siliconflow_api_key: str = ""
    siliconflow_base_url: str = "https://api.siliconflow.cn/v1"

    upload_dir: str = "uploads"
    max_file_size: int = 10 * 1024 * 1024

    admin_username: str = "admin"
    admin_password: str = "password"

    class Config:
        env_file = ".env"


settings = Settings()

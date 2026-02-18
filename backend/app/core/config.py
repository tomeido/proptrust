from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "PropTrust API"
    APP_VERSION: str = "0.1.0"
    DEBUG: bool = False

    # Database
    DATABASE_URL: str = "postgresql://proptrust:proptrust@localhost:5432/proptrust"

    # Security
    SECRET_KEY: str = "CHANGE_ME_IN_PRODUCTION_USE_RANDOM_32_BYTES"
    ALGORITHM: str = "HS256"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 60 * 24  # 24 hours

    # Blockchain
    WEB3_PROVIDER_URL: str = "https://sepolia.base.org"
    CONTRACT_ADDRESS: Optional[str] = None
    ORACLE_PRIVATE_KEY: Optional[str] = None

    # IPFS
    IPFS_API_URL: str = "/ip4/127.0.0.1/tcp/5001"

    # Redis (Celery)
    REDIS_URL: str = "redis://localhost:6379/0"

    # CORS
    ALLOWED_ORIGINS: list[str] = ["http://localhost:3000"]

    class Config:
        env_file = ".env"
        env_file_encoding = "utf-8"


settings = Settings()

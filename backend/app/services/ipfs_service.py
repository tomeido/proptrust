"""
IPFS 파일 업로드 서비스
Pinata API를 통해 파일을 IPFS에 업로드하고 CID를 반환합니다.
MVP: Pinata 무료 플랜 (1GB) 사용
"""
import httpx
import os
import json
import hashlib
from typing import Optional
import logging

logger = logging.getLogger(__name__)

PINATA_API_URL = "https://api.pinata.cloud"


class IPFSService:
    """Pinata IPFS 업로드 서비스."""

    def __init__(self):
        self.api_key = os.getenv("PINATA_API_KEY", "")
        self.secret_key = os.getenv("PINATA_SECRET_KEY", "")
        self.jwt = os.getenv("PINATA_JWT", "")

    def _get_headers(self) -> dict:
        if self.jwt:
            return {"Authorization": f"Bearer {self.jwt}"}
        return {
            "pinata_api_key": self.api_key,
            "pinata_secret_api_key": self.secret_key,
        }

    def upload_file(
        self,
        file_content: bytes,
        filename: str,
        metadata: Optional[dict] = None,
    ) -> Optional[str]:
        """
        파일을 IPFS에 업로드하고 CID를 반환합니다.
        Returns: IPFS CID (예: QmXxx...) 또는 None
        """
        if not (self.jwt or (self.api_key and self.secret_key)):
            logger.warning("Pinata 인증 정보 없음 — 로컬 해시 반환")
            return self._local_hash(file_content, filename)

        try:
            files = {"file": (filename, file_content)}
            pin_metadata = {
                "name": filename,
                "keyvalues": metadata or {},
            }
            data = {"pinataMetadata": json.dumps(pin_metadata)}

            with httpx.Client(timeout=30) as client:
                resp = client.post(
                    f"{PINATA_API_URL}/pinning/pinFileToIPFS",
                    headers=self._get_headers(),
                    files=files,
                    data=data,
                )
                resp.raise_for_status()
                result = resp.json()
                cid = result["IpfsHash"]
                logger.info(f"IPFS 업로드 성공: {filename} → {cid}")
                return cid
        except httpx.HTTPError as e:
            logger.error(f"IPFS 업로드 실패: {e}")
            return self._local_hash(file_content, filename)

    def upload_json(self, data: dict, name: str = "metadata") -> Optional[str]:
        """JSON 데이터를 IPFS에 업로드합니다."""
        if not (self.jwt or (self.api_key and self.secret_key)):
            content = json.dumps(data, ensure_ascii=False).encode()
            return self._local_hash(content, name)

        try:
            payload = {
                "pinataContent": data,
                "pinataMetadata": {"name": name},
            }
            with httpx.Client(timeout=30) as client:
                resp = client.post(
                    f"{PINATA_API_URL}/pinning/pinJSONToIPFS",
                    headers={**self._get_headers(), "Content-Type": "application/json"},
                    content=json.dumps(payload),
                )
                resp.raise_for_status()
                cid = resp.json()["IpfsHash"]
                logger.info(f"IPFS JSON 업로드 성공: {name} → {cid}")
                return cid
        except httpx.HTTPError as e:
            logger.error(f"IPFS JSON 업로드 실패: {e}")
            content = json.dumps(data, ensure_ascii=False).encode()
            return self._local_hash(content, name)

    def get_url(self, cid: str) -> str:
        """IPFS CID를 게이트웨이 URL로 변환합니다."""
        if cid.startswith("local:"):
            return f"#local/{cid[6:]}"
        return f"https://gateway.pinata.cloud/ipfs/{cid}"

    @staticmethod
    def _local_hash(content: bytes, name: str) -> str:
        """Pinata 미설정 시 로컬 SHA256 해시 반환 (개발용)."""
        h = hashlib.sha256(content).hexdigest()[:32]
        logger.info(f"로컬 해시 생성 (개발 모드): {name} → local:{h}")
        return f"local:{h}"


# 싱글톤 인스턴스
ipfs_service = IPFSService()

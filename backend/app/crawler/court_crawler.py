"""
법원 경매 정보 크롤러
대법원 법원경매정보 사이트(www.courtauction.go.kr) 기반 파싱
MVP: 기본 구조 + 샘플 파싱 로직 (실제 운영 시 IP 차단 대비 필요)
"""
import httpx
from bs4 import BeautifulSoup
from datetime import datetime
from typing import Optional
import logging
import re

logger = logging.getLogger(__name__)

COURT_AUCTION_BASE = "https://www.courtauction.go.kr"
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
        "AppleWebKit/537.36 (KHTML, like Gecko) "
        "Chrome/120.0.0.0 Safari/537.36"
    ),
    "Accept-Language": "ko-KR,ko;q=0.9",
}


class CourtAuctionCrawler:
    """법원 경매 정보 크롤러."""

    def __init__(self, timeout: int = 15):
        self.client = httpx.Client(
            headers=HEADERS,
            timeout=timeout,
            follow_redirects=True,
        )

    def close(self):
        self.client.close()

    def __enter__(self):
        return self

    def __exit__(self, *args):
        self.close()

    def search_auctions(
        self,
        court_name: Optional[str] = None,
        property_type: Optional[str] = None,
        page: int = 1,
    ) -> list[dict]:
        """
        경매 목록 검색.
        실제 사이트 구조에 맞게 파라미터 조정 필요.
        """
        try:
            # 실제 법원경매 사이트 검색 URL (구조 변경 시 수정 필요)
            params = {
                "pageIndex": page,
                "searchCourtName": court_name or "",
                "searchKindCode": property_type or "",
            }
            resp = self.client.get(
                f"{COURT_AUCTION_BASE}/pgj/pgj1001/pgj100101.on",
                params=params,
            )
            resp.raise_for_status()
            return self._parse_auction_list(resp.text)
        except httpx.HTTPError as e:
            logger.warning(f"크롤링 실패: {e}")
            return []

    def _parse_auction_list(self, html: str) -> list[dict]:
        """경매 목록 HTML 파싱."""
        soup = BeautifulSoup(html, "lxml")
        results = []

        # 실제 사이트 테이블 구조에 맞게 셀렉터 조정 필요
        rows = soup.select("table.list_table tbody tr")
        for row in rows:
            cols = row.find_all("td")
            if len(cols) < 5:
                continue
            try:
                item = {
                    "case_number": cols[0].get_text(strip=True),
                    "court_name": cols[1].get_text(strip=True),
                    "property_type": cols[2].get_text(strip=True),
                    "address": cols[3].get_text(strip=True),
                    "min_bid_amount": self._parse_amount(cols[4].get_text(strip=True)),
                    "auction_date": self._parse_date(cols[5].get_text(strip=True)) if len(cols) > 5 else None,
                    "source": "court",
                }
                results.append(item)
            except (IndexError, ValueError) as e:
                logger.debug(f"행 파싱 실패: {e}")
                continue

        return results

    def get_auction_detail(self, case_number: str) -> Optional[dict]:
        """경매 사건 상세 정보 조회."""
        try:
            resp = self.client.get(
                f"{COURT_AUCTION_BASE}/pgj/pgj1001/pgj100102.on",
                params={"caseNo": case_number},
            )
            resp.raise_for_status()
            return self._parse_auction_detail(resp.text, case_number)
        except httpx.HTTPError as e:
            logger.warning(f"상세 조회 실패 ({case_number}): {e}")
            return None

    def _parse_auction_detail(self, html: str, case_number: str) -> dict:
        """경매 상세 HTML 파싱."""
        soup = BeautifulSoup(html, "lxml")

        def get_field(label: str) -> str:
            tag = soup.find(string=re.compile(label))
            if tag and tag.parent:
                next_td = tag.parent.find_next_sibling("td")
                return next_td.get_text(strip=True) if next_td else ""
            return ""

        return {
            "case_number": case_number,
            "court_name": get_field("법원"),
            "address": get_field("소재지"),
            "property_type": get_field("물건종류"),
            "min_bid_amount": self._parse_amount(get_field("최저매각가격")),
            "auction_date": self._parse_date(get_field("매각기일")),
            "description": get_field("비고"),
            "docs_required": [
                "위임장 (인감도장 날인)",
                "위임인 인감증명서 (3개월 이내)",
                "위임인 신분증 사본",
                "대리인 신분증",
                "입찰보증금 (최저매각가격의 10%)",
            ],
        }

    @staticmethod
    def _parse_amount(text: str) -> Optional[int]:
        """금액 문자열 → 정수 변환. 예: '1,234,000원' → 1234000"""
        cleaned = re.sub(r"[^\d]", "", text)
        return int(cleaned) if cleaned else None

    @staticmethod
    def _parse_date(text: str) -> Optional[datetime]:
        """날짜 문자열 파싱. 예: '2026.03.15' → datetime"""
        text = text.strip()
        for fmt in ("%Y.%m.%d", "%Y-%m-%d", "%Y/%m/%d"):
            try:
                return datetime.strptime(text[:10], fmt)
            except ValueError:
                continue
        return None


# ─── 샘플 데이터 생성기 (백엔드 미연결 / 개발 테스트용) ─────────────────────
def generate_sample_auctions(count: int = 10) -> list[dict]:
    """개발/테스트용 샘플 경매 데이터 생성."""
    courts = ["서울중앙지방법원", "수원지방법원", "인천지방법원", "부산지방법원", "대구지방법원"]
    types = ["아파트", "토지", "상가", "오피스텔", "단독주택"]
    addresses = [
        "서울시 강남구 역삼동 123-45",
        "경기도 수원시 팔달구 인계동 456",
        "인천시 남동구 구월동 789",
        "부산시 해운대구 우동 321",
        "서울시 마포구 합정동 654",
    ]

    samples = []
    for i in range(count):
        court = courts[i % len(courts)]
        prop_type = types[i % len(types)]
        samples.append({
            "case_number": f"2026타경{10001 + i}",
            "court_name": court,
            "channel": "court",
            "property_type": prop_type,
            "address": addresses[i % len(addresses)],
            "min_bid_amount": (500 + i * 100) * 1_000_000,  # 5억~
            "auction_date": f"2026-03-{15 + (i % 10):02d}T10:00:00",
            "commit_deadline": f"2026-03-{10 + (i % 10):02d}T18:00:00",
            "reveal_deadline": f"2026-03-{12 + (i % 10):02d}T18:00:00",
            "description": f"{prop_type} 경매 물건 — {court} 관할",
            "docs_required": [
                "위임장 (인감도장 날인)",
                "위임인 인감증명서 (3개월 이내)",
                "위임인 신분증 사본",
                "대리인 신분증",
                "입찰보증금 (최저매각가격의 10%)",
            ],
            "status": ["upcoming", "commit", "reveal", "pending_result", "settled"][i % 5],
        })
    return samples

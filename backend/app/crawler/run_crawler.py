"""
크롤러 실행 스크립트 — 법원 경매 데이터를 DB에 적재
사용법: python -m app.crawler.run_crawler [--sample] [--pages N]
"""
import argparse
import sys
import os

# 프로젝트 루트를 sys.path에 추가
sys.path.insert(0, os.path.dirname(os.path.dirname(os.path.dirname(__file__))))

from app.core.database import SessionLocal
from app.models.models import AuctionCase, PropertyItem, AuctionChannel, AuctionStatus
from app.crawler.court_crawler import CourtAuctionCrawler, generate_sample_auctions
from datetime import datetime
import logging

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(message)s")
logger = logging.getLogger(__name__)


def upsert_auction(db, data: dict) -> AuctionCase:
    """경매 데이터 upsert (case_number 기준)."""
    existing = db.query(AuctionCase).filter(
        AuctionCase.case_number == data["case_number"]
    ).first()

    if existing:
        # 업데이트
        for key, value in data.items():
            if hasattr(existing, key) and value is not None:
                setattr(existing, key, value)
        existing.updated_at = datetime.utcnow()
        logger.info(f"업데이트: {data['case_number']}")
        return existing
    else:
        # 신규 등록
        auction = AuctionCase(
            channel=AuctionChannel(data.get("channel", "court")),
            case_number=data["case_number"],
            court_name=data.get("court_name"),
            status=AuctionStatus(data.get("status", "upcoming")),
            min_bid_amount=data.get("min_bid_amount"),
            description=data.get("description"),
            docs_required=data.get("docs_required", []),
            commit_deadline=_parse_dt(data.get("commit_deadline")),
            reveal_deadline=_parse_dt(data.get("reveal_deadline")),
            auction_date=_parse_dt(data.get("auction_date")),
        )
        db.add(auction)
        logger.info(f"신규 등록: {data['case_number']}")

        # PropertyItem 생성
        if data.get("address"):
            prop = PropertyItem(
                auction=auction,
                address=data["address"],
                property_type=data.get("property_type"),
            )
            db.add(prop)
        return auction


def _parse_dt(value) -> datetime | None:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value
    try:
        return datetime.fromisoformat(str(value))
    except (ValueError, TypeError):
        return None


def run(use_sample: bool = False, pages: int = 1):
    db = SessionLocal()
    try:
        if use_sample:
            logger.info("샘플 데이터 모드로 실행합니다.")
            items = generate_sample_auctions(count=10)
        else:
            logger.info(f"법원 경매 사이트 크롤링 시작 ({pages} 페이지)...")
            items = []
            with CourtAuctionCrawler() as crawler:
                for page in range(1, pages + 1):
                    page_items = crawler.search_auctions(page=page)
                    items.extend(page_items)
                    logger.info(f"페이지 {page}: {len(page_items)}건 수집")

        logger.info(f"총 {len(items)}건 DB 적재 시작")
        for data in items:
            upsert_auction(db, data)
        db.commit()
        logger.info("완료!")
    except Exception as e:
        db.rollback()
        logger.error(f"오류 발생: {e}")
        raise
    finally:
        db.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="법원 경매 크롤러")
    parser.add_argument("--sample", action="store_true", help="샘플 데이터 사용 (실제 크롤링 없이)")
    parser.add_argument("--pages", type=int, default=1, help="크롤링 페이지 수")
    args = parser.parse_args()
    run(use_sample=args.sample, pages=args.pages)

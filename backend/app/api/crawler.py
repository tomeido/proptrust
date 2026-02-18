from fastapi import APIRouter, BackgroundTasks, Query
from typing import Optional

router = APIRouter()


@router.post("/crawl")
async def trigger_crawl(
    background_tasks: BackgroundTasks,
    use_sample: bool = Query(True, description="샘플 데이터 사용 (True) 또는 실제 크롤링 (False)"),
    pages: int = Query(1, ge=1, le=5),
):
    """
    크롤러 실행 트리거 (백그라운드 작업).
    개발 환경에서는 use_sample=True로 샘플 데이터를 DB에 적재합니다.
    """
    from app.crawler.run_crawler import run
    background_tasks.add_task(run, use_sample=use_sample, pages=pages)
    return {
        "message": f"크롤러 시작됨 ({'샘플 데이터' if use_sample else f'{pages} 페이지 크롤링'})",
        "status": "started",
    }

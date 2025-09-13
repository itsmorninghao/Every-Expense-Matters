from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..auth import get_current_user
from ..crud import (
    get_stats,
    get_expense_by_category,
    get_income_expense_trend,
    get_all_categories,
    get_categories_by_type,
)
from ..schemas import StatsResponse, CategoryStats, TrendData, CategoryResponse

router = APIRouter(prefix="/stats", tags=["统计分析"])


@router.get("/", response_model=StatsResponse)
async def get_statistics(
    db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)
):
    """获取统计数据"""
    stats = get_stats(db)
    return StatsResponse(**stats)


@router.get("/expense-by-category", response_model=List[CategoryStats])
async def get_expense_category_stats(
    db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)
):
    """获取支出分类统计"""
    results = get_expense_by_category(db)
    return [CategoryStats(**result) for result in results]


@router.get("/trend", response_model=List[TrendData])
async def get_income_expense_trend_data(
    period: str = Query("month", pattern="^(week|month|year)$"),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """获取收支趋势数据"""
    results = get_income_expense_trend(db, period=period)
    return [TrendData(**result) for result in results]


@router.get("/categories", response_model=CategoryResponse)
async def get_all_categories_data(
    db: Session = Depends(get_db), current_user: dict = Depends(get_current_user)
):
    """获取所有分类"""
    categories = get_all_categories(db)
    return CategoryResponse(**categories)


@router.get("/categories/by-type", response_model=CategoryResponse)
async def get_categories_by_type_data(
    category1: str = Query(None),
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """根据大类获取相关分类"""
    categories = get_categories_by_type(db, category1=category1)
    return CategoryResponse(**categories)

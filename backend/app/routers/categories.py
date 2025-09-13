from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from ..database import get_db
from ..schemas import (
    CategoryCreate,
    CategoryUpdate,
    CategoryResponse,
    HierarchicalCategoriesResponse,
    CategoriesResponse,
)
from .. import crud

router = APIRouter(prefix="/categories", tags=["categories"])


@router.post("/", response_model=CategoryResponse)
def create_category(category: CategoryCreate, db: Session = Depends(get_db)):
    """创建分类"""
    return crud.create_category(db=db, category=category)


@router.get("/", response_model=List[CategoryResponse])
def read_categories(
    type_filter: Optional[str] = Query(None, regex="^(income|expense)$"),
    level_filter: Optional[int] = Query(None, ge=1, le=3),
    parent_id: Optional[int] = Query(None),
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
):
    """获取分类列表"""
    categories = crud.get_categories(
        db=db,
        type_filter=type_filter,
        level_filter=level_filter,
        parent_id=parent_id,
        skip=skip,
        limit=limit,
    )
    return categories


@router.get("/hierarchical", response_model=HierarchicalCategoriesResponse)
def read_hierarchical_categories(db: Session = Depends(get_db)):
    """获取层级结构的分类"""
    return crud.get_hierarchical_categories(db=db)


@router.get("/legacy", response_model=CategoriesResponse)
def read_legacy_categories(db: Session = Depends(get_db)):
    """获取传统格式的分类（兼容旧接口）"""
    return crud.get_all_categories(db=db)


@router.get("/{category_id}", response_model=CategoryResponse)
def read_category(category_id: int, db: Session = Depends(get_db)):
    """获取单个分类"""
    db_category = crud.get_category(db=db, category_id=category_id)
    if db_category is None:
        raise HTTPException(status_code=404, detail="分类不存在")
    return db_category


@router.put("/{category_id}", response_model=CategoryResponse)
def update_category(
    category_id: int, category: CategoryUpdate, db: Session = Depends(get_db)
):
    """更新分类"""
    db_category = crud.update_category(
        db=db, category_id=category_id, category_update=category
    )
    if db_category is None:
        raise HTTPException(status_code=404, detail="分类不存在")
    return db_category


@router.delete("/{category_id}")
def delete_category(category_id: int, db: Session = Depends(get_db)):
    """删除分类"""
    success = crud.delete_category(db=db, category_id=category_id)
    if not success:
        raise HTTPException(status_code=404, detail="分类不存在")
    return {"message": "分类已删除"}


@router.get("/by-type/{transaction_type}", response_model=List[CategoryResponse])
def get_categories_by_transaction_type(
    transaction_type: str,
    level: Optional[int] = Query(None, ge=1, le=3),
    parent_id: Optional[int] = Query(None),
    db: Session = Depends(get_db),
):
    """根据交易类型获取分类"""
    if transaction_type not in ["income", "expense"]:
        raise HTTPException(status_code=400, detail="交易类型必须是 income 或 expense")

    categories = crud.get_categories(
        db=db, type_filter=transaction_type, level_filter=level, parent_id=parent_id
    )
    return categories

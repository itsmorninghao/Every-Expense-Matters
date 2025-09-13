from typing import List
from fastapi import APIRouter, Depends, HTTPException, status, Query
from sqlalchemy.orm import Session
from ..database import get_db
from ..auth import get_current_user
from ..crud import (
    create_transaction,
    get_transactions,
    get_transaction,
    update_transaction,
    delete_transaction,
    search_transactions,
)
from ..schemas import (
    TransactionCreate,
    TransactionUpdate,
    TransactionResponse,
    TransactionFilter,
)

router = APIRouter(prefix="/transactions", tags=["交易管理"])


@router.post("/", response_model=TransactionResponse)
async def create_new_transaction(
    transaction: TransactionCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """创建新交易"""
    return create_transaction(db=db, transaction=transaction)


@router.get("/", response_model=List[TransactionResponse])
async def read_transactions(
    skip: int = 0,
    limit: int = 50,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """获取交易列表"""
    transactions = get_transactions(db, skip=skip, limit=limit)
    return transactions


@router.get("/{transaction_id}", response_model=TransactionResponse)
async def read_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """根据ID获取交易"""
    transaction = get_transaction(db, transaction_id=transaction_id)
    if transaction is None:
        raise HTTPException(status_code=404, detail="交易不存在")
    return transaction


@router.put("/{transaction_id}", response_model=TransactionResponse)
async def update_existing_transaction(
    transaction_id: int,
    transaction_update: TransactionUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """更新交易"""
    transaction = update_transaction(
        db, transaction_id=transaction_id, transaction_update=transaction_update
    )
    if transaction is None:
        raise HTTPException(status_code=404, detail="交易不存在")
    return transaction


@router.delete("/{transaction_id}")
async def delete_existing_transaction(
    transaction_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """删除交易"""
    success = delete_transaction(db, transaction_id=transaction_id)
    if not success:
        raise HTTPException(status_code=404, detail="交易不存在")
    return {"message": "交易删除成功"}


@router.post("/search", response_model=List[TransactionResponse])
async def search_transactions_endpoint(
    filters: TransactionFilter,
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """搜索交易"""
    transactions = search_transactions(db, filters=filters, skip=skip, limit=limit)
    return transactions

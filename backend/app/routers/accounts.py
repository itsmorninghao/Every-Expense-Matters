from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from ..database import get_db
from ..auth import get_current_user
from ..crud import (
    create_account,
    get_accounts,
    get_account,
    update_account,
    delete_account,
    adjust_account_balance,
)
from ..schemas import (
    AccountCreate,
    AccountUpdate,
    AccountResponse,
    AccountBalanceAdjust,
)

router = APIRouter(prefix="/accounts", tags=["账户管理"])


@router.post("/", response_model=AccountResponse)
async def create_new_account(
    account: AccountCreate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """创建新账户"""
    return create_account(db=db, account=account)


@router.get("/", response_model=List[AccountResponse])
async def read_accounts(
    skip: int = 0,
    limit: int = 100,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """获取账户列表"""
    accounts = get_accounts(db, skip=skip, limit=limit)
    return accounts


@router.get("/{account_id}", response_model=AccountResponse)
async def read_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """根据ID获取账户"""
    account = get_account(db, account_id=account_id)
    if account is None:
        raise HTTPException(status_code=404, detail="账户不存在")
    return account


@router.put("/{account_id}", response_model=AccountResponse)
async def update_existing_account(
    account_id: int,
    account_update: AccountUpdate,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """更新账户"""
    account = update_account(db, account_id=account_id, account_update=account_update)
    if account is None:
        raise HTTPException(status_code=404, detail="账户不存在")
    return account


@router.delete("/{account_id}")
async def delete_existing_account(
    account_id: int,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """删除账户"""
    try:
        success = delete_account(db, account_id=account_id)
        if not success:
            raise HTTPException(status_code=404, detail="账户不存在")
        return {"message": "账户删除成功"}
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/{account_id}/adjust-balance", response_model=AccountResponse)
async def adjust_account_balance_endpoint(
    account_id: int,
    adjustment: AccountBalanceAdjust,
    db: Session = Depends(get_db),
    current_user: dict = Depends(get_current_user),
):
    """调整账户余额"""
    account = adjust_account_balance(db, account_id=account_id, adjustment=adjustment)
    if account is None:
        raise HTTPException(status_code=404, detail="账户不存在")
    return account

from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import date, datetime
from decimal import Decimal


class UserCreate(BaseModel):
    username: str = Field(..., min_length=3, max_length=50)
    password: str = Field(..., min_length=6)


class UserLogin(BaseModel):
    username: str
    password: str


class UserResponse(BaseModel):
    id: int
    username: str
    is_active: str
    created_at: datetime

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str


class AccountCreate(BaseModel):
    name: str = Field(..., min_length=1, max_length=100)
    type: str = Field(..., min_length=1, max_length=50)


class AccountUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=100)
    type: Optional[str] = Field(None, min_length=1, max_length=50)


class AccountResponse(BaseModel):
    id: int
    name: str
    type: str
    balance: Decimal
    created_at: datetime

    class Config:
        from_attributes = True


class AccountBalanceAdjust(BaseModel):
    new_balance: Decimal = Field(..., ge=0)
    reason: str = Field(..., min_length=1, max_length=255)
    adjustment_date: date = Field(..., description="调整日期")


class TransactionCreate(BaseModel):
    account_id: int
    amount: Decimal = Field(..., gt=0)
    type: str = Field(..., pattern="^(income|expense)$")
    category1: str = Field(..., min_length=1, max_length=50)
    category2: str = Field(..., min_length=1, max_length=50)
    category3: Optional[str] = Field("", max_length=50)
    description: Optional[str] = Field("", max_length=255)
    date: date


class TransactionUpdate(BaseModel):
    account_id: Optional[int] = None
    amount: Optional[Decimal] = Field(None, gt=0)
    type: Optional[str] = Field(None, pattern="^(income|expense)$")
    category1: Optional[str] = Field(None, min_length=1, max_length=50)
    category2: Optional[str] = Field(None, min_length=1, max_length=50)
    category3: Optional[str] = Field(None, max_length=50)
    description: Optional[str] = Field(None, max_length=255)
    date: Optional[date] = None


class TransactionResponse(BaseModel):
    id: int
    account_id: int
    amount: Decimal
    type: str
    category1: str
    category2: str
    category3: str
    description: str
    date: date
    created_at: datetime
    account_name: str

    class Config:
        from_attributes = True


class StatsResponse(BaseModel):
    total_balance: Decimal
    monthly_income: Decimal
    monthly_expense: Decimal
    monthly_net: Decimal


class CategoryStats(BaseModel):
    category1: str
    amount: Decimal


class TrendData(BaseModel):
    period: str
    income: Decimal
    expense: Decimal


class TransactionFilter(BaseModel):
    keyword: Optional[str] = None
    account_id: Optional[int] = None
    type: Optional[str] = Field(None, pattern="^(income|expense)$")
    category1: Optional[str] = None
    category2: Optional[str] = None
    category3: Optional[str] = None
    date_from: Optional[date] = None
    date_to: Optional[date] = None


class CategoryBase(BaseModel):
    name: str = Field(..., min_length=1, max_length=50)
    type: str = Field(..., pattern="^(income|expense)$")
    level: int = Field(..., ge=1, le=3)
    parent_id: Optional[int] = None
    is_active: bool = True


class CategoryCreate(CategoryBase):
    pass


class CategoryUpdate(BaseModel):
    name: Optional[str] = Field(None, min_length=1, max_length=50)
    type: Optional[str] = Field(None, pattern="^(income|expense)$")
    parent_id: Optional[int] = None
    is_active: Optional[bool] = None


class CategoryResponse(BaseModel):
    id: int
    name: str
    type: str
    level: int
    parent_id: Optional[int]
    is_active: bool
    created_at: datetime
    children: Optional[List["CategoryResponse"]] = []

    class Config:
        from_attributes = True


class CategoriesResponse(BaseModel):
    category1: List[str]
    category2: List[str]
    category3: List[str]


class HierarchicalCategoriesResponse(BaseModel):
    income: List[CategoryResponse]
    expense: List[CategoryResponse]


class BillItemData(BaseModel):
    """账单项目数据"""

    time: str
    type: str = Field(..., pattern="^(expense|income|transfer)$")
    amount: Decimal
    merchant: str
    description: Optional[str] = None


class BillRecognitionData(BaseModel):
    """账单识别结果数据"""

    items: List[BillItemData]


class BillRecognitionResponse(BaseModel):
    """账单识别响应"""

    id: int
    user_id: Optional[int] = None
    image_path: str
    status: str
    parsed_data: Optional[dict] = None
    created_at: datetime
    updated_at: datetime
    bill_items: List["BillItemResponse"] = []

    class Config:
        from_attributes = True


class BillItemResponse(BaseModel):
    """账单项目响应"""

    id: int
    bill_recognition_id: int
    time: str
    type: str
    amount: Decimal
    merchant: str
    description: Optional[str] = None
    is_confirmed: bool
    transaction_id: Optional[int] = None
    created_at: datetime
    category1_id: Optional[int] = None
    category2_id: Optional[int] = None
    category3_id: Optional[int] = None

    class Config:
        from_attributes = True


class BillItemUpdate(BaseModel):
    """账单项目更新"""

    time: Optional[str] = None
    type: Optional[str] = Field(None, pattern="^(expense|income|transfer)$")
    amount: Optional[Decimal] = None
    merchant: Optional[str] = None
    description: Optional[str] = None
    is_confirmed: Optional[bool] = None
    category1_id: Optional[int] = None
    category2_id: Optional[int] = None
    category3_id: Optional[int] = None


class BillItemsConfirm(BaseModel):
    """批量确认账单项目"""

    items: List[int]  # 账单项目ID列表
    account_id: int  # 目标账户ID


CategoryResponse.model_rebuild()
BillRecognitionResponse.model_rebuild()

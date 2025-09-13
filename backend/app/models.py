from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    Date,
    DECIMAL,
    ForeignKey,
    CheckConstraint,
    Boolean,
    Text,
    JSON,
)
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from .database import Base


class Category(Base):
    """分类模型"""

    __tablename__ = "categories"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(50), nullable=False)
    type = Column(String(20), nullable=False)  # 'income' 或 'expense'
    level = Column(Integer, nullable=False)  # 1=大类, 2=中类, 3=小类
    parent_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 约束
    __table_args__ = (
        CheckConstraint("type IN ('income', 'expense')", name="check_category_type"),
        CheckConstraint("level IN (1, 2, 3)", name="check_category_level"),
    )

    # 关系
    parent = relationship("Category", remote_side=[id], back_populates="children")
    children = relationship("Category", back_populates="parent")


class Account(Base):
    """账户模型"""

    __tablename__ = "accounts"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    type = Column(String(50), nullable=False)
    balance = Column(DECIMAL(10, 2), default=0)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 关系
    transactions = relationship("Transaction", back_populates="account")
    quick_transactions = relationship("QuickTransaction", back_populates="account")


class Transaction(Base):
    """交易模型"""

    __tablename__ = "transactions"

    id = Column(Integer, primary_key=True, index=True)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    amount = Column(DECIMAL(10, 2), nullable=False)
    type = Column(String(20), nullable=False)
    category1_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    category2_id = Column(Integer, ForeignKey("categories.id"), nullable=False)
    category3_id = Column(Integer, ForeignKey("categories.id"), nullable=True)
    # 保留旧字段用于兼容和显示
    category1 = Column(String(50), nullable=False)
    category2 = Column(String(50), nullable=False)
    category3 = Column(String(50), nullable=False, default="")
    description = Column(String(255), nullable=True)
    date = Column(Date, nullable=False)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 约束
    __table_args__ = (
        CheckConstraint("type IN ('income', 'expense')", name="check_transaction_type"),
    )

    # 关系
    account = relationship("Account", back_populates="transactions")
    category1_ref = relationship("Category", foreign_keys=[category1_id])
    category2_ref = relationship("Category", foreign_keys=[category2_id])
    category3_ref = relationship("Category", foreign_keys=[category3_id])


class BillRecognition(Base):
    """账单识别记录模型"""

    __tablename__ = "bill_recognitions"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, nullable=True)  # 保留字段用于未来扩展，但不关联users表
    image_path = Column(String(500), nullable=False)  # 存储图片路径
    raw_response = Column(Text, nullable=True)  # 原始AI响应
    parsed_data = Column(JSON, nullable=True)  # 解析后的JSON数据
    status = Column(
        String(20), nullable=False, default="pending"
    )  # pending, completed, failed
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    updated_at = Column(
        DateTime(timezone=True), server_default=func.now(), onupdate=func.now()
    )

    # 约束
    __table_args__ = (
        CheckConstraint(
            "status IN ('pending', 'completed', 'failed')",
            name="check_bill_recognition_status",
        ),
    )

    bill_items = relationship(
        "BillItem", back_populates="bill_recognition", cascade="all, delete-orphan"
    )


class QuickTransaction(Base):
    """快速交易模型"""

    __tablename__ = "quick_transactions"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    account_id = Column(Integer, ForeignKey("accounts.id"), nullable=False)
    amount = Column(DECIMAL(10, 2), nullable=False)
    type = Column(String(20), nullable=False)
    category1 = Column(String(50), nullable=False)
    category2 = Column(String(50), nullable=False)
    category3 = Column(String(50), nullable=False)
    description = Column(String(255), nullable=True)
    created_at = Column(DateTime(timezone=True), server_default=func.now())

    # 约束
    __table_args__ = (
        CheckConstraint(
            "type IN ('income', 'expense')", name="check_quick_transaction_type"
        ),
    )

    # 关系
    account = relationship("Account")


class BillItem(Base):
    """账单项目模型"""

    __tablename__ = "bill_items"

    id = Column(Integer, primary_key=True, index=True)
    bill_recognition_id = Column(
        Integer, ForeignKey("bill_recognitions.id"), nullable=False
    )
    time = Column(String(50), nullable=False)  # 时间字符串
    type = Column(String(20), nullable=False)  # expense, income, transfer
    amount = Column(DECIMAL(10, 2), nullable=False)
    merchant = Column(String(255), nullable=False)
    description = Column(String(500), nullable=True)  # 原始描述
    is_confirmed = Column(Boolean, default=False)  # 是否已确认
    transaction_id = Column(
        Integer, ForeignKey("transactions.id"), nullable=True
    )  # 关联的交易ID
    created_at = Column(DateTime(timezone=True), server_default=func.now())
    category1_id = Column(Integer, ForeignKey("categories.id"), nullable=True)  # 大类ID
    category2_id = Column(Integer, ForeignKey("categories.id"), nullable=True)  # 中类ID
    category3_id = Column(Integer, ForeignKey("categories.id"), nullable=True)  # 小类ID

    # 约束
    __table_args__ = (
        CheckConstraint(
            "type IN ('expense', 'income', 'transfer')", name="check_bill_item_type"
        ),
    )

    # 关系
    bill_recognition = relationship("BillRecognition", back_populates="bill_items")
    transaction = relationship("Transaction")
    category1 = relationship("Category", foreign_keys=[category1_id])
    category2 = relationship("Category", foreign_keys=[category2_id])
    category3 = relationship("Category", foreign_keys=[category3_id])

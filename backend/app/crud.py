from sqlalchemy.orm import Session
from sqlalchemy import func, and_, or_, case, cast, String
from typing import List, Optional
from datetime import date, datetime
from decimal import Decimal
from .models import Account, Transaction, Category, BillRecognition, BillItem
from .schemas import (
    AccountCreate,
    AccountUpdate,
    TransactionCreate,
    TransactionUpdate,
    TransactionFilter,
    AccountBalanceAdjust,
    CategoryCreate,
    CategoryUpdate,
    BillItemUpdate,
    BillRecognitionData,
)


def create_account(db: Session, account: AccountCreate) -> Account:
    """创建账户"""
    db_account = Account(name=account.name, type=account.type)
    db.add(db_account)
    db.commit()
    db.refresh(db_account)
    return db_account


def get_accounts(db: Session, skip: int = 0, limit: int = 100) -> List[Account]:
    """获取账户列表"""
    return db.query(Account).offset(skip).limit(limit).all()


def get_account(db: Session, account_id: int) -> Optional[Account]:
    """根据ID获取账户"""
    return db.query(Account).filter(Account.id == account_id).first()


def update_account(
    db: Session, account_id: int, account_update: AccountUpdate
) -> Optional[Account]:
    """更新账户"""
    db_account = db.query(Account).filter(Account.id == account_id).first()
    if db_account:
        if account_update.name is not None:
            db_account.name = account_update.name
        if account_update.type is not None:
            db_account.type = account_update.type
        db.commit()
        db.refresh(db_account)
    return db_account


def delete_account(db: Session, account_id: int) -> bool:
    """删除账户"""
    db_account = db.query(Account).filter(Account.id == account_id).first()
    if db_account:
        # 检查是否有交易记录
        transaction_count = (
            db.query(Transaction).filter(Transaction.account_id == account_id).count()
        )
        if transaction_count > 0:
            raise ValueError("无法删除有交易记录的账户")

        db.delete(db_account)
        db.commit()
        return True
    return False


def adjust_account_balance(
    db: Session, account_id: int, adjustment: AccountBalanceAdjust
) -> Optional[Account]:
    """调整账户余额"""
    db_account = db.query(Account).filter(Account.id == account_id).first()
    if not db_account:
        return None

    old_balance = db_account.balance
    new_balance = adjustment.new_balance
    balance_change = new_balance - old_balance

    # 更新账户余额
    db_account.balance = new_balance

    # 如果有余额变化，记录交易
    if balance_change != 0:
        transaction_type = "income" if balance_change > 0 else "expense"
        amount = abs(balance_change)
        description = f"余额调整: {adjustment.reason} (从 ¥{old_balance:.2f} 调整到 ¥{new_balance:.2f})"

        # 查找或创建分类
        category1 = find_or_create_category(db, "余额调整", transaction_type, 1, None)
        category2 = find_or_create_category(
            db, "手动调整", transaction_type, 2, category1.id
        )
        category3 = find_or_create_category(
            db, "余额修正", transaction_type, 3, category2.id
        )

        transaction = Transaction(
            account_id=account_id,
            amount=amount,
            type=transaction_type,
            category1_id=category1.id,
            category2_id=category2.id,
            category3_id=category3.id,
            category1="余额调整",
            category2="手动调整",
            category3="余额修正",
            description=description,
            date=adjustment.adjustment_date,
        )
        db.add(transaction)

    db.commit()
    db.refresh(db_account)
    return db_account


def create_transaction(db: Session, transaction: TransactionCreate) -> Transaction:
    """创建交易"""
    # 查找或创建分类
    category1 = find_or_create_category(
        db, transaction.category1, transaction.type, 1, None
    )
    category2 = find_or_create_category(
        db, transaction.category2, transaction.type, 2, category1.id
    )
    category3 = None
    if transaction.category3 and transaction.category3.strip():
        category3 = find_or_create_category(
            db, transaction.category3, transaction.type, 3, category2.id
        )

    db_transaction = Transaction(
        account_id=transaction.account_id,
        amount=transaction.amount,
        type=transaction.type,
        category1_id=category1.id,
        category2_id=category2.id,
        category3_id=category3.id if category3 else None,
        category1=transaction.category1,
        category2=transaction.category2,
        category3=transaction.category3 or "",
        description=transaction.description or "",
        date=transaction.date,
    )

    # 开始事务
    db.add(db_transaction)

    # 更新账户余额
    account = db.query(Account).filter(Account.id == transaction.account_id).first()
    if account:
        balance_change = (
            transaction.amount if transaction.type == "income" else -transaction.amount
        )
        account.balance += balance_change

    db.commit()
    db.refresh(db_transaction)

    # 添加account_name字段
    if account:
        db_transaction.account_name = account.name
    return db_transaction


def get_transactions(db: Session, skip: int = 0, limit: int = 50) -> List[Transaction]:
    """获取交易列表"""
    from sqlalchemy.orm import joinedload

    transactions = (
        db.query(Transaction)
        .options(joinedload(Transaction.account))
        .offset(skip)
        .limit(limit)
        .all()
    )

    # 添加account_name字段
    for transaction in transactions:
        transaction.account_name = transaction.account.name

    return transactions


def get_transaction(db: Session, transaction_id: int) -> Optional[Transaction]:
    """根据ID获取交易"""
    from sqlalchemy.orm import joinedload

    transaction = (
        db.query(Transaction)
        .options(joinedload(Transaction.account))
        .filter(Transaction.id == transaction_id)
        .first()
    )

    if transaction:
        transaction.account_name = transaction.account.name

    return transaction


def update_transaction(
    db: Session, transaction_id: int, transaction_update: TransactionUpdate
) -> Optional[Transaction]:
    """更新交易"""
    db_transaction = (
        db.query(Transaction).filter(Transaction.id == transaction_id).first()
    )
    if not db_transaction:
        return None

    # 恢复原交易对账户余额的影响
    old_account = (
        db.query(Account).filter(Account.id == db_transaction.account_id).first()
    )
    if old_account:
        old_balance_change = (
            db_transaction.amount
            if db_transaction.type == "income"
            else -db_transaction.amount
        )
        old_account.balance -= old_balance_change

    # 更新交易信息
    if transaction_update.account_id is not None:
        db_transaction.account_id = transaction_update.account_id
    if transaction_update.amount is not None:
        db_transaction.amount = transaction_update.amount
    if transaction_update.type is not None:
        db_transaction.type = transaction_update.type
    if transaction_update.category1 is not None:
        db_transaction.category1 = transaction_update.category1
    if transaction_update.category2 is not None:
        db_transaction.category2 = transaction_update.category2
    if transaction_update.category3 is not None:
        db_transaction.category3 = transaction_update.category3
    if transaction_update.description is not None:
        db_transaction.description = transaction_update.description
    if transaction_update.date is not None:
        db_transaction.date = transaction_update.date

    # 应用新交易对账户余额的影响
    new_account = (
        db.query(Account).filter(Account.id == db_transaction.account_id).first()
    )
    if new_account:
        new_balance_change = (
            db_transaction.amount
            if db_transaction.type == "income"
            else -db_transaction.amount
        )
        new_account.balance += new_balance_change

    db.commit()
    db.refresh(db_transaction)

    # 添加account_name字段
    if new_account:
        db_transaction.account_name = new_account.name

    return db_transaction


def delete_transaction(db: Session, transaction_id: int) -> bool:
    """删除交易"""
    db_transaction = (
        db.query(Transaction).filter(Transaction.id == transaction_id).first()
    )
    if not db_transaction:
        return False

    # 恢复账户余额
    account = db.query(Account).filter(Account.id == db_transaction.account_id).first()
    if account:
        balance_change = (
            db_transaction.amount
            if db_transaction.type == "income"
            else -db_transaction.amount
        )
        account.balance -= balance_change

    db.delete(db_transaction)
    db.commit()
    return True


def search_transactions(
    db: Session, filters: TransactionFilter, skip: int = 0, limit: int = 100
) -> List[Transaction]:
    """搜索交易"""
    query = db.query(Transaction).join(Account)

    # 应用筛选条件
    if filters.keyword:
        keyword = f"%{filters.keyword}%"
        query = query.filter(
            or_(
                Transaction.description.like(keyword),
                Transaction.category1.like(keyword),
                Transaction.category2.like(keyword),
                Transaction.category3.like(keyword),
                cast(Transaction.amount, String).like(keyword),
                Account.name.like(keyword),
            )
        )

    if filters.account_id:
        query = query.filter(Transaction.account_id == filters.account_id)

    if filters.type:
        query = query.filter(Transaction.type == filters.type)

    if filters.category1:
        query = query.filter(Transaction.category1 == filters.category1)

    if filters.category2:
        query = query.filter(Transaction.category2 == filters.category2)

    if filters.category3:
        query = query.filter(Transaction.category3 == filters.category3)

    if filters.date_from:
        query = query.filter(Transaction.date >= filters.date_from)

    if filters.date_to:
        query = query.filter(Transaction.date <= filters.date_to)

    from sqlalchemy.orm import joinedload

    transactions = (
        query.options(joinedload(Transaction.account))
        .order_by(Transaction.date.desc(), Transaction.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )

    # 添加account_name字段
    for transaction in transactions:
        transaction.account_name = transaction.account.name

    return transactions


def get_stats(db: Session) -> dict:
    """获取统计数据"""
    current_month = datetime.now().strftime("%Y-%m")

    # 总资产
    total_balance = db.query(func.sum(Account.balance)).scalar() or Decimal("0")

    # 本月收入
    monthly_income = db.query(func.sum(Transaction.amount)).filter(
        and_(
            Transaction.type == "income",
            func.strftime("%Y-%m", Transaction.date) == current_month,
        )
    ).scalar() or Decimal("0")

    # 本月支出
    monthly_expense = db.query(func.sum(Transaction.amount)).filter(
        and_(
            Transaction.type == "expense",
            func.strftime("%Y-%m", Transaction.date) == current_month,
        )
    ).scalar() or Decimal("0")

    return {
        "total_balance": total_balance,
        "monthly_income": monthly_income,
        "monthly_expense": monthly_expense,
        "monthly_net": monthly_income - monthly_expense,
    }


def get_expense_by_category(db: Session) -> List[dict]:
    """获取支出分类统计"""
    current_month = datetime.now().strftime("%Y-%m")

    results = (
        db.query(Transaction.category1, func.sum(Transaction.amount).label("amount"))
        .filter(
            and_(
                Transaction.type == "expense",
                func.strftime("%Y-%m", Transaction.date) == current_month,
            )
        )
        .group_by(Transaction.category1)
        .order_by(func.sum(Transaction.amount).desc())
        .all()
    )

    return [{"category1": r.category1, "amount": r.amount} for r in results]


def get_income_expense_trend(db: Session, period: str = "month") -> List[dict]:
    """获取收支趋势"""
    if period == "week":
        date_format = "date"
        date_condition = func.date(Transaction.date) >= func.date("now", "-7 days")
    elif period == "month":
        date_format = "strftime('%Y-%m-%d', date)"
        date_condition = func.date(Transaction.date) >= func.date("now", "-30 days")
    elif period == "year":
        date_format = "strftime('%Y-%m', date)"
        date_condition = func.date(Transaction.date) >= func.date("now", "-1 year")
    else:
        date_format = "strftime('%Y-%m-%d', date)"
        date_condition = func.date(Transaction.date) >= func.date("now", "-30 days")

    results = (
        db.query(
            func.strftime(date_format, Transaction.date).label("period"),
            func.sum(
                case((Transaction.type == "income", Transaction.amount), else_=0)
            ).label("income"),
            func.sum(
                case((Transaction.type == "expense", Transaction.amount), else_=0)
            ).label("expense"),
        )
        .filter(date_condition)
        .group_by(func.strftime(date_format, Transaction.date))
        .order_by("period")
        .all()
    )

    return [
        {"period": r.period, "income": r.income or 0, "expense": r.expense or 0}
        for r in results
    ]


def get_all_categories(db: Session) -> dict:
    """获取所有分类"""
    category1 = (
        db.query(Transaction.category1)
        .filter(Transaction.category1 != "")
        .distinct()
        .order_by(Transaction.category1)
        .all()
    )

    category2 = (
        db.query(Transaction.category2)
        .filter(Transaction.category2 != "")
        .distinct()
        .order_by(Transaction.category2)
        .all()
    )

    category3 = (
        db.query(Transaction.category3)
        .filter(Transaction.category3 != "")
        .distinct()
        .order_by(Transaction.category3)
        .all()
    )

    return {
        "category1": [c[0] for c in category1],
        "category2": [c[0] for c in category2],
        "category3": [c[0] for c in category3],
    }


def get_categories_by_type(db: Session, category1: str = None) -> dict:
    """根据大类获取相关分类"""
    if category1:
        category2 = (
            db.query(Transaction.category2)
            .filter(
                and_(Transaction.category1 == category1, Transaction.category2 != "")
            )
            .distinct()
            .order_by(Transaction.category2)
            .all()
        )

        category3 = (
            db.query(Transaction.category3)
            .filter(
                and_(Transaction.category1 == category1, Transaction.category3 != "")
            )
            .distinct()
            .order_by(Transaction.category3)
            .all()
        )

        return {
            "category2": [c[0] for c in category2],
            "category3": [c[0] for c in category3],
        }
    else:
        return get_all_categories(db)


def create_category(db: Session, category: CategoryCreate) -> Category:
    """创建分类"""
    db_category = Category(
        name=category.name,
        type=category.type,
        level=category.level,
        parent_id=category.parent_id,
        is_active=category.is_active,
    )
    db.add(db_category)
    db.commit()
    db.refresh(db_category)
    return db_category


def get_categories(
    db: Session,
    type_filter: str = None,
    level_filter: int = None,
    parent_id: int = None,
    skip: int = 0,
    limit: int = 100,
) -> List[Category]:
    """获取分类列表"""
    query = db.query(Category).filter(Category.is_active)

    if type_filter:
        query = query.filter(Category.type == type_filter)
    if level_filter:
        query = query.filter(Category.level == level_filter)
    if parent_id is not None:
        query = query.filter(Category.parent_id == parent_id)

    return query.order_by(Category.level, Category.name).offset(skip).limit(limit).all()


def get_category(db: Session, category_id: int) -> Optional[Category]:
    """根据ID获取分类"""
    return db.query(Category).filter(Category.id == category_id).first()


def get_category_by_name_and_parent(
    db: Session, name: str, type_: str, level: int, parent_id: int = None
) -> Optional[Category]:
    """根据名称、类型、级别和父级ID获取分类"""
    query = db.query(Category).filter(
        Category.name == name,
        Category.type == type_,
        Category.level == level,
        Category.is_active,
    )
    if parent_id is not None:
        query = query.filter(Category.parent_id == parent_id)
    else:
        query = query.filter(Category.parent_id.is_(None))

    return query.first()


def update_category(
    db: Session, category_id: int, category_update: CategoryUpdate
) -> Optional[Category]:
    """更新分类"""
    db_category = db.query(Category).filter(Category.id == category_id).first()
    if db_category:
        if category_update.name is not None:
            db_category.name = category_update.name
        if category_update.type is not None:
            db_category.type = category_update.type
        # level字段不允许修改，以保持层级关系的一致性
        if category_update.parent_id is not None:
            db_category.parent_id = category_update.parent_id
        if category_update.is_active is not None:
            db_category.is_active = category_update.is_active
        db.commit()
        db.refresh(db_category)
    return db_category


def delete_category(db: Session, category_id: int) -> bool:
    """删除分类（软删除）"""
    db_category = db.query(Category).filter(Category.id == category_id).first()
    if db_category:
        db_category.is_active = False
        db.commit()
        return True
    return False


def get_hierarchical_categories(db: Session) -> dict:
    """获取层级结构的分类"""
    # 获取所有活跃的分类
    categories = (
        db.query(Category)
        .filter(Category.is_active)
        .order_by(Category.level, Category.name)
        .all()
    )

    # 构建层级结构
    category_dict = {}
    for cat in categories:
        if cat.type not in category_dict:
            category_dict[cat.type] = []

        # 如果是顶级分类（level=1）
        if cat.level == 1:
            cat_data = {
                "id": cat.id,
                "name": cat.name,
                "type": cat.type,
                "level": cat.level,
                "parent_id": cat.parent_id,
                "is_active": cat.is_active,
                "created_at": cat.created_at,
                "children": [],
            }
            category_dict[cat.type].append(cat_data)

    # 添加子分类
    for cat in categories:
        if cat.level > 1 and cat.parent_id:
            # 找到父分类并添加到其children中
            for type_categories in category_dict.values():
                for parent_cat in type_categories:
                    if parent_cat["id"] == cat.parent_id:
                        cat_data = {
                            "id": cat.id,
                            "name": cat.name,
                            "type": cat.type,
                            "level": cat.level,
                            "parent_id": cat.parent_id,
                            "is_active": cat.is_active,
                            "created_at": cat.created_at,
                            "children": [],
                        }
                        parent_cat["children"].append(cat_data)
                        break
                    # 递归查找深层父分类
                    else:
                        for child_cat in parent_cat.get("children", []):
                            if child_cat["id"] == cat.parent_id:
                                cat_data = {
                                    "id": cat.id,
                                    "name": cat.name,
                                    "type": cat.type,
                                    "level": cat.level,
                                    "parent_id": cat.parent_id,
                                    "is_active": cat.is_active,
                                    "created_at": cat.created_at,
                                    "children": [],
                                }
                                child_cat["children"].append(cat_data)
                                break

    return {
        "income": category_dict.get("income", []),
        "expense": category_dict.get("expense", []),
    }


def find_or_create_category(
    db: Session, name: str, type_: str, level: int, parent_id: int = None
) -> Category:
    """查找或创建分类"""
    # 先尝试查找现有分类
    existing_category = get_category_by_name_and_parent(
        db, name, type_, level, parent_id
    )
    if existing_category:
        return existing_category

    # 如果不存在，创建新分类
    new_category = CategoryCreate(
        name=name, type=type_, level=level, parent_id=parent_id, is_active=True
    )
    return create_category(db, new_category)


def create_bill_recognition(db: Session, image_path: str) -> BillRecognition:
    """创建账单识别记录"""
    db_bill_recognition = BillRecognition(
        user_id=None, image_path=image_path, status="pending"
    )
    db.add(db_bill_recognition)
    db.commit()
    db.refresh(db_bill_recognition)
    return db_bill_recognition


def update_bill_recognition(
    db: Session,
    bill_recognition_id: int,
    status: str,
    raw_response: Optional[str] = None,
    parsed_data: Optional[dict] = None,
) -> Optional[BillRecognition]:
    """更新账单识别记录"""
    db_bill_recognition = (
        db.query(BillRecognition)
        .filter(BillRecognition.id == bill_recognition_id)
        .first()
    )

    if db_bill_recognition:
        db_bill_recognition.status = status
        if raw_response:
            db_bill_recognition.raw_response = raw_response
        if parsed_data:
            db_bill_recognition.parsed_data = parsed_data
        db_bill_recognition.updated_at = func.now()
        db.commit()
        db.refresh(db_bill_recognition)

    return db_bill_recognition


def get_bill_recognition(
    db: Session, bill_recognition_id: int
) -> Optional[BillRecognition]:
    """获取账单识别记录"""
    return (
        db.query(BillRecognition)
        .filter(BillRecognition.id == bill_recognition_id)
        .first()
    )


def get_bill_recognitions(
    db: Session, skip: int = 0, limit: int = 100
) -> List[BillRecognition]:
    """获取账单识别记录列表"""
    return (
        db.query(BillRecognition)
        .order_by(BillRecognition.created_at.desc())
        .offset(skip)
        .limit(limit)
        .all()
    )


def create_bill_items(
    db: Session, bill_recognition_id: int, items_data: BillRecognitionData
) -> List[BillItem]:
    """批量创建账单项目"""
    db_items = []
    for item_data in items_data.items:
        db_item = BillItem(
            bill_recognition_id=bill_recognition_id,
            time=item_data.time,
            type=item_data.type,
            amount=item_data.amount,
            merchant=item_data.merchant,
            description=item_data.description,
            is_confirmed=False,
        )
        db.add(db_item)
        db_items.append(db_item)

    db.commit()
    for item in db_items:
        db.refresh(item)

    return db_items


def get_bill_items(db: Session, bill_recognition_id: int) -> List[BillItem]:
    """获取账单项目列表"""
    return (
        db.query(BillItem)
        .filter(BillItem.bill_recognition_id == bill_recognition_id)
        .order_by(BillItem.created_at.asc())
        .all()
    )


def update_bill_item(
    db: Session, bill_item_id: int, item_update: BillItemUpdate
) -> Optional[BillItem]:
    """更新账单项目"""
    db_item = db.query(BillItem).filter(BillItem.id == bill_item_id).first()

    if db_item:
        if item_update.time is not None:
            db_item.time = item_update.time
        if item_update.type is not None:
            db_item.type = item_update.type
        if item_update.amount is not None:
            db_item.amount = item_update.amount
        if item_update.merchant is not None:
            db_item.merchant = item_update.merchant
        if item_update.description is not None:
            db_item.description = item_update.description
        if item_update.is_confirmed is not None:
            db_item.is_confirmed = item_update.is_confirmed
        if item_update.category1_id is not None:
            db_item.category1_id = item_update.category1_id
        if item_update.category2_id is not None:
            db_item.category2_id = item_update.category2_id
        if item_update.category3_id is not None:
            db_item.category3_id = item_update.category3_id

        db.commit()
        db.refresh(db_item)

    return db_item


def delete_bill_item(db: Session, bill_item_id: int) -> bool:
    """删除账单项目"""
    db_item = db.query(BillItem).filter(BillItem.id == bill_item_id).first()
    if db_item:
        db.delete(db_item)
        db.commit()
        return True
    return False


def confirm_bill_items_to_transactions(
    db: Session, bill_item_ids: List[int], account_id: int
) -> List[Transaction]:
    """将确认的账单项目转换为交易记录"""
    # 获取账单项目
    bill_items = db.query(BillItem).filter(BillItem.id.in_(bill_item_ids)).all()

    # 获取或创建默认分类
    default_category = find_or_create_category(db, "其他", "expense", 1)

    transactions = []
    for item in bill_items:
        # 解析时间
        try:
            transaction_date = datetime.strptime(item.time, "%Y-%m-%d %H:%M").date()
        except ValueError:
            # 如果时间格式不正确，使用当前日期
            transaction_date = date.today()

        # 获取分类信息
        category1_name = default_category.name
        category2_name = default_category.name
        category3_name = ""

        if item.category1_id:
            category1 = (
                db.query(Category).filter(Category.id == item.category1_id).first()
            )
            if category1:
                category1_name = category1.name

                if item.category2_id:
                    category2 = (
                        db.query(Category)
                        .filter(Category.id == item.category2_id)
                        .first()
                    )
                    if category2:
                        category2_name = category2.name

                        if item.category3_id:
                            category3 = (
                                db.query(Category)
                                .filter(Category.id == item.category3_id)
                                .first()
                            )
                            if category3:
                                category3_name = category3.name

        # 构建描述，只包含商户信息，不包含分类信息
        description = item.merchant
        if item.description and item.description.strip():
            # 如果描述不为空且不包含分类信息（不包含">"符号），则添加到描述中
            if ">" not in item.description:
                description = f"{item.merchant} - {item.description}".strip(" - ")

        # 创建交易记录
        transaction_data = TransactionCreate(
            account_id=account_id,
            amount=abs(item.amount),
            type=item.type if item.type in ["income", "expense"] else "expense",
            category1=category1_name,
            category2=category2_name,
            category3=category3_name,
            description=description,
            date=transaction_date,
        )

        transaction = create_transaction(db, transaction_data)
        transactions.append(transaction)

        # 更新账单项目状态
        item.is_confirmed = True
        item.transaction_id = transaction.id

    db.commit()
    return transactions

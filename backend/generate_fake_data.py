#!/usr/bin/env python3
"""
生成假数据脚本
用于在数据库中插入一些测试数据
"""

import random
import sys
from datetime import datetime, date, timedelta
from decimal import Decimal
from typing import List, Dict

# 添加项目路径到sys.path
sys.path.append('.')

from app.database import SessionLocal, engine
from app.models import Category, Account, Transaction, QuickTransaction, BillRecognition, BillItem
from app.database import Base

# 创建所有表
Base.metadata.create_all(bind=engine)

# 假数据配置
FAKE_DATA_CONFIG = {
    "accounts_count": 5,
    "transactions_count": 200,
    "quick_transactions_count": 10,
    "bill_recognitions_count": 5,
    "bill_items_per_recognition": 8,
}

# 账户类型
ACCOUNT_TYPES = [
    "银行卡", "支付宝", "微信", "现金", "信用卡"
]

# 账户名称
ACCOUNT_NAMES = [
    "招商银行储蓄卡", "建设银行信用卡", "支付宝余额", "微信零钱", "现金钱包",
    "工商银行储蓄卡", "中国银行信用卡", "花呗", "京东白条", "现金"
]

# 收入分类数据
INCOME_CATEGORIES = {
    "工资收入": {
        "基本工资": ["月薪", "奖金", "提成"],
        "兼职收入": ["家教", "写作", "设计"],
        "投资收入": ["股票分红", "基金收益", "利息收入"]
    },
    "其他收入": {
        "礼金收入": ["红包", "礼金", "压岁钱"],
        "退款收入": ["退货退款", "服务退款"],
        "其他": ["捡到钱", "中奖", "其他"]
    }
}

# 支出分类数据
EXPENSE_CATEGORIES = {
    "餐饮": {
        "正餐": ["早餐", "午餐", "晚餐", "夜宵"],
        "零食": ["水果", "饮料", "零食", "甜品"],
        "外卖": ["美团外卖", "饿了么", "其他外卖"]
    },
    "交通": {
        "公共交通": ["地铁", "公交", "出租车", "网约车"],
        "私家车": ["加油", "停车费", "过路费", "保养"],
        "其他": ["共享单车", "火车票", "飞机票"]
    },
    "购物": {
        "服装": ["上衣", "裤子", "鞋子", "配饰"],
        "数码": ["手机", "电脑", "配件", "软件"],
        "日用品": ["洗护用品", "清洁用品", "生活用品"]
    },
    "娱乐": {
        "电影": ["电影票", "爆米花", "饮料"],
        "游戏": ["游戏充值", "游戏设备", "游戏周边"],
        "旅游": ["住宿", "门票", "交通", "餐饮"]
    },
    "医疗": {
        "看病": ["挂号费", "药费", "检查费"],
        "保健": ["体检", "保健品", "健身"],
        "其他": ["急救", "住院", "手术"]
    },
    "教育": {
        "学费": ["学费", "书本费", "考试费"],
        "培训": ["培训班", "网课", "技能培训"],
        "其他": ["文具", "学习用品", "教育软件"]
    },
    "居住": {
        "房租": ["房租", "水电费", "物业费"],
        "装修": ["装修材料", "家具", "家电"],
        "其他": ["维修", "清洁", "搬家"]
    }
}

# 商户名称
MERCHANTS = [
    "星巴克", "麦当劳", "肯德基", "海底捞", "美团外卖", "饿了么",
    "滴滴出行", "高德地图", "支付宝", "微信支付", "淘宝", "京东",
    "拼多多", "天猫", "苏宁易购", "国美", "沃尔玛", "家乐福",
    "永辉超市", "华润万家", "7-11", "全家", "罗森", "中石化",
    "中石油", "中国移动", "中国联通", "中国电信", "腾讯", "网易",
    "百度", "字节跳动", "阿里巴巴", "华为", "小米", "OPPO",
    "vivo", "苹果", "三星", "联想", "戴尔", "惠普"
]

# 交易描述模板
TRANSACTION_DESCRIPTIONS = {
    "income": [
        "工资到账", "奖金发放", "兼职收入", "投资分红", "利息收入",
        "红包收入", "退款到账", "其他收入", "礼金", "奖金"
    ],
    "expense": [
        "购买商品", "餐饮消费", "交通费用", "娱乐支出", "医疗费用",
        "教育支出", "居住费用", "购物消费", "服务费用", "其他支出"
    ]
}


def create_categories(db):
    """创建分类数据"""
    print("正在创建分类数据...")
    
    # 创建收入分类
    for main_cat, sub_cats in INCOME_CATEGORIES.items():
        # 创建大类
        main_category = Category(
            name=main_cat,
            type="income",
            level=1,
            parent_id=None
        )
        db.add(main_category)
        db.flush()  # 获取ID
        
        for sub_cat, sub_sub_cats in sub_cats.items():
            # 创建中类
            sub_category = Category(
                name=sub_cat,
                type="income",
                level=2,
                parent_id=main_category.id
            )
            db.add(sub_category)
            db.flush()
            
            for sub_sub_cat in sub_sub_cats:
                # 创建小类
                sub_sub_category = Category(
                    name=sub_sub_cat,
                    type="income",
                    level=3,
                    parent_id=sub_category.id
                )
                db.add(sub_sub_category)
    
    # 创建支出分类
    for main_cat, sub_cats in EXPENSE_CATEGORIES.items():
        # 创建大类
        main_category = Category(
            name=main_cat,
            type="expense",
            level=1,
            parent_id=None
        )
        db.add(main_category)
        db.flush()
        
        for sub_cat, sub_sub_cats in sub_cats.items():
            # 创建中类
            sub_category = Category(
                name=sub_cat,
                type="expense",
                level=2,
                parent_id=main_category.id
            )
            db.add(sub_category)
            db.flush()
            
            for sub_sub_cat in sub_sub_cats:
                # 创建小类
                sub_sub_category = Category(
                    name=sub_sub_cat,
                    type="expense",
                    level=3,
                    parent_id=sub_category.id
                )
                db.add(sub_sub_category)
    
    db.commit()
    print("分类数据创建完成")


def create_accounts(db):
    """创建账户数据"""
    print("正在创建账户数据...")
    
    accounts = []
    for i in range(FAKE_DATA_CONFIG["accounts_count"]):
        account_type = random.choice(ACCOUNT_TYPES)
        account_name = random.choice(ACCOUNT_NAMES)
        
        # 生成随机余额
        balance = Decimal(str(round(random.uniform(100, 50000), 2)))
        
        account = Account(
            name=f"{account_name}_{i+1}",
            type=account_type,
            balance=balance
        )
        db.add(account)
        accounts.append(account)
    
    db.commit()
    print(f"创建了 {len(accounts)} 个账户")
    return accounts


def get_categories_by_type(db, category_type: str, level: int = None):
    """根据类型和级别获取分类"""
    query = db.query(Category).filter(Category.type == category_type)
    if level:
        query = query.filter(Category.level == level)
    return query.all()


def create_transactions(db, accounts: List[Account]):
    """创建交易数据"""
    print("正在创建交易数据...")
    
    # 获取所有分类
    income_categories = get_categories_by_type(db, "income")
    expense_categories = get_categories_by_type(db, "expense")
    
    # 按级别分组
    income_level1 = [c for c in income_categories if c.level == 1]
    income_level2 = [c for c in income_categories if c.level == 2]
    income_level3 = [c for c in income_categories if c.level == 3]
    
    expense_level1 = [c for c in expense_categories if c.level == 1]
    expense_level2 = [c for c in expense_categories if c.level == 2]
    expense_level3 = [c for c in expense_categories if c.level == 3]
    
    transactions = []
    start_date = date.today() - timedelta(days=365)  # 一年前开始
    
    for i in range(FAKE_DATA_CONFIG["transactions_count"]):
        # 随机选择账户
        account = random.choice(accounts)
        
        # 随机选择交易类型（70%支出，30%收入）
        transaction_type = "expense" if random.random() < 0.7 else "income"
        
        # 根据类型选择分类
        if transaction_type == "income":
            level1_cats = income_level1
            level2_cats = income_level2
            level3_cats = income_level3
            amount = Decimal(str(round(random.uniform(100, 10000), 2)))
        else:
            level1_cats = expense_level1
            level2_cats = expense_level2
            level3_cats = expense_level3
            amount = Decimal(str(round(random.uniform(10, 2000), 2)))
        
        # 选择分类
        category1 = random.choice(level1_cats)
        category2 = random.choice([c for c in level2_cats if c.parent_id == category1.id])
        category3 = random.choice([c for c in level3_cats if c.parent_id == category2.id])
        
        # 生成随机日期
        random_days = random.randint(0, 365)
        transaction_date = start_date + timedelta(days=random_days)
        
        # 生成描述
        description = random.choice(TRANSACTION_DESCRIPTIONS[transaction_type])
        if random.random() < 0.3:  # 30%概率添加商户信息
            merchant = random.choice(MERCHANTS)
            description = f"{merchant} - {description}"
        
        transaction = Transaction(
            account_id=account.id,
            amount=amount,
            type=transaction_type,
            category1_id=category1.id,
            category2_id=category2.id,
            category3_id=category3.id,
            category1=category1.name,
            category2=category2.name,
            category3=category3.name,
            description=description,
            date=transaction_date
        )
        
        db.add(transaction)
        transactions.append(transaction)
    
    db.commit()
    print(f"创建了 {len(transactions)} 条交易记录")
    return transactions


def create_quick_transactions(db, accounts: List[Account]):
    """创建快速交易数据"""
    print("正在创建快速交易数据...")
    
    # 获取支出分类
    expense_categories = get_categories_by_type(db, "expense")
    expense_level1 = [c for c in expense_categories if c.level == 1]
    expense_level2 = [c for c in expense_categories if c.level == 2]
    expense_level3 = [c for c in expense_categories if c.level == 3]
    
    quick_transactions = []
    
    for i in range(FAKE_DATA_CONFIG["quick_transactions_count"]):
        account = random.choice(accounts)
        amount = Decimal(str(round(random.uniform(10, 500), 2)))
        
        # 选择分类
        category1 = random.choice(expense_level1)
        category2 = random.choice([c for c in expense_level2 if c.parent_id == category1.id])
        category3 = random.choice([c for c in expense_level3 if c.parent_id == category2.id])
        
        quick_transaction = QuickTransaction(
            name=f"快速交易_{i+1}",
            account_id=account.id,
            amount=amount,
            type="expense",
            category1=category1.name,
            category2=category2.name,
            category3=category3.name,
            description=f"快速交易描述_{i+1}"
        )
        
        db.add(quick_transaction)
        quick_transactions.append(quick_transaction)
    
    db.commit()
    print(f"创建了 {len(quick_transactions)} 条快速交易记录")
    return quick_transactions


def create_bill_recognitions(db):
    """创建账单识别数据"""
    print("正在创建账单识别数据...")
    
    bill_recognitions = []
    
    for i in range(FAKE_DATA_CONFIG["bill_recognitions_count"]):
        # 生成随机图片路径
        image_path = f"uploads/bill_{i+1}_{random.randint(1000, 9999)}.jpg"
        
        # 生成原始响应数据
        raw_response = f"""
        {{
            "transactions": [
                {{
                    "time": "2024-01-{random.randint(1, 28):02d} 10:30:00",
                    "type": "expense",
                    "amount": {random.uniform(10, 200):.2f},
                    "merchant": "{random.choice(MERCHANTS)}",
                    "description": "购买商品"
                }},
                {{
                    "time": "2024-01-{random.randint(1, 28):02d} 12:15:00",
                    "type": "expense",
                    "amount": {random.uniform(20, 100):.2f},
                    "merchant": "{random.choice(MERCHANTS)}",
                    "description": "餐饮消费"
                }}
            ]
        }}
        """
        
        # 生成解析后的数据
        parsed_data = {
            "transactions": [
                {
                    "time": f"2024-01-{random.randint(1, 28):02d} 10:30:00",
                    "type": "expense",
                    "amount": round(random.uniform(10, 200), 2),
                    "merchant": random.choice(MERCHANTS),
                    "description": "购买商品"
                },
                {
                    "time": f"2024-01-{random.randint(1, 28):02d} 12:15:00",
                    "type": "expense",
                    "amount": round(random.uniform(20, 100), 2),
                    "merchant": random.choice(MERCHANTS),
                    "description": "餐饮消费"
                }
            ]
        }
        
        bill_recognition = BillRecognition(
            image_path=image_path,
            raw_response=raw_response,
            parsed_data=parsed_data,
            status="completed"
        )
        
        db.add(bill_recognition)
        db.flush()  # 获取ID
        
        # 创建对应的账单项目
        for j in range(FAKE_DATA_CONFIG["bill_items_per_recognition"]):
            bill_item = BillItem(
                bill_recognition_id=bill_recognition.id,
                time=f"2024-01-{random.randint(1, 28):02d} {random.randint(8, 22):02d}:{random.randint(0, 59):02d}:00",
                type="expense",
                amount=Decimal(str(round(random.uniform(5, 300), 2))),
                merchant=random.choice(MERCHANTS),
                description=f"账单项目_{j+1}",
                is_confirmed=random.choice([True, False])
            )
            db.add(bill_item)
        
        bill_recognitions.append(bill_recognition)
    
    db.commit()
    print(f"创建了 {len(bill_recognitions)} 条账单识别记录")
    return bill_recognitions


def main():
    """主函数"""
    print("开始生成假数据...")
    print("=" * 50)
    
    # 创建数据库会话
    db = SessionLocal()
    
    try:
        # 检查是否已有数据
        existing_categories = db.query(Category).count()
        if existing_categories > 0:
            print("检测到数据库中已有分类数据，跳过分类创建")
        else:
            # 创建分类数据
            create_categories(db)
        
        # 创建账户数据
        accounts = create_accounts(db)
        
        # 创建交易数据
        transactions = create_transactions(db, accounts)
        
        # 创建快速交易数据
        quick_transactions = create_quick_transactions(db, accounts)
        
        # 创建账单识别数据
        bill_recognitions = create_bill_recognitions(db)
        
        print("=" * 50)
        print("假数据生成完成！")
        print(f"账户数量: {len(accounts)}")
        print(f"交易记录: {len(transactions)}")
        print(f"快速交易: {len(quick_transactions)}")
        print(f"账单识别: {len(bill_recognitions)}")
        
    except Exception as e:
        print(f"生成假数据时出错: {e}")
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    main()

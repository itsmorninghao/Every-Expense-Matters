#!/usr/bin/env python3
"""
分类数据初始化脚本
用于快速在数据库中创建常用的分类数据
"""

import sys
from pathlib import Path

# 添加项目根目录到Python路径
project_root = Path(__file__).parent
sys.path.insert(0, str(project_root))

from app.database import SessionLocal
from app.models import Category
from app.crud import create_category
from app.schemas import CategoryCreate


def init_categories():
    """初始化分类数据"""
    db = SessionLocal()
    try:
        # 检查是否已有分类数据
        existing_categories = db.query(Category).count()
        if existing_categories > 0:
            # 删除现有分类
            db.query(Category).delete()
            db.commit()

        # 定义分类数据
        categories_data = [
            # 支出大类
            {
                "name": "餐饮",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "早餐",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "包子", "type": "expense", "level": 3},
                            {"name": "豆浆", "type": "expense", "level": 3},
                            {"name": "油条", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "午餐",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "快餐", "type": "expense", "level": 3},
                            {"name": "外卖", "type": "expense", "level": 3},
                            {"name": "食堂", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "晚餐",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "家常菜", "type": "expense", "level": 3},
                            {"name": "火锅", "type": "expense", "level": 3},
                            {"name": "烧烤", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "零食",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "水果", "type": "expense", "level": 3},
                            {"name": "饮料", "type": "expense", "level": 3},
                            {"name": "甜品", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "交通",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "公共交通",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "地铁", "type": "expense", "level": 3},
                            {"name": "公交", "type": "expense", "level": 3},
                            {"name": "出租车", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "私家车",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "油费", "type": "expense", "level": 3},
                            {"name": "停车费", "type": "expense", "level": 3},
                            {"name": "保养", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "其他",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "共享单车", "type": "expense", "level": 3},
                            {"name": "高铁", "type": "expense", "level": 3},
                            {"name": "飞机", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "购物",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "服装",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "上衣", "type": "expense", "level": 3},
                            {"name": "裤子", "type": "expense", "level": 3},
                            {"name": "鞋子", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "日用品",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "洗护用品", "type": "expense", "level": 3},
                            {"name": "清洁用品", "type": "expense", "level": 3},
                            {"name": "纸巾", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "数码",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "手机", "type": "expense", "level": 3},
                            {"name": "电脑", "type": "expense", "level": 3},
                            {"name": "配件", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "居住",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "房租",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "月租", "type": "expense", "level": 3},
                            {"name": "押金", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "水电费",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "电费", "type": "expense", "level": 3},
                            {"name": "水费", "type": "expense", "level": 3},
                            {"name": "燃气费", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "物业费",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "管理费", "type": "expense", "level": 3},
                            {"name": "维修费", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "医疗",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "看病",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "挂号费", "type": "expense", "level": 3},
                            {"name": "药费", "type": "expense", "level": 3},
                            {"name": "检查费", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "保健",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "体检", "type": "expense", "level": 3},
                            {"name": "保健品", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "娱乐",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "电影",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "电影票", "type": "expense", "level": 3},
                            {"name": "爆米花", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "游戏",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "游戏充值", "type": "expense", "level": 3},
                            {"name": "游戏设备", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "旅游",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "住宿", "type": "expense", "level": 3},
                            {"name": "门票", "type": "expense", "level": 3},
                            {"name": "纪念品", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "教育",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "学费",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "课程费", "type": "expense", "level": 3},
                            {"name": "书本费", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "培训",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "技能培训", "type": "expense", "level": 3},
                            {"name": "语言培训", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "其他",
                "type": "expense",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "礼金",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "红包", "type": "expense", "level": 3},
                            {"name": "礼品", "type": "expense", "level": 3},
                        ],
                    },
                    {
                        "name": "保险",
                        "type": "expense",
                        "level": 2,
                        "children": [
                            {"name": "医疗保险", "type": "expense", "level": 3},
                            {"name": "车险", "type": "expense", "level": 3},
                        ],
                    },
                ],
            },
            # 收入大类
            {
                "name": "工资",
                "type": "income",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "基本工资",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "月薪", "type": "income", "level": 3},
                            {"name": "年终奖", "type": "income", "level": 3},
                        ],
                    },
                    {
                        "name": "奖金",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "绩效奖", "type": "income", "level": 3},
                            {"name": "项目奖", "type": "income", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "投资",
                "type": "income",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "股票",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "股息", "type": "income", "level": 3},
                            {"name": "分红", "type": "income", "level": 3},
                        ],
                    },
                    {
                        "name": "基金",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "基金收益", "type": "income", "level": 3},
                        ],
                    },
                    {
                        "name": "理财",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "银行理财", "type": "income", "level": 3},
                            {"name": "余额宝", "type": "income", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "兼职",
                "type": "income",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "副业",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "写作", "type": "income", "level": 3},
                            {"name": "设计", "type": "income", "level": 3},
                        ],
                    },
                    {
                        "name": "临时工作",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "家教", "type": "income", "level": 3},
                            {"name": "代驾", "type": "income", "level": 3},
                        ],
                    },
                ],
            },
            {
                "name": "其他收入",
                "type": "income",
                "level": 1,
                "parent_id": None,
                "children": [
                    {
                        "name": "礼金",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "红包", "type": "income", "level": 3},
                            {"name": "礼品", "type": "income", "level": 3},
                        ],
                    },
                    {
                        "name": "退款",
                        "type": "income",
                        "level": 2,
                        "children": [
                            {"name": "商品退款", "type": "income", "level": 3},
                            {"name": "服务退款", "type": "income", "level": 3},
                        ],
                    },
                ],
            },
        ]

        # 递归创建分类
        def create_category_recursive(category_data, parent_id=None):
            """递归创建分类"""
            # 创建当前分类
            category_create = CategoryCreate(
                name=category_data["name"],
                type=category_data["type"],
                level=category_data["level"],
                parent_id=parent_id,
                is_active=True,
            )

            created_category = create_category(db, category_create)

            # 递归创建子分类
            if "children" in category_data:
                for child_data in category_data["children"]:
                    create_category_recursive(child_data, created_category.id)

            return created_category

        for category_data in categories_data:
            create_category_recursive(category_data)

    except Exception:
        db.rollback()
        raise
    finally:
        db.close()


if __name__ == "__main__":
    init_categories()


# Every-Expense-Matters

> 一个现代化的个人财务管理系统，集成AI账单识别功能

[English](README_EN.md) | 中文

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://python.org)
[![React](https://img.shields.io/badge/React-18.2.0-blue.svg)](https://reactjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-green.svg)](https://fastapi.tiangolo.com)

## ✨ 项目特色

- 🤖 **AI智能识别**: 上传微信、支付宝账单截图，AI自动识别交易信息
- 📊 **数据可视化**: 丰富的图表展示，收支趋势一目了然
- 🏦 **多账户管理**: 支持银行卡、支付宝、微信等多种账户类型
- 📱 **响应式设计**: 完美适配桌面端和移动端
- 🔒 **安全可靠**: JWT认证，数据本地存储
- ⚡ **快速部署**: Docker一键部署，开箱即用

## 🖼️ 页面展示

![仪表盘](./docs/images/home.png)
![登录](./docs/images/login.png)
![交易记录](./docs/images/transaction.png)
![账单管理](./docs/images/bill_management.png)
![添加交易](./docs/images/add_transaction.png)
![分类管理](./docs/images/category_management.png)
![账单识别](./docs/images/bill_recognition.png)

## 🚀 快速开始

### 环境要求

- Docker & Docker Compose
- 硅基流动API密钥（用于账单识别功能）

### 一键部署

1. **克隆项目**
```bash
git clone https://github.com/itsmorninghao/Every-Expense-Matters.git
cd Every-Expense-Matters
```

2. **配置环境变量**
```bash
# 复制环境变量模板
cp backend/.env.example backend/.env

# 编辑环境变量文件
vim backend/.env
```

在 `.env` 文件中配置以下内容：
```env
# 硅基流动API配置
SILICONFLOW_API_KEY=your_api_key_here
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1

# 应用配置
SECRET_KEY=your-secret-key-here
DEBUG=True

# 管理员账户
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_password_here
```

3. **初始化数据库**
```bash
# 启动服务
docker-compose up -d

# 等待服务启动完成后，初始化分类数据
docker-compose exec backend python init_categories.py
```

4. **访问应用**
- 前端界面: http://localhost:3000
- API文档: http://localhost:8001/docs
- 默认账户: admin / your_password_here

## 📋 功能特性

### 🏠 仪表板
- 总资产概览
- 月度收支统计
- 支出分类饼图
- 收支趋势图表（支持周/月/年视图）

### 💰 交易管理
- 添加收入/支出记录
- 三级分类系统（大类-中类-小类）
- 交易搜索和筛选
- 批量编辑和删除

### 🏦 账户管理
- 多账户支持
- 账户余额管理
- 余额调整记录

### 🤖 智能账单识别
- 支持微信、支付宝等主流支付应用截图
- AI自动识别交易时间、金额、商户信息
- 批量确认和导入交易记录
- 支持手动编辑识别结果

### 📊 分类管理
- 预置常用分类（餐饮、交通、购物等）
- 支持自定义分类
- 三级分类层级结构

## 🛠️ 技术栈

### 后端
- **FastAPI**: 现代化的Python Web框架
- **SQLAlchemy**: ORM数据库操作
- **Alembic**: 数据库迁移管理
- **JWT**: 用户认证
- **硅基流动API**: AI账单识别

### 前端
- **React 18**: 用户界面框架
- **TypeScript**: 类型安全的JavaScript
- **React Bootstrap**: UI组件库
- **Chart.js**: 数据可视化
- **React Query**: 状态管理和数据获取

### 部署
- **Docker**: 容器化部署
- **Docker Compose**: 多服务编排
- **SQLite**: 轻量级数据库（可扩展）

## 📁 项目结构

```
Every-Expense-Matters/
├── backend/                 # 后端服务
│   ├── app/
│   │   ├── routers/        # API路由
│   │   ├── services/       # 业务服务
│   │   ├── models.py       # 数据模型
│   │   ├── schemas.py      # Pydantic模型
│   │   └── main.py         # 应用入口
│   ├── requirements.txt    # Python依赖
│   └── Dockerfile         # 后端容器配置
├── frontend/               # 前端应用
│   ├── src/
│   │   ├── components/     # React组件
│   │   ├── pages/         # 页面组件
│   │   ├── services/      # API服务
│   │   └── types/         # TypeScript类型
│   ├── package.json       # Node.js依赖
│   └── Dockerfile        # 前端容器配置
├── docker-compose.yml     # 服务编排配置
└── README.md             # 项目说明
```

## 🔧 开发指南

### 本地开发

1. **后端开发**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

2. **前端开发**
```bash
cd frontend
npm install
npm run dev
```

### 数据库迁移

```bash
# 进入后端容器
docker-compose exec backend bash

# 生成迁移文件
alembic revision --autogenerate -m "描述"

# 执行迁移
alembic upgrade head
```

### 初始化分类数据

```bash
# 初始化预置分类（餐饮、交通、购物等）
docker-compose exec backend python init_categories.py

# 或者手动进入容器执行
docker-compose exec backend bash
python init_categories.py
```

### API文档

启动服务后访问 http://localhost:8001/docs 查看完整的API文档。

## 🔐 安全说明

- 使用JWT Token进行用户认证
- 支持HTTPS部署（生产环境推荐）
- 数据本地存储，保护隐私
- 文件上传大小限制（10MB）
- 支持的文件类型验证

## 🤝 贡献指南

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 开启 Pull Request

## 📝 更新日志

### v2.0.0
- ✨ 新增AI账单识别功能
- 🎨 全新UI设计
- 📊 增强数据可视化
- 🔧 优化性能

### v1.0.0
- 🎉 初始版本发布
- 💰 基础交易管理
- 📊 简单统计功能

## 📄 许可证

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。

## 👨‍💻 作者

**Chen Hao** - [GitHub](https://github.com/itsmorninghao)

## 🙏 致谢

- [FastAPI](https://fastapi.tiangolo.com/) - 优秀的Python Web框架
- [React](https://reactjs.org/) - 强大的前端框架
- [硅基流动](https://siliconflow.cn/) - AI能力支持
- [Bootstrap](https://getbootstrap.com/) - UI组件库

## ⚠️ 注意事项

**前端开发说明**: 由于作者主要专注于后端开发，前端部分可能存在一些问题，界面可能不够美观。如果您在使用过程中发现前端相关的问题，欢迎提交 Issue 或 Pull Request 来帮助改进。

## 📞 支持

如果你觉得这个项目对你有帮助，请给个 ⭐ Star 支持一下！

如有问题或建议，欢迎提交 [Issue](https://github.com/itsmorninghao/Every-Expense-Matters/issues)。

---

**让每一笔支出都有意义** 💰

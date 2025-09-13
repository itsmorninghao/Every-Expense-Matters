# Every-Expense-Matters

> A modern personal finance management system with AI-powered bill recognition

English | [中文](README.md)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Python](https://img.shields.io/badge/Python-3.8+-blue.svg)](https://python.org)
[![React](https://img.shields.io/badge/React-18.2.0-blue.svg)](https://reactjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104.1-green.svg)](https://fastapi.tiangolo.com)

## ✨ Features

- 🤖 **AI-Powered Recognition**: Upload WeChat, Alipay bill screenshots for automatic transaction recognition
- 📊 **Data Visualization**: Rich charts and graphs for clear financial insights
- 🏦 **Multi-Account Management**: Support for bank cards, Alipay, WeChat, and other account types
- 📱 **Responsive Design**: Perfect adaptation for desktop and mobile devices
- 🔒 **Secure & Reliable**: JWT authentication with local data storage
- ⚡ **Quick Deployment**: One-click Docker deployment, ready to use

## 🖼️ Screenshots

![Dashboard](./docs/images/home.png)
![Login](./docs/images/login.png)
![Transactions](./docs/images/transaction.png)
![Bill Management](./docs/images/bill_management.png)
![Add Transaction](./docs/images/add_transaction.png)
![Category Management](./docs/images/category_management.png)
![Bill Recognition](./docs/images/bill_recognition.png)

## 🚀 Quick Start

### Requirements

- Docker & Docker Compose
- SiliconFlow API key (for bill recognition feature)

### One-Click Deployment

1. **Clone the repository**
```bash
git clone https://github.com/itsmorninghao/Every-Expense-Matters.git
cd Every-Expense-Matters
```

2. **Configure environment variables**
```bash
# Copy environment variable template
cp backend/.env.example backend/.env

# Edit environment variables
vim backend/.env
```

Configure the following in `.env` file:
```env
# SiliconFlow API configuration
SILICONFLOW_API_KEY=your_api_key_here
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1

# Application configuration
SECRET_KEY=your-secret-key-here
DEBUG=True

# Admin account
ADMIN_USERNAME=admin
ADMIN_PASSWORD=your_password_here
```

3. **Initialize database**
```bash
# Start services
docker-compose up -d

# Wait for services to start, then initialize category data
docker-compose exec backend python init_categories.py
```

4. **Access the application**
- Frontend: http://localhost:3000
- API Documentation: http://localhost:8001/docs
- Default account: admin / your_password_here

## 📋 Features

### 🏠 Dashboard
- Total assets overview
- Monthly income/expense statistics
- Expense category pie charts
- Income/expense trend charts (weekly/monthly/yearly views)

### 💰 Transaction Management
- Add income/expense records
- Three-level category system (main-sub-subcategory)
- Transaction search and filtering
- Batch edit and delete

### 🏦 Account Management
- Multi-account support
- Account balance management
- Balance adjustment records

### 🤖 Smart Bill Recognition
- Support for WeChat, Alipay and other mainstream payment app screenshots
- AI automatic recognition of transaction time, amount, merchant information
- Batch confirmation and import of transaction records
- Support for manual editing of recognition results

### 📊 Category Management
- Pre-configured common categories (dining, transportation, shopping, etc.)
- Support for custom categories
- Three-level category hierarchy

## 🛠️ Tech Stack

### Backend
- **FastAPI**: Modern Python web framework
- **SQLAlchemy**: ORM database operations
- **Alembic**: Database migration management
- **JWT**: User authentication
- **SiliconFlow API**: AI bill recognition

### Frontend
- **React 18**: User interface framework
- **TypeScript**: Type-safe JavaScript
- **React Bootstrap**: UI component library
- **Chart.js**: Data visualization
- **React Query**: State management and data fetching

### Deployment
- **Docker**: Containerized deployment
- **Docker Compose**: Multi-service orchestration
- **SQLite**: Lightweight database (extensible)

## 📁 Project Structure

```
Every-Expense-Matters/
├── backend/                 # Backend service
│   ├── app/
│   │   ├── routers/        # API routes
│   │   ├── services/       # Business services
│   │   ├── models.py       # Data models
│   │   ├── schemas.py      # Pydantic models
│   │   └── main.py         # Application entry point
│   ├── requirements.txt    # Python dependencies
│   └── Dockerfile         # Backend container configuration
├── frontend/               # Frontend application
│   ├── src/
│   │   ├── components/     # React components
│   │   ├── pages/         # Page components
│   │   ├── services/      # API services
│   │   └── types/         # TypeScript types
│   ├── package.json       # Node.js dependencies
│   └── Dockerfile        # Frontend container configuration
├── docker-compose.yml     # Service orchestration configuration
└── README.md             # Project documentation
```

## 🔧 Development Guide

### Local Development

1. **Backend development**
```bash
cd backend
pip install -r requirements.txt
uvicorn app.main:app --reload --host 0.0.0.0 --port 8001
```

2. **Frontend development**
```bash
cd frontend
npm install
npm run dev
```

### Database Migration

```bash
# Enter backend container
docker-compose exec backend bash

# Generate migration file
alembic revision --autogenerate -m "description"

# Execute migration
alembic upgrade head
```

### Initialize Category Data

```bash
# Initialize preset categories (dining, transportation, shopping, etc.)
docker-compose exec backend python init_categories.py

# Or manually enter container to execute
docker-compose exec backend bash
python init_categories.py
```

### API Documentation

Visit http://localhost:8001/docs after starting the service to view the complete API documentation.

## 🔐 Security

- JWT Token for user authentication
- HTTPS deployment support (recommended for production)
- Local data storage for privacy protection
- File upload size limit (10MB)
- Supported file type validation

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit your changes (`git commit -m 'Add some AmazingFeature'`)
4. Push to the branch (`git push origin feature/AmazingFeature`)
5. Open a Pull Request

## 📝 Changelog

### v2.0.0
- ✨ Added AI bill recognition feature
- 🎨 New UI design
- 📊 Enhanced data visualization
- 🔧 Performance optimization

### v1.0.0
- 🎉 Initial release
- 💰 Basic transaction management
- 📊 Simple statistics functionality

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 👨‍💻 Author

**Chen Hao** - [GitHub](https://github.com/itsmorninghao)

## 🙏 Acknowledgments

- [FastAPI](https://fastapi.tiangolo.com/) - Excellent Python web framework
- [React](https://reactjs.org/) - Powerful frontend framework
- [SiliconFlow](https://siliconflow.cn/) - AI capability support
- [Bootstrap](https://getbootstrap.com/) - UI component library

## ⚠️ Notice

**Frontend Development Note**: As the author primarily focuses on backend development, the frontend may have some issues and the interface might not be very aesthetically pleasing. If you encounter any frontend-related problems during use, please feel free to submit an Issue or Pull Request to help improve it.

## 📞 Support

If you find this project helpful, please give it a ⭐ Star!

For questions or suggestions, please submit an [Issue](https://github.com/itsmorninghao/Every-Expense-Matters/issues).

---

**Make every expense matter** 💰

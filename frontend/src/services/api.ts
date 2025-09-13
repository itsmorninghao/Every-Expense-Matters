import axios, { AxiosInstance, AxiosResponse } from 'axios';
import { toast } from 'react-toastify';
import {
  LoginRequest,
  Token,
  Account,
  AccountCreate,
  AccountUpdate,
  AccountBalanceAdjust,
  Transaction,
  TransactionCreate,
  TransactionUpdate,
  TransactionFilter,
  Stats,
  CategoryStats,
  TrendData,
  Categories,
  Category,
  CategoryCreate,
  CategoryUpdate,
  HierarchicalCategories,
  BillRecognition,
  BillItem,
  BillItemUpdate,
  BillItemsConfirm,
} from '../types';

class ApiService {
  private api: AxiosInstance;

  // 数据转换辅助函数
  private convertAccount(account: any): Account {
    return {
      ...account,
      balance: typeof account.balance === 'string' ? parseFloat(account.balance) : account.balance,
    };
  }

  private convertTransaction(transaction: any): Transaction {
    return {
      ...transaction,
      amount: typeof transaction.amount === 'string' ? parseFloat(transaction.amount) : transaction.amount,
    };
  }

  private convertBillItem(item: any): BillItem {
    return {
      ...item,
      amount: typeof item.amount === 'string' ? parseFloat(item.amount) : item.amount,
    };
  }

  private convertBillRecognition(recognition: any): BillRecognition {
    return {
      ...recognition,
      bill_items: recognition.bill_items ? recognition.bill_items.map((item: any) => this.convertBillItem(item)) : [],
    };
  }

  private convertStats(stats: any): Stats {
    return {
      total_balance: typeof stats.total_balance === 'string' ? parseFloat(stats.total_balance) : stats.total_balance,
      monthly_income: typeof stats.monthly_income === 'string' ? parseFloat(stats.monthly_income) : stats.monthly_income,
      monthly_expense: typeof stats.monthly_expense === 'string' ? parseFloat(stats.monthly_expense) : stats.monthly_expense,
      monthly_net: typeof stats.monthly_net === 'string' ? parseFloat(stats.monthly_net) : stats.monthly_net,
    };
  }

  private convertCategoryStats(categoryStats: any): CategoryStats {
    return {
      ...categoryStats,
      amount: typeof categoryStats.amount === 'string' ? parseFloat(categoryStats.amount) : categoryStats.amount,
    };
  }

  private convertTrendData(trendData: any): TrendData {
    return {
      ...trendData,
      income: typeof trendData.income === 'string' ? parseFloat(trendData.income) : trendData.income,
      expense: typeof trendData.expense === 'string' ? parseFloat(trendData.expense) : trendData.expense,
    };
  }

  constructor() {
    // 在开发环境中使用代理，在生产环境中直接使用环境变量
    const baseURL = (import.meta as any).env.MODE === 'development' 
      ? '/api' 
      : `${(import.meta as any).env.VITE_API_URL || 'http://localhost:8001'}`;
    
    this.api = axios.create({
      baseURL,
      timeout: 10000,
      headers: {
        'Content-Type': 'application/json',
      },
    });

    // 请求拦截器
    this.api.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem('access_token');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // 响应拦截器
    this.api.interceptors.response.use(
      (response: AxiosResponse) => {
        return response;
      },
      (error) => {
        if (error.response?.status === 401) {
          localStorage.removeItem('access_token');
          window.location.href = '/login';
        } else if (error.response?.status >= 500) {
          toast.error('服务器错误，请稍后重试');
        } else if (error.response?.data?.detail) {
          toast.error(error.response.data.detail);
        } else {
          toast.error('请求失败，请检查网络连接');
        }
        return Promise.reject(error);
      }
    );
  }

  // 认证相关
  async login(credentials: LoginRequest): Promise<Token> {
    const params = new URLSearchParams();
    params.append('username', credentials.username);
    params.append('password', credentials.password);
    
    const response = await this.api.post('/auth/login', params, {
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
    });
    return response.data;
  }


  // 账户相关
  async getAccounts(): Promise<Account[]> {
    const response = await this.api.get('/accounts/');
    return response.data.map((account: any) => this.convertAccount(account));
  }

  async getAccount(id: number): Promise<Account> {
    const response = await this.api.get(`/accounts/${id}`);
    return this.convertAccount(response.data);
  }

  async createAccount(account: AccountCreate): Promise<Account> {
    const response = await this.api.post('/accounts/', account);
    return this.convertAccount(response.data);
  }

  async updateAccount(id: number, account: AccountUpdate): Promise<Account> {
    const response = await this.api.put(`/accounts/${id}`, account);
    return this.convertAccount(response.data);
  }

  async deleteAccount(id: number): Promise<void> {
    await this.api.delete(`/accounts/${id}`);
  }

  async adjustAccountBalance(id: number, adjustment: AccountBalanceAdjust): Promise<Account> {
    const response = await this.api.post(`/accounts/${id}/adjust-balance`, adjustment);
    return this.convertAccount(response.data);
  }

  // 交易相关
  async getTransactions(skip = 0, limit = 50): Promise<Transaction[]> {
    const response = await this.api.get(`/transactions/?skip=${skip}&limit=${limit}`);
    return response.data.map((transaction: any) => this.convertTransaction(transaction));
  }

  async getTransaction(id: number): Promise<Transaction> {
    const response = await this.api.get(`/transactions/${id}`);
    return this.convertTransaction(response.data);
  }

  async createTransaction(transaction: TransactionCreate): Promise<Transaction> {
    const response = await this.api.post('/transactions/', transaction);
    return this.convertTransaction(response.data);
  }

  async updateTransaction(id: number, transaction: TransactionUpdate): Promise<Transaction> {
    const response = await this.api.put(`/transactions/${id}`, transaction);
    return this.convertTransaction(response.data);
  }

  async deleteTransaction(id: number): Promise<void> {
    await this.api.delete(`/transactions/${id}`);
  }

  async searchTransactions(filters: TransactionFilter, skip = 0, limit = 100): Promise<Transaction[]> {
    const response = await this.api.post(`/transactions/search?skip=${skip}&limit=${limit}`, filters);
    return response.data.map((transaction: any) => this.convertTransaction(transaction));
  }

  // 统计相关
  async getStats(): Promise<Stats> {
    const response = await this.api.get('/stats/');
    return this.convertStats(response.data);
  }

  async getExpenseByCategory(): Promise<CategoryStats[]> {
    const response = await this.api.get('/stats/expense-by-category');
    return response.data.map((categoryStats: any) => this.convertCategoryStats(categoryStats));
  }

  async getIncomeExpenseTrend(period: 'week' | 'month' | 'year' = 'month'): Promise<TrendData[]> {
    const response = await this.api.get(`/stats/trend?period=${period}`);
    return response.data.map((trendData: any) => this.convertTrendData(trendData));
  }

  async getAllCategories(): Promise<Categories> {
    const response = await this.api.get('/stats/categories');
    return response.data;
  }

  async getCategoriesByType(category1?: string): Promise<Categories> {
    const params = category1 ? `?category1=${encodeURIComponent(category1)}` : '';
    const response = await this.api.get(`/stats/categories/by-type${params}`);
    return response.data;
  }

  // 新的分类管理接口
  async getHierarchicalCategories(): Promise<HierarchicalCategories> {
    const response = await this.api.get('/categories/hierarchical');
    return response.data;
  }

  async getCategoriesByTransactionType(
    transactionType: 'income' | 'expense', 
    level?: number, 
    parentId?: number
  ): Promise<Category[]> {
    let url = `/categories/by-type/${transactionType}`;
    const params = new URLSearchParams();
    if (level) params.append('level', level.toString());
    if (parentId) params.append('parent_id', parentId.toString());
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await this.api.get(url);
    return response.data;
  }

  async createCategory(category: CategoryCreate): Promise<Category> {
    const response = await this.api.post('/categories', category);
    return response.data;
  }

  async updateCategory(id: number, category: CategoryUpdate): Promise<Category> {
    const response = await this.api.put(`/categories/${id}`, category);
    return response.data;
  }

  async deleteCategory(id: number): Promise<void> {
    await this.api.delete(`/categories/${id}`);
  }

  async getCategories(
    typeFilter?: 'income' | 'expense',
    levelFilter?: number,
    parentId?: number
  ): Promise<Category[]> {
    let url = '/categories';
    const params = new URLSearchParams();
    if (typeFilter) params.append('type_filter', typeFilter);
    if (levelFilter) params.append('level_filter', levelFilter.toString());
    if (parentId) params.append('parent_id', parentId.toString());
    if (params.toString()) url += `?${params.toString()}`;
    
    const response = await this.api.get(url);
    return response.data;
  }

  // 辅助方法：根据名称和父级查找或创建分类
  async findOrCreateCategory(
    name: string,
    type: 'income' | 'expense',
    level: number,
    parentId?: number
  ): Promise<Category> {
    // 先尝试查找现有分类
    const existingCategories = await this.getCategories(type, level, parentId);
    const existing = existingCategories.find(cat => cat.name === name);
    
    if (existing) {
      return existing;
    }
    
    // 如果不存在，创建新分类
    const newCategory: CategoryCreate = {
      name,
      type,
      level,
      parent_id: parentId,
      is_active: true
    };
    
    return this.createCategory(newCategory);
  }

  // 账单识别相关方法
  async uploadBillImage(file: File): Promise<BillRecognition> {
    const formData = new FormData();
    formData.append('file', file);
    
    const response = await this.api.post<BillRecognition>('/bill-recognition/upload', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
    });
    
    return response.data;
  }

  async getBillRecognitions(skip: number = 0, limit: number = 100): Promise<BillRecognition[]> {
    const response = await this.api.get<BillRecognition[]>('/bill-recognition/', {
      params: { skip, limit }
    });
    return response.data.map(recognition => this.convertBillRecognition(recognition));
  }

  async getBillRecognition(id: number): Promise<BillRecognition> {
    const response = await this.api.get<BillRecognition>(`/bill-recognition/${id}`);
    return this.convertBillRecognition(response.data);
  }

  async getBillItems(billRecognitionId: number): Promise<BillItem[]> {
    const response = await this.api.get<BillItem[]>(`/bill-recognition/${billRecognitionId}/items`);
    return response.data.map(item => this.convertBillItem(item));
  }

  async updateBillItem(itemId: number, update: BillItemUpdate): Promise<BillItem> {
    const response = await this.api.put<BillItem>(`/bill-recognition/items/${itemId}`, update);
    return this.convertBillItem(response.data);
  }

  async deleteBillItem(itemId: number): Promise<void> {
    await this.api.delete(`/bill-recognition/items/${itemId}`);
  }

  async confirmBillItems(confirmData: BillItemsConfirm): Promise<{ message: string; transactions_created: number; transaction_ids: number[] }> {
    const response = await this.api.post('/bill-recognition/confirm', confirmData);
    return response.data;
  }

  getBillImageUrl(id: number): string {
    return `${this.api.defaults.baseURL}/bill-recognition/${id}/image`;
  }
}

export const apiService = new ApiService();

export const api = apiService;



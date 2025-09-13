export interface User {
  id: number;
  username: string;
  is_active: string;
  created_at: string;
}

export interface LoginRequest {
  username: string;
  password: string;
}

export interface Token {
  access_token: string;
  token_type: string;
}

export interface Account {
  id: number;
  name: string;
  type: string;
  balance: number;
  created_at: string;
}

export interface AccountCreate {
  name: string;
  type: string;
}

export interface AccountUpdate {
  name?: string;
  type?: string;
}

export interface AccountBalanceAdjust {
  new_balance: number;
  reason: string;
  adjustment_date: string;
}

export interface Transaction {
  id: number;
  account_id: number;
  amount: number;
  type: 'income' | 'expense';
  category1: string;
  category2: string;
  category3: string;
  description: string;
  date: string;
  created_at: string;
  account_name: string;
}

export interface TransactionCreate {
  account_id: number;
  amount: number;
  type: 'income' | 'expense';
  category1: string;
  category2: string;
  category3?: string;
  description?: string;
  date: string;
}

export interface TransactionUpdate {
  account_id?: number;
  amount?: number;
  type?: 'income' | 'expense';
  category1?: string;
  category2?: string;
  category3?: string;
  description?: string;
  date?: string;
}

export interface TransactionFilter {
  keyword?: string;
  account_id?: number;
  type?: 'income' | 'expense';
  category1?: string;
  category2?: string;
  category3?: string;
  date_from?: string;
  date_to?: string;
}

export interface Stats {
  total_balance: number;
  monthly_income: number;
  monthly_expense: number;
  monthly_net: number;
}

export interface CategoryStats {
  category1: string;
  amount: number;
}

export interface TrendData {
  period: string;
  income: number;
  expense: number;
}

export interface Category {
  id: number;
  name: string;
  type: 'income' | 'expense';
  level: number;
  parent_id?: number;
  is_active: boolean;
  created_at: string;
  children?: Category[];
}

export interface CategoryCreate {
  name: string;
  type: 'income' | 'expense';
  level: number;
  parent_id?: number;
  is_active?: boolean;
}

export interface CategoryUpdate {
  name?: string;
  type?: 'income' | 'expense';
  parent_id?: number;
  is_active?: boolean;
}

export interface HierarchicalCategories {
  income: Category[];
  expense: Category[];
}

export interface Categories {
  category1: string[];
  category2: string[];
  category3: string[];
}

export interface ApiResponse<T> {
  data: T;
  message?: string;
}

export interface ApiError {
  detail: string;
}

export interface BillItem {
  id: number;
  bill_recognition_id: number;
  time: string;
  type: 'expense' | 'income' | 'transfer';
  amount: number;
  merchant: string;
  description?: string;
  is_confirmed: boolean;
  transaction_id?: number;
  created_at: string;
  category1_id?: number;
  category2_id?: number;
  category3_id?: number;
}

export interface BillRecognition {
  id: number;
  user_id: number;
  image_path: string;
  status: string;
  parsed_data?: any;
  created_at: string;
  updated_at: string;
  bill_items: BillItem[];
}

export interface BillItemUpdate {
  time?: string;
  type?: 'expense' | 'income' | 'transfer';
  amount?: number;
  merchant?: string;
  description?: string;
  is_confirmed?: boolean;
}

export interface BillItemsConfirm {
  items: number[];
  account_id: number;
}

export interface FormErrors {
  [key: string]: string;
}



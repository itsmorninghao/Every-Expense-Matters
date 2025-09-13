import React, { useState, useEffect } from 'react';
import { Card, Form, Button, Row, Col, Alert } from 'react-bootstrap';
import { useForm } from 'react-hook-form';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import { TransactionCreate, Account, Category, HierarchicalCategories } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

interface ExtendedTransactionCreate extends Omit<TransactionCreate, 'category1' | 'category2' | 'category3'> {
  category1_name: string;
  category2_name: string;
  category3_name?: string;
}

const AddTransactionPage: React.FC = () => {
  const navigate = useNavigate();
  const [error, setError] = useState<string>('');
  const [selectedCategory1, setSelectedCategory1] = useState<Category | null>(null);
  const [selectedCategory2, setSelectedCategory2] = useState<Category | null>(null);
  const [selectedCategory3, setSelectedCategory3] = useState<Category | null>(null);
  const [availableCategory2, setAvailableCategory2] = useState<Category[]>([]);
  const [availableCategory3, setAvailableCategory3] = useState<Category[]>([]);
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    watch,
    setValue,
    formState: { errors },
  } = useForm<ExtendedTransactionCreate>({
    defaultValues: {
      type: 'expense',
      date: new Date().toISOString().split('T')[0]
    }
  });

  const watchedType = watch('type');

  // 获取账户列表
  const { data: accounts, isLoading: accountsLoading } = useQuery<Account[]>({
    queryKey: ['accounts'],
    queryFn: () => apiService.getAccounts()
  });

  // 获取层级分类
  const { data: hierarchicalCategories, isLoading: categoriesLoading } = useQuery<HierarchicalCategories>({
    queryKey: ['hierarchicalCategories'],
    queryFn: () => apiService.getHierarchicalCategories()
  });

  // 创建交易
  const createTransactionMutation = useMutation({
    mutationFn: async (data: ExtendedTransactionCreate) => {
      // 查找或创建分类
      let category1: Category, category2: Category, category3: Category | null = null;

      // 查找或创建大类
      category1 = await apiService.findOrCreateCategory(data.category1_name, data.type, 1);
      
      // 查找或创建中类
      category2 = await apiService.findOrCreateCategory(data.category2_name, data.type, 2, category1.id);
      
      // 查找或创建小类（如果提供）
      if (data.category3_name && data.category3_name.trim()) {
        category3 = await apiService.findOrCreateCategory(data.category3_name, data.type, 3, category2.id);
      }

      // 构建最终的交易数据
      const transactionData: TransactionCreate = {
        account_id: data.account_id,
        amount: data.amount,
        type: data.type,
        category1: category1.name,
        category2: category2.name,
        category3: category3?.name || '',
        description: data.description,
        date: data.date
      };

      return apiService.createTransaction(transactionData);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['transactions'] });
      queryClient.invalidateQueries({ queryKey: ['stats'] });
      queryClient.invalidateQueries({ queryKey: ['hierarchicalCategories'] });
      reset();
      resetCategories();
      navigate('/transactions');
    },
    onError: (error: any) => {
      setError(error.response?.data?.detail || '添加交易失败');
    },
  });

  const resetCategories = () => {
    setSelectedCategory1(null);
    setSelectedCategory2(null);
    setSelectedCategory3(null);
    setAvailableCategory2([]);
    setAvailableCategory3([]);
  };

  // 当交易类型改变时，重置分类选择
  useEffect(() => {
    if (watchedType) {
      resetCategories();
    }
  }, [watchedType]);

  // 当大类改变时，更新中类选项
  const handleCategory1Change = (categoryId: string) => {
    const category = getCurrentTypeCategories()?.find(c => c.id.toString() === categoryId);
    setSelectedCategory1(category || null);
    setSelectedCategory2(null);
    setSelectedCategory3(null);
    setAvailableCategory3([]);
    
    if (category) {
      setAvailableCategory2(category.children || []);
      setValue('category1_name', category.name);
      setValue('category2_name', '');
      setValue('category3_name', '');
    } else {
      setAvailableCategory2([]);
      setValue('category1_name', '');
      setValue('category2_name', '');
      setValue('category3_name', '');
    }
  };

  // 当中类改变时，更新小类选项
  const handleCategory2Change = (categoryId: string) => {
    const category = availableCategory2.find(c => c.id.toString() === categoryId);
    setSelectedCategory2(category || null);
    setSelectedCategory3(null);
    
    if (category) {
      setAvailableCategory3(category.children || []);
      setValue('category2_name', category.name);
      setValue('category3_name', '');
    } else {
      setAvailableCategory3([]);
      setValue('category2_name', '');
      setValue('category3_name', '');
    }
  };

  // 当小类改变时
  const handleCategory3Change = (categoryId: string) => {
    const category = availableCategory3.find(c => c.id.toString() === categoryId);
    setSelectedCategory3(category || null);
    
    if (category) {
      setValue('category3_name', category.name);
    } else {
      setValue('category3_name', '');
    }
  };

  const getCurrentTypeCategories = () => {
    if (!hierarchicalCategories || !watchedType) return [];
    return hierarchicalCategories[watchedType] || [];
  };

  const onSubmit = (data: ExtendedTransactionCreate) => {
    createTransactionMutation.mutate(data);
  };

  if (accountsLoading || categoriesLoading) {
    return <LoadingSpinner />;
  }

  return (
    <Card>
      <Card.Header>
        <Card.Title>添加交易</Card.Title>
      </Card.Header>
      <Card.Body>
        {error && (
          <Alert variant="danger" className="mb-3">
            {error}
          </Alert>
        )}

        <Form onSubmit={handleSubmit(onSubmit)}>
          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>账户</Form.Label>
                <Form.Select
                  {...register('account_id', { required: '请选择账户' })}
                  isInvalid={!!errors.account_id}
                >
                  <option value="">选择账户</option>
                  {accounts?.map((account) => (
                    <option key={account.id} value={account.id}>
                      {account.name}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {errors.account_id?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>类型</Form.Label>
                <Form.Select
                  {...register('type', { required: '请选择类型' })}
                  isInvalid={!!errors.type}
                  defaultValue="expense"
                >
                  <option value="income">收入</option>
                  <option value="expense">支出</option>
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  {errors.type?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>大类</Form.Label>
                <Form.Select
                  value={selectedCategory1?.id || ''}
                  onChange={(e) => handleCategory1Change(e.target.value)}
                  isInvalid={!!errors.category1_name}
                >
                  <option value="">选择大类</option>
                  {getCurrentTypeCategories().map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </Form.Select>
                <Form.Control.Feedback type="invalid">
                  请选择大类
                </Form.Control.Feedback>
                <input
                  type="hidden"
                  {...register('category1_name', { required: '请选择大类' })}
                />
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>中类</Form.Label>
                <div className="d-flex">
                  <Form.Select
                    value={selectedCategory2?.id || ''}
                    onChange={(e) => handleCategory2Change(e.target.value)}
                    disabled={!selectedCategory1}
                    className="me-2"
                  >
                    <option value="">选择中类</option>
                    {availableCategory2.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control
                    type="text"
                    placeholder="或输入新中类"
                    disabled={!selectedCategory1}
                    {...register('category2_name', { required: '请输入或选择中类' })}
                    isInvalid={!!errors.category2_name}
                    style={{ maxWidth: '150px' }}
                  />
                </div>
                <Form.Control.Feedback type="invalid">
                  {errors.category2_name?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={4}>
              <Form.Group className="mb-3">
                <Form.Label>小类 <small className="text-muted">(可选)</small></Form.Label>
                <div className="d-flex">
                  <Form.Select
                    value={selectedCategory3?.id || ''}
                    onChange={(e) => handleCategory3Change(e.target.value)}
                    disabled={!selectedCategory2}
                    className="me-2"
                  >
                    <option value="">选择小类</option>
                    {availableCategory3.map((cat) => (
                      <option key={cat.id} value={cat.id}>
                        {cat.name}
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control
                    type="text"
                    placeholder="或输入新小类"
                    disabled={!selectedCategory2}
                    {...register('category3_name')}
                    style={{ maxWidth: '150px' }}
                  />
                </div>
              </Form.Group>
            </Col>
          </Row>

          <Row>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>金额</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0"
                  placeholder="请输入金额"
                  {...register('amount', {
                    required: '请输入金额',
                    min: { value: 0.01, message: '金额必须大于0' },
                  })}
                  isInvalid={!!errors.amount}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.amount?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
            <Col md={6}>
              <Form.Group className="mb-3">
                <Form.Label>日期</Form.Label>
                <Form.Control
                  type="date"
                  {...register('date', { required: '请选择日期' })}
                  isInvalid={!!errors.date}
                />
                <Form.Control.Feedback type="invalid">
                  {errors.date?.message}
                </Form.Control.Feedback>
              </Form.Group>
            </Col>
          </Row>

          <Form.Group className="mb-3">
            <Form.Label>描述</Form.Label>
            <Form.Control
              type="text"
              placeholder="可选"
              {...register('description')}
            />
          </Form.Group>

          <Button
            type="submit"
            variant="primary"
            disabled={createTransactionMutation.isPending}
          >
            {createTransactionMutation.isPending ? '添加中...' : '添加交易'}
          </Button>
        </Form>
      </Card.Body>
    </Card>
  );
};

export default AddTransactionPage;



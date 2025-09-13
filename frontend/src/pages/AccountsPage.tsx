import React, { useState } from 'react';
import { Card, Table, Button, Row, Col, Form, Alert, Badge } from 'react-bootstrap';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { apiService } from '../services/api';
import { Account, AccountCreate, AccountBalanceAdjust } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';

const AccountsPage: React.FC = () => {
  const [error, setError] = useState<string>('');
  const [success, setSuccess] = useState<string>('');
  const queryClient = useQueryClient();

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<AccountCreate>();

  const {
    register: registerAdjust,
    handleSubmit: handleSubmitAdjust,
    reset: resetAdjust,
    formState: { errors: adjustErrors },
  } = useForm<AccountBalanceAdjust & { account_id: number }>({
    defaultValues: {
      adjustment_date: new Date().toISOString().split('T')[0], // 默认今天
    }
  });

  // 获取账户列表
  const { data: accounts, isLoading } = useQuery<Account[]>({
    queryKey: ['accounts'],
    queryFn: () => apiService.getAccounts()
  });

  // 创建账户
  const createAccountMutation = useMutation(
    (data: AccountCreate) => apiService.createAccount(data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        reset();
        setSuccess('账户添加成功');
        setError('');
        setTimeout(() => setSuccess(''), 3000);
      },
      onError: (error: any) => {
        setError(error.response?.data?.detail || '添加账户失败');
        setSuccess('');
      },
    }
  );

  // 删除账户
  const deleteAccountMutation = useMutation(
    (id: number) => apiService.deleteAccount(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        setSuccess('账户删除成功');
        setError('');
        setTimeout(() => setSuccess(''), 3000);
      },
      onError: (error: any) => {
        setError(error.response?.data?.detail || '删除账户失败');
        setSuccess('');
      },
    }
  );

  // 调整账户余额
  const adjustBalanceMutation = useMutation(
    ({ id, data }: { id: number; data: AccountBalanceAdjust }) =>
      apiService.adjustAccountBalance(id, data),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['accounts'] });
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        resetAdjust();
        setSuccess('余额调整成功');
        setError('');
        setTimeout(() => setSuccess(''), 3000);
      },
      onError: (error: any) => {
        setError(error.response?.data?.detail || '余额调整失败');
        setSuccess('');
      },
    }
  );

  const onSubmit = (data: AccountCreate) => {
    createAccountMutation.mutate(data);
  };

  const onSubmitAdjust = (data: AccountBalanceAdjust & { account_id: number }) => {
    if (!window.confirm('确定要调整账户余额吗？此操作将记录为一笔交易。')) {
      return;
    }
    const { account_id, ...adjustmentData } = data;
    adjustBalanceMutation.mutate({ id: account_id, data: adjustmentData });
  };

  const handleDelete = (id: number, name: string) => {
    if (window.confirm(`确定要删除账户 "${name}" 吗？\n\n注意：如果该账户存在交易记录，删除将会失败。\n此操作不可撤销！`)) {
      deleteAccountMutation.mutate(id);
    }
  };

  // 当选择的账户改变时，更新当前余额显示（已移除未使用的功能）

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <div>
      {/* 上半部分：账户列表和添加账户 */}
      <Row className="mb-4" style={{ height: '300px' }}>
        <Col md={6} className="pe-2">
          <Card className="h-100">
            <Card.Header>
              <Card.Title>账户列表</Card.Title>
            </Card.Header>
            <Card.Body className="p-0 d-flex flex-column">
              {error && (
                <Alert variant="danger" className="m-3 mb-0">
                  {error}
                </Alert>
              )}
              {success && (
                <Alert variant="success" className="m-3 mb-0">
                  {success}
                </Alert>
              )}
              
              <div 
                className="table-responsive flex-grow-1 px-3" 
                style={{ 
                  height: '1px', // 关键：设置最小高度，让flex-grow-1生效
                  overflowY: 'auto',
                  overflowX: 'hidden'
                }}
              >
                <Table className="mb-0">
                  <thead className="sticky-top bg-white">
                    <tr>
                      <th>账户名称</th>
                      <th>类型</th>
                      <th>余额</th>
                      <th>操作</th>
                    </tr>
                  </thead>
                  <tbody>
                    {accounts?.length === 0 ? (
                      <tr>
                        <td colSpan={4} className="text-center text-muted py-5">
                          暂无账户
                        </td>
                      </tr>
                    ) : (
                      accounts?.map((account) => (
                        <tr key={account.id}>
                          <td>{account.name}</td>
                          <td>
                            <Badge bg="secondary">{account.type}</Badge>
                          </td>
                          <td className={account.balance >= 0 ? 'income' : 'expense'}>
                            ¥{account.balance.toFixed(2)}
                          </td>
                          <td>
                            <Button
                              variant="outline-danger"
                              size="sm"
                              onClick={() => handleDelete(account.id, account.name)}
                              disabled={deleteAccountMutation.isLoading}
                            >
                              删除
                            </Button>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </Table>
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6} className="ps-2">
          <Card className="h-100">
            <Card.Header>
              <Card.Title>添加账户</Card.Title>
            </Card.Header>
            <Card.Body>
              <Form onSubmit={handleSubmit(onSubmit)}>
                <Form.Group className="mb-3">
                  <Form.Label>账户名称</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="请输入账户名称"
                    {...register('name', {
                      required: '请输入账户名称',
                      minLength: { value: 1, message: '账户名称不能为空' },
                      maxLength: { value: 100, message: '账户名称不能超过100个字符' },
                    })}
                    isInvalid={!!errors.name}
                  />
                  <Form.Control.Feedback type="invalid">
                    {errors.name?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Form.Group className="mb-3">
                  <Form.Label>账户类型</Form.Label>
                  <Form.Select
                    {...register('type', { required: '请选择账户类型' })}
                    isInvalid={!!errors.type}
                  >
                    <option value="">选择账户类型</option>
                    <option value="银行卡">银行卡</option>
                    <option value="支付宝">支付宝</option>
                    <option value="微信">微信</option>
                    <option value="现金">现金</option>
                    <option value="信用卡">信用卡</option>
                    <option value="其他">其他</option>
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {errors.type?.message}
                  </Form.Control.Feedback>
                </Form.Group>

                <Button
                  type="submit"
                  variant="primary"
                  disabled={createAccountMutation.isLoading}
                >
                  {createAccountMutation.isLoading ? '添加中...' : '添加账户'}
                </Button>
              </Form>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* 下半部分：余额调整 */}
      <Card>
        <Card.Header>
          <Card.Title>余额调整</Card.Title>
        </Card.Header>
        <Card.Body>
          <Alert variant="warning" className="mb-4">
            <strong>注意：</strong> 余额调整会直接修改账户余额，并记录为一笔特殊交易。请谨慎操作。
          </Alert>

          <Form onSubmit={handleSubmitAdjust(onSubmitAdjust)}>
            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>选择账户</Form.Label>
                  <Form.Select
                    {...registerAdjust('account_id', { required: '请选择账户' })}
                    isInvalid={!!adjustErrors.account_id}
                  >
                    <option value="">选择要调整的账户</option>
                    {accounts?.map((account) => (
                      <option key={account.id} value={account.id}>
                        {account.name} (当前余额: ¥{account.balance.toFixed(2)})
                      </option>
                    ))}
                  </Form.Select>
                  <Form.Control.Feedback type="invalid">
                    {adjustErrors.account_id?.message}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>调整日期</Form.Label>
                  <Form.Control
                    type="date"
                    {...registerAdjust('adjustment_date', {
                      required: '请选择调整日期',
                    })}
                    isInvalid={!!adjustErrors.adjustment_date}
                  />
                  <Form.Control.Feedback type="invalid">
                    {adjustErrors.adjustment_date?.message}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Row>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>新余额</Form.Label>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="请输入新的余额"
                    {...registerAdjust('new_balance', {
                      required: '请输入新余额',
                      min: { value: 0, message: '余额不能为负数' },
                    })}
                    isInvalid={!!adjustErrors.new_balance}
                  />
                  <Form.Control.Feedback type="invalid">
                    {adjustErrors.new_balance?.message}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
              <Col md={6}>
                <Form.Group className="mb-3">
                  <Form.Label>调整原因</Form.Label>
                  <Form.Control
                    type="text"
                    placeholder="如：初始余额、银行对账、错误修正等"
                    {...registerAdjust('reason', {
                      required: '请输入调整原因',
                      minLength: { value: 1, message: '调整原因不能为空' },
                      maxLength: { value: 255, message: '调整原因不能超过255个字符' },
                    })}
                    isInvalid={!!adjustErrors.reason}
                  />
                  <Form.Control.Feedback type="invalid">
                    {adjustErrors.reason?.message}
                  </Form.Control.Feedback>
                </Form.Group>
              </Col>
            </Row>

            <Button
              type="submit"
              variant="warning"
              disabled={adjustBalanceMutation.isLoading}
            >
              {adjustBalanceMutation.isLoading ? '调整中...' : '调整余额'}
            </Button>
          </Form>
        </Card.Body>
      </Card>
    </div>
  );
};

export default AccountsPage;



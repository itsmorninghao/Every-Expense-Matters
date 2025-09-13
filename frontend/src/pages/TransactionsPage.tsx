import React, { useState } from 'react';
import { Card, Table, Button, Row, Col, Form, Alert, Badge } from 'react-bootstrap';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { apiService } from '../services/api';
import { Transaction, TransactionFilter } from '../types';
import LoadingSpinner from '../components/LoadingSpinner';
import EditTransactionModal from '../components/EditTransactionModal';

const TransactionsPage: React.FC = () => {
  const [showEditModal, setShowEditModal] = useState(false);
  const [selectedTransaction, setSelectedTransaction] = useState<Transaction | null>(null);
  const [filteredCount, setFilteredCount] = useState<number | null>(null);
  const queryClient = useQueryClient();

  const { register, handleSubmit, watch, reset } = useForm<TransactionFilter>();
  const watchedValues = watch();

  // 获取交易列表
  const { data: transactions, isLoading } = useQuery<Transaction[]>({
    queryKey: ['transactions'],
    queryFn: () => apiService.getTransactions(0, 100)
  });

  // 搜索交易
  const [filteredTransactions, setFilteredTransactions] = useState<Transaction[] | null>(null);
  const searchTransactionsMutation = useMutation({
    mutationFn: (filters: TransactionFilter) => apiService.searchTransactions(filters),
    onSuccess: (data) => {
      setFilteredTransactions(data);
      setFilteredCount(data.length);
    },
    onError: () => {
    }
  });

  // 删除交易
  const deleteTransactionMutation = useMutation(
    (id: number) => apiService.deleteTransaction(id),
    {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['transactions'] });
        queryClient.invalidateQueries({ queryKey: ['stats'] });
        // 如果当前有搜索结果，重新搜索
        if (filteredTransactions) {
          const currentValues = watchedValues;
          const filters: TransactionFilter = {};
          Object.keys(currentValues).forEach(key => {
            const value = currentValues[key as keyof TransactionFilter];
            if (value !== undefined && value !== null && value !== '') {
              (filters as any)[key] = value;
            }
          });
          searchTransactionsMutation.mutate(filters);
        }
      },
    }
  );

  const handleSearch = (data: TransactionFilter) => {
    // 过滤掉空值和空字符串
    const filters: TransactionFilter = {};
    Object.keys(data).forEach(key => {
      const value = data[key as keyof TransactionFilter];
      if (value !== undefined && value !== null && value !== '') {
        (filters as any)[key] = value;
      }
    });
    
    searchTransactionsMutation.mutate(filters);
  };

  const handleEdit = (transaction: Transaction) => {
    setSelectedTransaction(transaction);
    setShowEditModal(true);
  };

  const handleDelete = (id: number) => {
    if (window.confirm('确定要删除这笔交易吗？')) {
      deleteTransactionMutation.mutate(id);
    }
  };

  const handleRefresh = () => {
    queryClient.invalidateQueries({ queryKey: ['transactions'] });
    reset();
    setFilteredTransactions(null);
    setFilteredCount(null);
  };

  const displayTransactions = filteredTransactions || transactions || [];

  if (isLoading) {
    return <LoadingSpinner />;
  }

  return (
    <>
      <Card>
        <Card.Header className="d-flex justify-content-between align-items-center">
          <Card.Title>交易记录</Card.Title>
          <Button variant="outline-primary" size="sm" onClick={handleRefresh}>
            🔄 刷新数据
          </Button>
        </Card.Header>
        <Card.Body>
          {/* 筛选表单 */}
          <Card className="bg-light mb-3">
            <Card.Body>
              <Form onSubmit={handleSubmit(handleSearch)}>
                <Row>
                  <Col md={3}>
                    <Form.Group className="mb-3">
                      <Form.Label>关键词搜索</Form.Label>
                      <Form.Control
                        type="text"
                        placeholder="搜索描述、分类或金额..."
                        {...register('keyword')}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group className="mb-3">
                      <Form.Label>类型</Form.Label>
                      <Form.Select {...register('type')}>
                        <option value="">全部类型</option>
                        <option value="income">收入</option>
                        <option value="expense">支出</option>
                      </Form.Select>
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group className="mb-3">
                      <Form.Label>开始日期</Form.Label>
                      <Form.Control
                        type="date"
                        {...register('date_from')}
                      />
                    </Form.Group>
                  </Col>
                  <Col md={3}>
                    <Form.Group className="mb-3">
                      <Form.Label>结束日期</Form.Label>
                      <Form.Control
                        type="date"
                        {...register('date_to')}
                      />
                    </Form.Group>
                  </Col>
                </Row>
                <Row>
                  <Col>
                    <Button type="submit" variant="primary" disabled={searchTransactionsMutation.isPending}>
                      {searchTransactionsMutation.isPending ? '搜索中...' : '筛选'}
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          {/* 筛选状态提示 */}
          {filteredCount !== null && (
            <Alert variant="info" id="filter_status">
              <strong>筛选结果：</strong> 共找到 {filteredCount} 条记录
            </Alert>
          )}

          {/* 交易表格 */}
          <div className="table-responsive">
            <Table striped>
              <thead>
                <tr>
                  <th>日期</th>
                  <th>账户</th>
                  <th>类型</th>
                  <th>分类</th>
                  <th>金额</th>
                  <th>描述</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {displayTransactions.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center">
                      {filteredCount === 0 ? '没有找到符合条件的交易记录' : '暂无交易记录'}
                    </td>
                  </tr>
                ) : (
                  displayTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td>{transaction.date}</td>
                      <td>{transaction.account_name}</td>
                      <td>
                        <Badge bg={transaction.type === 'income' ? 'success' : 'danger'}>
                          {transaction.type === 'income' ? '收入' : '支出'}
                        </Badge>
                      </td>
                      <td>
                        {`${transaction.category1} > ${transaction.category2}`}
                        {transaction.category3 && ` > ${transaction.category3}`}
                      </td>
                      <td className={transaction.type === 'income' ? 'income' : 'expense'}>
                        {transaction.type === 'income' ? '+' : '-'}¥{transaction.amount.toFixed(2)}
                      </td>
                      <td>{transaction.description}</td>
                      <td>
                        <Button
                          variant="outline-primary"
                          size="sm"
                          className="me-2"
                          onClick={() => handleEdit(transaction)}
                        >
                          编辑
                        </Button>
                        <Button
                          variant="outline-danger"
                          size="sm"
                          onClick={() => handleDelete(transaction.id)}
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

      {/* 编辑交易模态框 */}
      <EditTransactionModal
        show={showEditModal}
        onHide={() => setShowEditModal(false)}
        transaction={selectedTransaction}
        onSuccess={() => {
          setShowEditModal(false);
          queryClient.invalidateQueries({ queryKey: ['transactions'] });
          queryClient.invalidateQueries({ queryKey: ['searchTransactions'] });
          queryClient.invalidateQueries({ queryKey: ['stats'] });
        }}
      />
    </>
  );
};

export default TransactionsPage;



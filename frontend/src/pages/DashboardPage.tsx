import React, { useState } from 'react';
import { Card, Row, Col, ButtonGroup, ToggleButton } from 'react-bootstrap';
import { useQuery } from '@tanstack/react-query';
import { apiService } from '../services/api';
import { Stats, CategoryStats, TrendData } from '../types';
import ExpenseChart from '../components/ExpenseChart';
import TrendChart from '../components/TrendChart';
import LoadingSpinner from '../components/LoadingSpinner';

const DashboardPage: React.FC = () => {
  const [trendPeriod, setTrendPeriod] = useState<'week' | 'month' | 'year'>('month');

  // 获取统计数据
  const { data: stats, isLoading: statsLoading } = useQuery<Stats>({
    queryKey: ['stats'],
    queryFn: () => apiService.getStats(),
    refetchInterval: 30000, // 30秒刷新一次
  });

  // 获取支出分类统计
  const { data: expenseStats, isLoading: expenseLoading } = useQuery<CategoryStats[]>({
    queryKey: ['expenseStats'],
    queryFn: () => apiService.getExpenseByCategory()
  });

  // 获取收支趋势数据
  const { data: trendData, isLoading: trendLoading } = useQuery<TrendData[]>({
    queryKey: ['trendData', trendPeriod],
    queryFn: () => apiService.getIncomeExpenseTrend(trendPeriod)
  });

  if (statsLoading || expenseLoading || trendLoading) {
    return <LoadingSpinner />;
  }

  return (
    <>
      {/* 统计卡片 */}
      <Row className="mb-4">
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <Card.Title>总资产</Card.Title>
              <h3 className="text-primary">
                ¥{stats?.total_balance?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) || '0.00'}
              </h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <Card.Title>本月收入</Card.Title>
              <h3 className="income">
                ¥{stats?.monthly_income?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) || '0.00'}
              </h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <Card.Title>本月支出</Card.Title>
              <h3 className="expense">
                ¥{stats?.monthly_expense?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) || '0.00'}
              </h3>
            </Card.Body>
          </Card>
        </Col>
        <Col md={3}>
          <Card className="text-center">
            <Card.Body>
              <Card.Title>本月净值</Card.Title>
              <h3 className={stats && stats.monthly_net >= 0 ? 'income' : 'expense'}>
                ¥{stats?.monthly_net?.toLocaleString('zh-CN', { minimumFractionDigits: 2 }) || '0.00'}
              </h3>
            </Card.Body>
          </Card>
        </Col>
      </Row>

      {/* 图表 */}
      <Row>
        <Col md={6}>
          <Card>
            <Card.Header>
              <Card.Title>支出分类统计</Card.Title>
            </Card.Header>
            <Card.Body>
              <div className="chart-container">
                <ExpenseChart data={expenseStats || []} />
              </div>
            </Card.Body>
          </Card>
        </Col>
        <Col md={6}>
          <Card>
            <Card.Header className="d-flex justify-content-between align-items-center">
              <Card.Title>收支趋势</Card.Title>
              <ButtonGroup size="sm">
                <ToggleButton
                  id="week"
                  type="radio"
                  variant="outline-secondary"
                  name="trend-period"
                  value="week"
                  checked={trendPeriod === 'week'}
                  onChange={() => setTrendPeriod('week')}
                >
                  一周
                </ToggleButton>
                <ToggleButton
                  id="month"
                  type="radio"
                  variant="outline-secondary"
                  name="trend-period"
                  value="month"
                  checked={trendPeriod === 'month'}
                  onChange={() => setTrendPeriod('month')}
                >
                  一月
                </ToggleButton>
                <ToggleButton
                  id="year"
                  type="radio"
                  variant="outline-secondary"
                  name="trend-period"
                  value="year"
                  checked={trendPeriod === 'year'}
                  onChange={() => setTrendPeriod('year')}
                >
                  一年
                </ToggleButton>
              </ButtonGroup>
            </Card.Header>
            <Card.Body>
              <div className="chart-container">
                <TrendChart data={trendData || []} period={trendPeriod} />
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </>
  );
};

export default DashboardPage;



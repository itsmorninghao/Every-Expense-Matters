import React from 'react';
import { Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { CategoryStats } from '../types';

ChartJS.register(ArcElement, Tooltip, Legend);

interface ExpenseChartProps {
  data: CategoryStats[];
}

const ExpenseChart: React.FC<ExpenseChartProps> = ({ data }) => {
  const chartData = {
    labels: data.map(item => item.category1),
    datasets: [
      {
        data: data.map(item => item.amount),
        backgroundColor: [
          '#FF6384',
          '#36A2EB',
          '#FFCE56',
          '#4BC0C0',
          '#9966FF',
          '#FF9F40',
          '#FF6384',
          '#C9CBCF',
          '#4BC0C0',
          '#FF6384',
        ],
        borderWidth: 2,
        borderColor: '#fff',
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'bottom' as const,
        labels: {
          padding: 20,
          usePointStyle: true,
        },
      },
      tooltip: {
        callbacks: {
          label: function(context: any) {
            const label = context.label || '';
            const value = context.parsed;
            const total = context.dataset.data.reduce((a: number, b: number) => a + b, 0);
            const percentage = ((value / total) * 100).toFixed(1);
            return `${label}: ¥${value.toFixed(2)} (${percentage}%)`;
          },
        },
      },
    },
  };

  if (data.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '300px' }}>
        <div className="text-muted">暂无支出数据</div>
      </div>
    );
  }

  return <Doughnut data={chartData} options={options} />;
};

export default ExpenseChart;



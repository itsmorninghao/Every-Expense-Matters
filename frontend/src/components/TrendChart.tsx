import React from 'react';
import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import { TrendData } from '../types';

ChartJS.register(
  CategoryScale,
  LinearScale,
  BarElement,
  Title,
  Tooltip,
  Legend
);

interface TrendChartProps {
  data: TrendData[];
  period: 'week' | 'month' | 'year';
}

const TrendChart: React.FC<TrendChartProps> = ({ data, period }) => {
  const formatLabel = (periodStr: string) => {
    if (period === 'week' || period === 'month') {
      // 显示日期，格式为 MM-DD
      const date = new Date(periodStr + 'T00:00:00');
      return `${(date.getMonth() + 1).toString().padStart(2, '0')}-${date.getDate().toString().padStart(2, '0')}`;
    } else {
      // 年度显示月份，格式为 YYYY-MM
      return periodStr;
    }
  };

  const chartData = {
    labels: data.map(item => formatLabel(item.period)),
    datasets: [
      {
        label: '收入',
        data: data.map(item => item.income),
        backgroundColor: '#28a745',
        borderColor: '#28a745',
        borderWidth: 1,
      },
      {
        label: '支出',
        data: data.map(item => item.expense),
        backgroundColor: '#dc3545',
        borderColor: '#dc3545',
        borderWidth: 1,
      },
    ],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    scales: {
      y: {
        beginAtZero: true,
        ticks: {
          callback: function(value: any) {
            return '¥' + value.toFixed(0);
          },
        },
      },
    },
    plugins: {
      legend: {
        position: 'top' as const,
      },
      tooltip: {
        mode: 'index' as const,
        intersect: false,
        callbacks: {
          label: function(context: any) {
            const label = context.dataset.label || '';
            const value = context.parsed.y;
            return `${label}: ¥${value.toFixed(2)}`;
          },
        },
      },
    },
    interaction: {
      mode: 'nearest' as const,
      axis: 'x' as const,
      intersect: false,
    },
  };

  if (data.length === 0) {
    return (
      <div className="d-flex justify-content-center align-items-center" style={{ height: '300px' }}>
        <div className="text-muted">暂无趋势数据</div>
      </div>
    );
  }

  return <Bar data={chartData} options={options} />;
};

export default TrendChart;



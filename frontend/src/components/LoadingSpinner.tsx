import React from 'react';

const LoadingSpinner: React.FC = () => {
  return (
    <div className="loading">
      <div className="spinner-border text-primary" role="status">
        <span className="visually-hidden">加载中...</span>
      </div>
    </div>
  );
};

export default LoadingSpinner;



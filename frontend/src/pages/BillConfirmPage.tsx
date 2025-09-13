import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import { BillItem, BillRecognition, Account, Category, HierarchicalCategories } from '../types';

/**
 * 统一按钮组件
 * - variant: primary / success / outline / danger / secondary
 * - size: sm / md / lg
 * - loading: 加载态时显示微型 spinner 且自动禁用
 * - iconClass: 左侧图标类名（如 'fas fa-save'）
 * - minWidth: 统一最小宽度，避免按钮抖动
 */
type BCButtonProps = {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'success' | 'outline' | 'danger' | 'secondary';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  className?: string;
  iconClass?: string;
  type?: 'button' | 'submit' | 'reset';
  minWidth?: number;
  title?: string;
};

const BCButton: React.FC<BCButtonProps> = ({
  children,
  onClick,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  className = '',
  iconClass,
  type = 'button',
  minWidth = 140,
  title
}) => {
  const classes = [
    'bc-btn',
    `bc-btn-${variant}`,
    `bc-btn-${size}`,
    loading ? 'is-loading' : '',
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <button
      type={type}
      title={title}
      onClick={onClick}
      className={classes}
      style={{ minWidth }}
      disabled={disabled || loading}
    >
      {loading && (
        <span className="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>
      )}
      {iconClass && !loading && <i className={`${iconClass} me-2`}></i>}
      <span>{children}</span>
    </button>
  );
};

const BillConfirmPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  
  const [billRecognition, setBillRecognition] = useState<BillRecognition | null>(null);
  const [billItems, setBillItems] = useState<BillItem[]>([]);
  const [accounts, setAccounts] = useState<Account[]>([]);
  const [selectedAccount, setSelectedAccount] = useState<number | null>(null);
  const [selectedItems, setSelectedItems] = useState<Set<number>>(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [editForms, setEditForms] = useState<Record<number, Partial<BillItem> & {
    category1_id?: number;
    category2_id?: number;
    category3_id?: number;
  }>>({});
  const [categories, setCategories] = useState<HierarchicalCategories | null>(null);
  const [isPolling, setIsPolling] = useState(false);

  useEffect(() => {
    loadData();
  }, [id]);

  // 轮询机制：如果识别状态为pending，每3秒刷新一次数据
  useEffect(() => {
    let pollInterval: number;
    
    if (billRecognition && billRecognition.status === 'pending') {
      setIsPolling(true);
      pollInterval = setInterval(() => {
        loadData(false); // 轮询时不显示loading状态
      }, 3000); // 每3秒轮询一次
    } else {
      setIsPolling(false);
    }
    
    return () => {
      if (pollInterval) {
        clearInterval(pollInterval);
      }
    };
  }, [billRecognition?.status, id]);

  const loadData = async (showLoading = true) => {
    try {
      if (showLoading) {
        setIsLoading(true);
      }
      
      // 并行加载数据
      const [billRecognition, accounts, categories] = await Promise.all([
        apiService.getBillRecognition(parseInt(id || '0')),
        apiService.getAccounts(),
        apiService.getHierarchicalCategories()
      ]);

      setBillRecognition(billRecognition);
      setBillItems(billRecognition.bill_items);
      setAccounts(accounts);
      setCategories(categories);
      
      // 只有在初次加载或没有编辑表单时才初始化表单
      if (Object.keys(editForms).length === 0) {
        const initialEditForms: Record<number, any> = {};
        billRecognition.bill_items.forEach(item => {
          initialEditForms[item.id] = {
            time: item.time,
            type: item.type,
            amount: item.amount,
            merchant: item.merchant,
            description: item.description || '',
            category1_id: undefined,
            category2_id: undefined,
            category3_id: undefined
          };
        });
        setEditForms(initialEditForms);
      }
      
      // 默认选择第一个账户（只在首次加载时）
      if (accounts.length > 0 && !selectedAccount) {
        setSelectedAccount(accounts[0].id);
      }
      
    } catch (error) {
      console.error('加载数据失败:', error);
      if (showLoading) {
        alert('加载数据失败');
      }
    } finally {
      if (showLoading) {
        setIsLoading(false);
      }
    }
  };

  const handleItemSelect = (itemId: number) => {
    const newSelected = new Set(selectedItems);
    if (newSelected.has(itemId)) {
      newSelected.delete(itemId);
    } else {
      newSelected.add(itemId);
    }
    setSelectedItems(newSelected);
  };

  const handleSelectAll = () => {
    if (selectedItems.size === billItems.length) {
      setSelectedItems(new Set());
    } else {
      setSelectedItems(new Set(billItems.map(item => item.id)));
    }
  };

  const handleUpdateItem = (itemId: number, field: string, value: any) => {
    setEditForms(prev => ({
      ...prev,
      [itemId]: {
        ...prev[itemId],
        [field]: value,
        // 如果类型改变，重置分类
        ...(field === 'type' ? {
          category1_id: undefined,
          category2_id: undefined,
          category3_id: undefined
        } : {}),
        // 如果大类改变，重置中类和小类
        ...(field === 'category1_id' ? {
          category2_id: undefined,
          category3_id: undefined
        } : {}),
        // 如果中类改变，重置小类
        ...(field === 'category2_id' ? {
          category3_id: undefined
        } : {})
      }
    }));
  };

  const handleSaveAll = async () => {
    try {
      setIsSaving(true);
      
      // 批量更新所有项目
      const updatePromises = Object.entries(editForms).map(async ([itemId, formData]) => {
        const updateData: any = {
          time: formData.time,
          type: formData.type,
          amount: formData.amount,
          merchant: formData.merchant,
          description: formData.description,
          category1_id: formData.category1_id,
          category2_id: formData.category2_id,
          category3_id: formData.category3_id
        };

        return apiService.updateBillItem(Number(itemId), updateData);
      });

      const updatedItems = await Promise.all(updatePromises);
      
      // 更新本地状态
      setBillItems(prev => prev.map(item => {
        const updatedItem = updatedItems.find(updated => updated.id === item.id);
        return updatedItem || item;
      }));

      alert('所有修改已保存');
    } catch (error) {
      alert('保存失败');
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmItems = async () => {
    if (!selectedAccount) {
      alert('请选择账户');
      return;
    }

    if (selectedItems.size === 0) {
      alert('请选择要确认的记录');
      return;
    }

    try {
      setIsSaving(true);
      
      // 先保存所有修改
      await handleSaveAll();
      
      // 然后确认选中的项目
      await apiService.confirmBillItems({
        items: Array.from(selectedItems),
        account_id: selectedAccount
      });

      alert(`成功确认 ${selectedItems.size} 条记录`);
      navigate('/transactions');
      
    } catch (error) {
      alert('确认失败');
    } finally {
      setIsSaving(false);
    }
  };

  // 获取分类选项
  const getCategoryOptions = (type: 'income' | 'expense', level: number, parentId?: number) => {
    if (!categories) {
      return [];
    }
    
    const typeCategories = categories[type] || [];
    const options: { value: number; label: string }[] = [];
    
    const collectOptions = (cats: Category[], currentLevel: number = 1) => {
      cats.forEach(cat => {
        if (currentLevel === level) {
          // 如果指定了父级ID，只收集该父级下的子分类
          if (parentId === undefined || cat.parent_id === parentId) {
            options.push({ value: cat.id, label: cat.name });
          }
        } else if (currentLevel < level && cat.children && cat.children.length > 0) {
          // 继续向下查找
          collectOptions(cat.children, currentLevel + 1);
        }
      });
    };
    
    collectOptions(typeCategories);
    return options;
  };


  if (isLoading) {
    return (
      <div className="container mt-4">
        {/* 内联按钮样式注入（在页面任意返回分支也可共用） */}
        <style>{buttonStyles}</style>

        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body text-center">
                <LoadingSpinner />
                <p className="mt-3 text-muted">加载中...</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!billRecognition) {
    return (
      <div className="container mt-4">
        <style>{buttonStyles}</style>

        <div className="row">
          <div className="col-12">
            <div className="card">
              <div className="card-body text-center">
                <i className="fas fa-exclamation-triangle text-warning mb-3" style={{ fontSize: '3rem' }}></i>
                <h2 className="card-title">记录不存在</h2>
                <p className="text-muted mb-4">未找到指定的账单识别记录</p>
                <BCButton
                  variant="primary"
                  size="lg"
                  iconClass="fas fa-arrow-left"
                  onClick={() => navigate('/bill-recognition')}
                  minWidth={140}
                >
                  返回上传页面
                </BCButton>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mt-4">
      {/* 注入统一按钮样式 */}
      <style>{buttonStyles}</style>

      <div className="row">
        <div className="col-12">
          {/* 头部 */}
          <div className="card mb-4 shadow-lg border-0">
            <div className="card-header text-white position-relative overflow-hidden" 
                 style={{ 
                   background: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)',
                   padding: '2rem 1.5rem'
                 }}>
              <div className="position-absolute top-0 start-0 w-100 h-100 opacity-10">
                <div style={{
                  background: 'url("data:image/svg+xml,%3Csvg width=%2260%22 height=%2260%22 viewBox=%220 0 60 60%22 xmlns=%22http://www.w3.org/2000/svg%22%3E%3Cg fill=%22none%22 fill-rule=%22evenodd%22%3E%3Cg fill=%22%23ffffff%22 fill-opacity=%220.1%22%3E%3Ccircle cx=%2230%22 cy=%2230%22 r=%224%22/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
                  backgroundSize: '60px 60px'
                }}></div>
              </div>
              <div className="d-flex justify-content-between align-items-center position-relative">
                <div>
                  <h1 className="card-title mb-0 display-6 fw-bold">
                    <i className="fas fa-check-circle me-3 text-success-emphasis"></i>
                    账单确认
                  </h1>
                  <p className="mb-0 mt-3 opacity-85 fs-6">
                    <i className="far fa-clock me-2"></i>
                    识别时间: {new Date(billRecognition.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="d-flex align-items-center gap-3">
                  {/* 统一为 bc-pill，并与按钮同高同内边距 */}
                  <span
                    className={
                      `bc-pill bc-pill-lg ${
                        billRecognition.status === 'completed'
                          ? 'bc-pill-success'
                          : billRecognition.status === 'failed'
                          ? 'bc-pill-danger'
                          : 'bc-pill-warning'
                      }`
                    }
                    style={{ minWidth: 120 }}
                  >
                    <i
                      className={
                        `fas ${
                          billRecognition.status === 'completed'
                            ? 'fa-check-circle'
                            : billRecognition.status === 'failed'
                            ? 'fa-exclamation-circle'
                            : 'fa-clock'
                        }`
                      }
                      aria-hidden="true"
                    />
                    <span>
                      {billRecognition.status === 'completed' ? '识别完成' :
                      billRecognition.status === 'failed' ? '识别失败' : '识别中'}
                    </span>
                    {isPolling && (
                      <span className="spinner-border spinner-border-sm ms-2" role="status" aria-hidden="true"></span>
                    )}
                  </span>

                  {/* 关闭按钮：和左侧胶囊同高同内边距，不再使用 me-2，靠 gap 控距 */}
                  <BCButton
                    variant="outline"
                    size="lg"
                    iconClass="fas fa-times"
                    onClick={() => navigate('/bill-recognition')}
                    title="关闭"
                    minWidth={120}
                  >
                    关闭
                  </BCButton>
                </div>
              </div>
            </div>

            {/* 操作栏 */}
            <div className="card-body bg-light border-top">
              <div className="d-flex justify-content-between align-items-center py-2">
                <div className="d-flex align-items-center gap-4">
                  <div className="form-check">
                    <input
                      type="checkbox"
                      className="form-check-input"
                      id="selectAll"
                      checked={selectedItems.size === billItems.length && billItems.length > 0}
                      onChange={handleSelectAll}
                    />
                    <label className="form-check-label text-muted fw-medium" htmlFor="selectAll">
                      <i className="fas fa-list-check me-2"></i>
                      全选 ({selectedItems.size}/{billItems.length})
                    </label>
                  </div>
                  
                  <div className="d-flex align-items-center gap-3">
                    <label className="form-label mb-0 text-muted fw-medium">
                      <i className="fas fa-university me-2"></i>
                      账户:
                    </label>
                    <select
                      value={selectedAccount || ''}
                      onChange={(e) => setSelectedAccount(Number(e.target.value))}
                      className="form-select form-select-sm rounded-pill shadow-sm border-2"
                      style={{ width: '220px' }}
                    >
                      <option value="">选择账户</option>
                      {accounts.map(account => (
                        <option key={account.id} value={account.id}>
                          {account.name} ({account.type})
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="d-flex gap-3">
                  {/* 统一“保存所有修改”按钮 */}
                  <BCButton
                    variant="success"
                    size="lg"
                    iconClass="fas fa-save"
                    onClick={handleSaveAll}
                    loading={isSaving}
                    minWidth={160}
                  >
                    {isSaving ? '保存中...' : '保存所有修改'}
                  </BCButton>

                  {/* 统一“确认选中”按钮 */}
                  <BCButton
                    variant="primary"
                    size="lg"
                    iconClass="fas fa-check"
                    onClick={handleConfirmItems}
                    disabled={selectedItems.size === 0 || !selectedAccount}
                    loading={isSaving}
                    minWidth={170}
                  >
                    {isSaving ? '确认中...' : `确认选中 (${selectedItems.size})`}
                  </BCButton>
                </div>
              </div>
            </div>
          </div>

          {/* 表格 */}
          <div className="card shadow-lg border-0">
            <div className="card-header bg-white border-bottom-0" style={{ padding: '1.5rem' }}>
              <h5 className="card-title mb-0 text-dark fw-bold">
                <i className="fas fa-list-alt me-3 text-primary"></i>
                识别结果 
                <span className="badge bg-primary-subtle text-primary ms-2 px-3 py-2 rounded-pill">
                  {billItems.length} 条记录
                </span>
              </h5>
            </div>
            <div className="card-body p-0">
              <div className="table-responsive">
                <table className="table table-hover mb-0">
                  <thead className="table-primary">
                    <tr>
                      <th style={{ width: '50px', padding: '1rem 0.75rem' }}>
                        <input
                          type="checkbox"
                          className="form-check-input"
                          checked={selectedItems.size === billItems.length && billItems.length > 0}
                          onChange={handleSelectAll}
                        />
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="far fa-clock me-2"></i>时间
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-tag me-2"></i>类型
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-dollar-sign me-2"></i>金额
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-store me-2"></i>商户
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-folder me-2"></i>大类
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-folder-open me-2"></i>中类
                      </th>
                      <th className="fw-semibold" style={{ padding: '1rem 0.75rem' }}>
                        <i className="fas fa-file me-2"></i>小类
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    {billItems.map((item) => {
                      const editForm = editForms[item.id] || {};
                      return (
                        <tr key={item.id}>
                          <td>
                            <input
                              type="checkbox"
                              className="form-check-input"
                              checked={selectedItems.has(item.id)}
                              onChange={() => handleItemSelect(item.id)}
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={editForm.time || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'time', e.target.value)}
                              placeholder="2025-09-11 15:23"
                            />
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={editForm.type || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'type', e.target.value)}
                            >
                              <option value="expense">支出</option>
                              <option value="income">收入</option>
                              <option value="transfer">转账</option>
                            </select>
                          </td>
                          <td>
                            <input
                              type="number"
                              step="0.01"
                              className="form-control form-control-sm"
                              value={editForm.amount || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'amount', Number(e.target.value))}
                              placeholder="0.00"
                            />
                          </td>
                          <td>
                            <input
                              type="text"
                              className="form-control form-control-sm"
                              value={editForm.merchant || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'merchant', e.target.value)}
                              placeholder="商户名称"
                            />
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={editForm.category1_id || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'category1_id', Number(e.target.value) || undefined)}
                            >
                              <option value="">选择大类</option>
                              {getCategoryOptions(
                                editForm.type === 'transfer' ? 'expense' : (editForm.type as 'income' | 'expense' || 'expense'), 
                                1
                              ).map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={editForm.category2_id || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'category2_id', Number(e.target.value) || undefined)}
                              disabled={!editForm.category1_id}
                            >
                              <option value="">选择中类</option>
                              {getCategoryOptions(
                                editForm.type === 'transfer' ? 'expense' : (editForm.type as 'income' | 'expense' || 'expense'), 
                                2, 
                                editForm.category1_id
                              ).map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                          </td>
                          <td>
                            <select
                              className="form-select form-select-sm"
                              value={editForm.category3_id || ''}
                              onChange={(e) => handleUpdateItem(item.id, 'category3_id', Number(e.target.value) || undefined)}
                              disabled={!editForm.category2_id}
                            >
                              <option value="">选择小类</option>
                              {getCategoryOptions(
                                editForm.type === 'transfer' ? 'expense' : (editForm.type as 'income' | 'expense' || 'expense'), 
                                3, 
                                editForm.category2_id
                              ).map(option => (
                                <option key={option.value} value={option.value}>{option.label}</option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {billItems.length === 0 && (
            <div className="card">
              <div className="card-body text-center py-5">
                <i className="fas fa-inbox text-muted mb-3" style={{ fontSize: '3rem' }}></i>
                <h5 className="text-muted">暂无识别结果</h5>
                <p className="text-muted">请检查账单图片或重新上传</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

const buttonStyles = `
/* ...你现有的 bc-btn 样式保持不变，下面是补充与修正... */

/* 统一：按钮与状态胶囊使用相同的高度体系 */
:root {
  --bc-h-sm: 36px;
  --bc-h-md: 40px;
  --bc-h-lg: 44px;
}

.bc-btn, .bc-pill {
  height: var(--bc-h-md);
  box-sizing: border-box;
  padding-inline: 18px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: .5rem;               /* 用 gap 代替 me-2，避免文字偏右 */
  border-radius: 999px;
  line-height: 1;
  font-weight: 600;
}

/* 尺寸 */
.bc-btn-sm, .bc-pill-sm { height: var(--bc-h-sm); font-size: .875rem; padding-inline: 14px; }
.bc-btn-md, .bc-pill-md { height: var(--bc-h-md); font-size: .95rem; padding-inline: 18px; }
.bc-btn-lg, .bc-pill-lg { height: var(--bc-h-lg); font-size: 1rem; padding-inline: 20px; }

/* 按钮里图标不再额外 margin，完全靠 gap 控制 */
.bc-btn i, .bc-pill i { margin: 0; }

/* 状态胶囊：与按钮风格统一（2px 边框，阴影可选） */
.bc-pill {
  border: 2px solid transparent;
  box-shadow: 0 6px 14px rgba(16, 24, 40, .06);
  white-space: nowrap;
}

/* 胶囊主题色（和按钮保持一致） */
.bc-pill-success { background: #198754; color: #fff; border-color: #198754; }
.bc-pill-danger  { background: #dc3545; color: #fff; border-color: #dc3545; }
/* 警告态用于“识别中” */
.bc-pill-warning { background: #ffc107; color: #111; border-color: #ffc107; }

/* 关闭按钮仍用 outline，但与浅色背景也能看清 */
.bc-btn-outline { border-width: 2px; }
.bg-light .bc-btn-outline, .bg-white .bc-btn-outline {
  color: #0b5ed7; border-color: #0b5ed7;
}
.bg-light .bc-btn-outline:hover:not(:disabled), .bg-white .bc-btn-outline:hover:not(:disabled) {
  background: rgba(13,110,253,.1);
}
`;


export default BillConfirmPage;

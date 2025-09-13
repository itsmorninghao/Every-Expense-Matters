import React, { useState, useEffect } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { toast } from 'react-toastify';
import { apiService } from '../services/api';
import { HierarchicalCategories, Category, CategoryCreate, CategoryUpdate } from '../types';

interface CategoryFormData {
  name: string;
  type: 'income' | 'expense';
  level: number;
  parent_id?: number;
}

const CategoriesPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedType, setSelectedType] = useState<'income' | 'expense'>('expense');
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState<CategoryFormData>({
    name: '',
    type: 'expense',
    level: 1,
    parent_id: undefined
  });

  // 获取层级分类数据
  const { data: categories, isLoading, error } = useQuery<HierarchicalCategories>({
    queryKey: ['hierarchicalCategories'],
    queryFn: () => apiService.getHierarchicalCategories()
  });

  // 创建分类
  const createMutation = useMutation({
    mutationFn: (category: CategoryCreate) => apiService.createCategory(category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hierarchicalCategories'] });
      toast.success('分类创建成功');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || '创建分类失败');
    }
  });

  // 更新分类
  const updateMutation = useMutation({
    mutationFn: ({ id, category }: { id: number; category: CategoryUpdate }) => 
      apiService.updateCategory(id, category),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hierarchicalCategories'] });
      toast.success('分类更新成功');
      resetForm();
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || '更新分类失败');
    }
  });

  // 删除分类
  const deleteMutation = useMutation({
    mutationFn: (id: number) => apiService.deleteCategory(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['hierarchicalCategories'] });
      toast.success('分类删除成功');
    },
    onError: (error: any) => {
      toast.error(error.response?.data?.detail || '删除分类失败');
    }
  });

  const resetForm = () => {
    setFormData({
      name: '',
      type: 'expense',
      level: 1,
      parent_id: undefined
    });
    setShowAddForm(false);
    setEditingCategory(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    if (editingCategory) {
      updateMutation.mutate({
        id: editingCategory.id,
        category: {
          name: formData.name,
          type: formData.type,
          parent_id: formData.parent_id
        }
      });
    } else {
      createMutation.mutate({
        name: formData.name,
        type: formData.type,
        level: formData.level,
        parent_id: formData.parent_id,
        is_active: true
      });
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      type: category.type,
      level: category.level,
      parent_id: category.parent_id
    });
    setShowAddForm(true);
  };

  const handleDelete = (category: Category) => {
    if (window.confirm(`确定要删除分类"${category.name}"吗？`)) {
      deleteMutation.mutate(category.id);
    }
  };

  const renderCategoryTree = (categories: Category[], level: number = 0) => {
    return categories.map(category => (
      <div key={category.id} className={`category-item level-${level}`}>
        <div className="category-header">
          <span className="category-name">
            {'　'.repeat(level * 2)}{category.name}
            <span className="category-level">（{level === 0 ? '大' : level === 1 ? '中' : '小'}类）</span>
          </span>
          <div className="category-actions">
            <button
              onClick={() => handleEdit(category)}
              className="btn btn-sm btn-outline-primary me-2"
            >
              编辑
            </button>
            <button
              onClick={() => handleDelete(category)}
              className="btn btn-sm btn-outline-danger"
            >
              删除
            </button>
          </div>
        </div>
        {category.children && category.children.length > 0 && (
          <div className="category-children">
            {renderCategoryTree(category.children, level + 1)}
          </div>
        )}
      </div>
    ));
  };

  const getParentOptions = (type: 'income' | 'expense', level: number) => {
    if (level === 1) return [];
    
    const typeCategories = categories?.[type] || [];
    const options: { value: number; label: string }[] = [];
    
    const collectOptions = (cats: Category[], currentLevel: number, prefix: string = '') => {
      if (currentLevel === level - 1) {
        cats.forEach(cat => {
          options.push({ value: cat.id, label: prefix + cat.name });
        });
      } else if (currentLevel < level - 1) {
        cats.forEach(cat => {
          if (cat.children) {
            collectOptions(cat.children, currentLevel + 1, prefix + cat.name + ' > ');
          }
        });
      }
    };
    
    collectOptions(typeCategories, 1);
    return options;
  };

  if (isLoading) {
    return (
      <div className="container-fluid">
        <div className="d-flex justify-content-center align-items-center" style={{ height: '400px' }}>
          <div className="spinner-border text-primary" role="status">
            <span className="visually-hidden">加载中...</span>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container-fluid">
        <div className="alert alert-danger">
          加载分类失败，请刷新页面重试
        </div>
      </div>
    );
  }

  return (
    <div className="container-fluid">
      <div className="d-flex justify-content-between align-items-center mb-4">
        <h2>分类管理</h2>
        <button
          onClick={() => setShowAddForm(true)}
          className="btn btn-primary"
        >
          添加分类
        </button>
      </div>

      {/* 分类类型切换 */}
      <div className="mb-4">
        <div className="btn-group" role="group">
          <button
            type="button"
            className={`btn ${selectedType === 'expense' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setSelectedType('expense')}
          >
            支出分类
          </button>
          <button
            type="button"
            className={`btn ${selectedType === 'income' ? 'btn-primary' : 'btn-outline-primary'}`}
            onClick={() => setSelectedType('income')}
          >
            收入分类
          </button>
        </div>
      </div>

      {/* 添加/编辑表单 */}
      {showAddForm && (
        <div className="card mb-4">
          <div className="card-header">
            <h5>{editingCategory ? '编辑分类' : '添加分类'}</h5>
          </div>
          <div className="card-body">
            <form onSubmit={handleSubmit}>
              <div className="row">
                <div className="col-md-3">
                  <label className="form-label">分类名称</label>
                  <input
                    type="text"
                    className="form-control"
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    required
                  />
                </div>
                <div className="col-md-2">
                  <label className="form-label">类型</label>
                  <select
                    className="form-select"
                    value={formData.type}
                    onChange={(e) => setFormData({ ...formData, type: e.target.value as 'income' | 'expense' })}
                  >
                    <option value="expense">支出</option>
                    <option value="income">收入</option>
                  </select>
                </div>
                <div className="col-md-2">
                  <label className="form-label">级别</label>
                  <select
                    className="form-select"
                    value={formData.level}
                    onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value), parent_id: undefined })}
                    disabled={editingCategory !== null}
                  >
                    <option value={1}>大类</option>
                    <option value={2}>中类</option>
                    <option value={3}>小类</option>
                  </select>
                  {editingCategory && (
                    <small className="text-muted">编辑时不能修改级别</small>
                  )}
                </div>
                {formData.level > 1 && (
                  <div className="col-md-3">
                    <label className="form-label">父级分类</label>
                    <select
                      className="form-select"
                      value={formData.parent_id || ''}
                      onChange={(e) => setFormData({ ...formData, parent_id: e.target.value ? parseInt(e.target.value) : undefined })}
                      required
                    >
                      <option value="">请选择父级分类</option>
                      {getParentOptions(formData.type, formData.level).map(option => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
                <div className="col-md-2">
                  <label className="form-label">&nbsp;</label>
                  <div className="d-flex gap-2">
                    <button type="submit" className="btn btn-primary">
                      {editingCategory ? '更新' : '添加'}
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="btn btn-secondary"
                    >
                      取消
                    </button>
                  </div>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 分类列表 */}
      <div className="card">
        <div className="card-header">
          <h5>{selectedType === 'expense' ? '支出' : '收入'}分类</h5>
        </div>
        <div className="card-body">
          {categories && categories[selectedType] && categories[selectedType].length > 0 ? (
            <div className="category-tree">
              {renderCategoryTree(categories[selectedType])}
            </div>
          ) : (
            <div className="text-center text-muted py-4">
              暂无{selectedType === 'expense' ? '支出' : '收入'}分类
            </div>
          )}
        </div>
      </div>

      <style jsx>{`
        .category-item {
          border-bottom: 1px solid #eee;
          padding: 0.75rem 0;
        }
        
        .category-item:last-child {
          border-bottom: none;
        }
        
        .category-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
        }
        
        .category-name {
          font-weight: 500;
        }
        
        .category-level {
          color: #6c757d;
          font-size: 0.875rem;
          margin-left: 0.5rem;
        }
        
        .category-actions {
          display: flex;
          gap: 0.5rem;
        }
        
        .level-1 {
          margin-left: 1rem;
        }
        
        .level-2 {
          margin-left: 2rem;
        }
        
        .category-children {
          margin-top: 0.5rem;
        }
      `}</style>
    </div>
  );
};

export default CategoriesPage;

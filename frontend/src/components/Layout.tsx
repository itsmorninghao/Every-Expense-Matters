import React from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { Nav } from 'react-bootstrap';
import { useAuth } from '../contexts/AuthContext';

const Layout: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { logout } = useAuth();

  const handleLogout = () => {
    if (window.confirm('确定要登出吗？')) {
      logout();
      navigate('/login');
    }
  };

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          {/* 导航栏 */}
          <Nav variant="pills" className="nav-justified mb-4 mt-3">
            <Nav.Item>
              <Nav.Link
                active={isActive('/')}
                onClick={() => navigate('/')}
                className="nav-link"
              >
                仪表盘
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={isActive('/transactions')}
                onClick={() => navigate('/transactions')}
                className="nav-link"
              >
                交易记录
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={isActive('/accounts')}
                onClick={() => navigate('/accounts')}
                className="nav-link"
              >
                账户管理
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={isActive('/add-transaction')}
                onClick={() => navigate('/add-transaction')}
                className="nav-link"
              >
                添加交易
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={isActive('/categories')}
                onClick={() => navigate('/categories')}
                className="nav-link"
              >
                分类管理
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                active={isActive('/bill-recognition')}
                onClick={() => navigate('/bill-recognition')}
                className="nav-link"
              >
                账单识别
              </Nav.Link>
            </Nav.Item>
            <Nav.Item>
              <Nav.Link
                onClick={handleLogout}
                className="nav-link text-danger"
              >
                登出
              </Nav.Link>
            </Nav.Item>
          </Nav>

          {/* 页面内容 */}
          <div className="fade-in">
            <Outlet />
          </div>
        </div>
      </div>
    </div>
  );
};

export default Layout;



import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { apiService } from '../services/api';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorModal from '../components/ErrorModal';

const BillRecognitionPage: React.FC = () => {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [dragActive, setDragActive] = useState(false);
  const [previewImage, setPreviewImage] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [errorModal, setErrorModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  }>({
    isOpen: false,
    title: '',
    message: ''
  });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (e.type === "dragenter" || e.type === "dragover") {
      setDragActive(true);
    } else if (e.type === "dragleave") {
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const showError = (title: string, message: string) => {
    setErrorModal({
      isOpen: true,
      title,
      message
    });
  };

  const closeErrorModal = () => {
    setErrorModal({
      isOpen: false,
      title: '',
      message: ''
    });
  };

  const handleFile = (file: File) => {
    // 检查文件类型
    if (!file.type.startsWith('image/')) {
      showError('文件类型错误', '请选择图片文件（JPG、PNG、GIF等格式）');
      return;
    }

    // 检查文件大小 (10MB)
    if (file.size > 10 * 1024 * 1024) {
      showError('文件过大', '文件大小不能超过10MB，请选择较小的图片文件');
      return;
    }

    setSelectedFile(file);

    // 创建预览
    const reader = new FileReader();
    reader.onload = (e) => {
      setPreviewImage(e.target?.result as string);
    };
    reader.readAsDataURL(file);
  };

  const handleFileInput = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      handleFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      showError('未选择文件', '请先选择要上传的图片文件');
      return;
    }

    setIsUploading(true);
    setUploadProgress(0);

    try {
      const formData = new FormData();
      formData.append('file', selectedFile);

      // 模拟上传进度
      const progressInterval = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInterval);
            return 90;
          }
          return prev + 10;
        });
      }, 200);

      const billRecognition = await apiService.uploadBillImage(selectedFile);

      clearInterval(progressInterval);
      setUploadProgress(100);

      // 跳转到确认页面
      navigate(`/bill-recognition/${billRecognition.id}/confirm`);
      
    } catch (error: any) {
      
      let errorMessage = '上传失败，请重试';
      if (error.response?.data?.detail) {
        errorMessage = error.response.data.detail;
      } else if (error.message) {
        errorMessage = error.message;
      }
      
      showError('上传失败', errorMessage);
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const clearFile = () => {
    setSelectedFile(null);
    setPreviewImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="container mt-4">
      <div className="row">
        <div className="col-12">
          <div className="card">
            <div className="card-header bg-primary text-white">
              <h1 className="card-title mb-0">
                <i className="fas fa-receipt me-2"></i>
                账单识别
              </h1>
              <p className="mb-0 mt-2 opacity-75">
                上传微信、支付宝等账单截图，AI将自动识别并提取交易信息
              </p>
            </div>

            <div className="card-body">
              {!selectedFile ? (
                <div
                  className={`upload-area border-2 border-dashed rounded-lg p-5 text-center transition-all ${
                    dragActive
                      ? 'border-primary bg-light'
                      : 'border-secondary'
                  }`}
                  onDragEnter={handleDrag}
                  onDragLeave={handleDrag}
                  onDragOver={handleDrag}
                  onDrop={handleDrop}
                  style={{ minHeight: '300px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                >
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileInput}
                    className="position-absolute w-100 h-100 opacity-0"
                    style={{ top: 0, left: 0, cursor: 'pointer' }}
                  />
                  
                  <div>
                    <div className="mb-4">
                      <i className="fas fa-cloud-upload-alt text-muted" style={{ fontSize: '3rem' }}></i>
                    </div>
                    
                    <h5 className="text-dark mb-3">
                      拖拽图片到此处，或
                      <span className="text-primary cursor-pointer" style={{ cursor: 'pointer' }}>
                        点击选择文件
                      </span>
                    </h5>
                    <p className="text-muted mb-0">
                      支持 JPG、PNG、GIF 格式，最大 10MB
                    </p>
                  </div>
                </div>
              ) : (
                <div>
                  {/* 图片预览 */}
                  <div className="position-relative mb-4">
                    <img
                      src={previewImage || ''}
                      alt="预览"
                      className="img-fluid rounded shadow-sm border mx-auto d-block"
                      style={{ maxWidth: '400px' }}
                    />
                    <button
                      onClick={clearFile}
                      className="btn btn-danger btn-sm position-absolute"
                      style={{ top: '10px', right: '10px' }}
                      disabled={isUploading}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>

                  {/* 文件信息 */}
                  <div className="card bg-light mb-4">
                    <div className="card-body">
                      <div className="row align-items-center">
                        <div className="col">
                          <h6 className="card-title mb-1">{selectedFile.name}</h6>
                          <small className="text-muted">
                            {(selectedFile.size / 1024 / 1024).toFixed(2)} MB
                          </small>
                        </div>
                        <div className="col-auto">
                          <span className="badge bg-secondary">{selectedFile.type}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* 上传进度 */}
                  {isUploading && (
                    <div className="mb-4">
                      <div className="d-flex justify-content-between mb-2">
                        <span className="text-muted">上传中...</span>
                        <span className="text-muted">{uploadProgress}%</span>
                      </div>
                      <div className="progress">
                        <div
                          className="progress-bar progress-bar-striped progress-bar-animated"
                          role="progressbar"
                          style={{ width: `${uploadProgress}%` }}
                        ></div>
                      </div>
                    </div>
                  )}

                  {/* 操作按钮 */}
                  <div className="d-grid gap-2 d-md-flex justify-content-md-center">
                    <button
                      onClick={handleUpload}
                      disabled={isUploading}
                      className="btn btn-primary btn-lg"
                    >
                      {isUploading ? (
                        <>
                          <LoadingSpinner />
                          <span className="ms-2">识别中...</span>
                        </>
                      ) : (
                        <>
                          <i className="fas fa-magic me-2"></i>
                          开始识别
                        </>
                      )}
                    </button>
                    
                    <button
                      onClick={clearFile}
                      disabled={isUploading}
                      className="btn btn-outline-secondary btn-lg"
                    >
                      <i className="fas fa-redo me-2"></i>
                      重新选择
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* 使用说明 */}
            <div className="card-footer bg-light">
              <h6 className="card-title mb-3">
                <i className="fas fa-info-circle me-2"></i>
                使用说明
              </h6>
              <ul className="list-unstyled mb-0">
                <li className="mb-2">
                  <i className="fas fa-check text-success me-2"></i>
                  支持微信、支付宝等主流支付应用的账单截图
                </li>
                <li className="mb-2">
                  <i className="fas fa-check text-success me-2"></i>
                  确保截图清晰，包含完整的交易信息
                </li>
                <li className="mb-2">
                  <i className="fas fa-check text-success me-2"></i>
                  AI将自动识别交易时间、金额、商户等信息
                </li>
                <li className="mb-0">
                  <i className="fas fa-check text-success me-2"></i>
                  识别完成后可在确认页面进行编辑和调整
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* 错误模态框 */}
      <ErrorModal
        isOpen={errorModal.isOpen}
        onClose={closeErrorModal}
        title={errorModal.title}
        message={errorModal.message}
        onRetry={errorModal.title === '上传失败' ? handleUpload : undefined}
      />
    </div>
  );
};

export default BillRecognitionPage;

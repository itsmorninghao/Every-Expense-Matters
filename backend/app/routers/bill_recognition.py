from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from typing import List
import os
import uuid
import asyncio

from ..database import get_db
from ..auth import get_current_user
from ..schemas import (
    BillRecognitionResponse,
    BillItemResponse,
    BillItemUpdate,
    BillItemsConfirm,
    BillRecognitionData,
)
from .. import crud
from ..config import settings
from ..services.siliconflow import SiliconFlowService
from ..logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/bill-recognition", tags=["账单识别"])


@router.post("/upload", response_model=BillRecognitionResponse)
async def upload_bill_image(
    file: UploadFile = File(...),
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    上传账单截图并进行识别
    """
    logger.info(f"开始处理账单上传请求 - 用户: {current_user['username']}")
    logger.info(
        f"上传文件信息 - 文件名: {file.filename}, 类型: {file.content_type}, 大小: {file.size} bytes"
    )

    # 检查文件类型
    if not file.content_type or not file.content_type.startswith("image/"):
        logger.warning(f"文件类型检查失败 - 不支持的文件类型: {file.content_type}")
        raise HTTPException(status_code=400, detail="只支持图片文件")

    # 检查文件大小
    if file.size and file.size > settings.max_file_size:
        logger.warning(
            f"文件大小检查失败 - 文件大小: {file.size} bytes, 限制: {settings.max_file_size} bytes"
        )
        raise HTTPException(status_code=400, detail="文件大小超过限制")

    logger.info("文件类型和大小检查通过")

    # 创建上传目录
    upload_dir = settings.upload_dir
    os.makedirs(upload_dir, exist_ok=True)
    logger.info(f"上传目录已准备: {upload_dir}")

    # 生成唯一文件名
    file_extension = os.path.splitext(file.filename)[1] if file.filename else ".jpg"
    unique_filename = f"{uuid.uuid4()}{file_extension}"
    file_path = os.path.join(upload_dir, unique_filename)
    logger.info(f"生成唯一文件名: {unique_filename}")

    # 保存文件
    try:
        with open(file_path, "wb") as buffer:
            content = await file.read()
            buffer.write(content)
        logger.info(f"文件保存成功: {file_path}, 实际大小: {len(content)} bytes")
    except Exception as e:
        logger.error(f"文件保存失败: {str(e)}")
        # 如果保存失败，删除可能创建的文件
        if os.path.exists(file_path):
            os.remove(file_path)
            logger.info(f"已清理失败的文件: {file_path}")
        raise HTTPException(status_code=500, detail=f"文件保存失败: {str(e)}")

    # 创建账单识别记录
    bill_recognition = crud.create_bill_recognition(db, file_path)
    logger.info(
        f"创建账单识别记录成功 - ID: {bill_recognition.id}, 状态: {bill_recognition.status}"
    )

    # 异步进行账单识别
    logger.info(f"启动异步账单识别任务 - 账单ID: {bill_recognition.id}")
    asyncio.create_task(process_bill_recognition(bill_recognition.id, file_path, db))

    logger.info(f"账单上传处理完成 - 账单ID: {bill_recognition.id}")
    return bill_recognition


async def process_bill_recognition(
    bill_recognition_id: int, image_path: str, db: Session
):
    """
    异步处理账单识别
    """
    logger.info(
        f"开始异步账单识别处理 - 账单ID: {bill_recognition_id}, 图片路径: {image_path}"
    )

    if not settings.siliconflow_api_key:
        logger.error(f"硅基流动API密钥未配置 - 账单ID: {bill_recognition_id}")
        # 更新状态为失败
        crud.update_bill_recognition(
            db, bill_recognition_id, "failed", raw_response="API密钥未配置"
        )
        logger.info(
            f"账单识别失败 - 账单ID: {bill_recognition_id}, 原因: API密钥未配置"
        )
        return

    logger.info(f"硅基流动API密钥已配置 - 账单ID: {bill_recognition_id}")

    # 初始化硅基流动服务
    siliconflow_service = SiliconFlowService(settings.siliconflow_api_key)
    logger.info(f"硅基流动服务初始化完成 - 账单ID: {bill_recognition_id}")

    try:
        # 调用AI识别
        logger.info(f"开始调用硅基流动API进行图片识别 - 账单ID: {bill_recognition_id}")
        result = await siliconflow_service.recognize_bill(image_path)
        logger.info(
            f"硅基流动API调用完成 - 账单ID: {bill_recognition_id}, 返回结果: {type(result)}"
        )

        if result and "items" in result:
            items_count = len(result["items"])
            logger.info(
                f"识别成功 - 账单ID: {bill_recognition_id}, 识别到 {items_count} 条交易记录"
            )

            # 记录识别到的交易详情
            for i, item in enumerate(result["items"]):
                logger.info(
                    f"交易记录 {i + 1}/{items_count} - 账单ID: {bill_recognition_id}, "
                    f"时间: {item.get('time', 'N/A')}, 类型: {item.get('type', 'N/A')}, "
                    f"金额: {item.get('amount', 'N/A')}, 商户: {item.get('merchant', 'N/A')}"
                )

            # 解析成功，创建账单项目
            recognition_data = BillRecognitionData(items=result["items"])

            # 更新识别记录
            crud.update_bill_recognition(
                db,
                bill_recognition_id,
                "completed",
                raw_response=str(result),
                parsed_data=result,
            )
            logger.info(f"账单识别记录更新为完成状态 - 账单ID: {bill_recognition_id}")

            # 创建账单项目
            created_items = crud.create_bill_items(
                db, bill_recognition_id, recognition_data
            )
            logger.info(
                f"创建账单项目成功 - 账单ID: {bill_recognition_id}, 创建了 {len(created_items)} 个项目"
            )

        else:
            # 识别失败
            logger.warning(f"识别失败 - 账单ID: {bill_recognition_id}, 结果: {result}")
            crud.update_bill_recognition(
                db,
                bill_recognition_id,
                "failed",
                raw_response=str(result) if result else "识别失败",
            )
            logger.info(f"账单识别记录更新为失败状态 - 账单ID: {bill_recognition_id}")

    except Exception as e:
        # 处理异常
        logger.error(
            f"账单识别处理异常 - 账单ID: {bill_recognition_id}, 异常: {str(e)}",
            exc_info=True,
        )
        crud.update_bill_recognition(
            db, bill_recognition_id, "failed", raw_response=f"处理异常: {str(e)}"
        )
        logger.info(
            f"账单识别记录更新为失败状态 - 账单ID: {bill_recognition_id}, 原因: 处理异常"
        )
    finally:
        await siliconflow_service.close()
        logger.info(f"硅基流动服务连接已关闭 - 账单ID: {bill_recognition_id}")
        logger.info(f"异步账单识别处理完成 - 账单ID: {bill_recognition_id}")


@router.get("/", response_model=List[BillRecognitionResponse])
def get_bill_recognitions(
    skip: int = 0,
    limit: int = 100,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    获取用户的账单识别记录列表
    """
    return crud.get_bill_recognitions(db, skip, limit)


@router.get("/{bill_recognition_id}", response_model=BillRecognitionResponse)
def get_bill_recognition(
    bill_recognition_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    获取账单识别记录详情
    """
    bill_recognition = crud.get_bill_recognition(db, bill_recognition_id)
    if not bill_recognition:
        raise HTTPException(status_code=404, detail="账单识别记录不存在")

    return bill_recognition


@router.get("/{bill_recognition_id}/items", response_model=List[BillItemResponse])
def get_bill_items(
    bill_recognition_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    获取账单项目列表
    """
    # 验证权限
    bill_recognition = crud.get_bill_recognition(db, bill_recognition_id)
    if not bill_recognition:
        raise HTTPException(status_code=404, detail="账单识别记录不存在")

    return crud.get_bill_items(db, bill_recognition_id)


@router.put("/items/{bill_item_id}", response_model=BillItemResponse)
def update_bill_item(
    bill_item_id: int,
    item_update: BillItemUpdate,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    更新账单项目
    """
    # 获取账单项目并验证权限
    bill_item = db.query(crud.BillItem).filter(crud.BillItem.id == bill_item_id).first()
    if not bill_item:
        raise HTTPException(status_code=404, detail="账单项目不存在")

    updated_item = crud.update_bill_item(db, bill_item_id, item_update)
    if not updated_item:
        raise HTTPException(status_code=404, detail="更新失败")

    return updated_item


@router.delete("/items/{bill_item_id}")
def delete_bill_item(
    bill_item_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    删除账单项目
    """
    # 获取账单项目并验证权限
    bill_item = db.query(crud.BillItem).filter(crud.BillItem.id == bill_item_id).first()
    if not bill_item:
        raise HTTPException(status_code=404, detail="账单项目不存在")

    success = crud.delete_bill_item(db, bill_item_id)
    if not success:
        raise HTTPException(status_code=404, detail="删除失败")

    return {"message": "删除成功"}


@router.post("/confirm", response_model=dict)
def confirm_bill_items(
    confirm_data: BillItemsConfirm,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    确认账单项目并转换为交易记录
    """
    # 验证账户权限
    account = crud.get_account(db, confirm_data.account_id)
    if not account:
        raise HTTPException(status_code=404, detail="账户不存在")

    # 验证账单项目权限
    for item_id in confirm_data.items:
        bill_item = db.query(crud.BillItem).filter(crud.BillItem.id == item_id).first()
        if not bill_item:
            raise HTTPException(status_code=404, detail=f"账单项目 {item_id} 不存在")

    # 转换为交易记录
    transactions = crud.confirm_bill_items_to_transactions(
        db, confirm_data.items, confirm_data.account_id
    )

    return {
        "message": "确认成功",
        "transactions_created": len(transactions),
        "transaction_ids": [t.id for t in transactions],
    }


@router.get("/{bill_recognition_id}/image")
def get_bill_image(
    bill_recognition_id: int,
    current_user: dict = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    获取账单图片
    """
    bill_recognition = crud.get_bill_recognition(db, bill_recognition_id)
    if not bill_recognition:
        raise HTTPException(status_code=404, detail="账单识别记录不存在")

    if not os.path.exists(bill_recognition.image_path):
        raise HTTPException(status_code=404, detail="图片文件不存在")

    return FileResponse(
        bill_recognition.image_path,
        media_type="image/jpeg",
        filename=f"bill_{bill_recognition_id}.jpg",
    )

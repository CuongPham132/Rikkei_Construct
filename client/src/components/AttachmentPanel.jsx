import { useEffect, useState, useCallback } from 'react';
import { Upload, Button, List, Space, Popconfirm, message, Typography } from 'antd';
import { UploadOutlined, DownloadOutlined, DeleteOutlined, PaperClipOutlined } from '@ant-design/icons';
import { attachmentsApi } from '../api/system.js';
import { errorMessage } from '../api/http.js';

export default function AttachmentPanel({ entityType, entityId }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    if (!entityType || !entityId) return;
    setLoading(true);
    try {
      setItems(await attachmentsApi.list(entityType, entityId));
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [entityType, entityId]);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async ({ file, onSuccess, onError }) => {
    try {
      await attachmentsApi.upload(entityType, entityId, file);
      message.success('Tải tệp lên thành công');
      onSuccess?.('ok');
      load();
    } catch (err) {
      message.error(errorMessage(err));
      onError?.(err);
    }
  };

  const handleDelete = async (id) => {
    try {
      await attachmentsApi.remove(id);
      message.success('Đã xóa tệp');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Upload customRequest={handleUpload} showUploadList={false}>
        <Button icon={<UploadOutlined />}>Tải tệp đính kèm</Button>
      </Upload>
      <List
        style={{ marginTop: 12 }}
        loading={loading}
        dataSource={items}
        locale={{ emptyText: 'Chưa có tệp đính kèm' }}
        renderItem={(item) => (
          <List.Item
            actions={[
              <a key="dl" href={attachmentsApi.downloadUrl(item.id)} target="_blank" rel="noreferrer">
                <Button size="small" icon={<DownloadOutlined />}>Tải về</Button>
              </a>,
              <Popconfirm key="del" title="Xóa tệp này?" onConfirm={() => handleDelete(item.id)}>
                <Button size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>,
            ]}
          >
            <Space>
              <PaperClipOutlined />
              <Typography.Text>{item.file_name}</Typography.Text>
              <Typography.Text type="secondary">({Math.round((item.file_size || 0) / 1024)} KB)</Typography.Text>
            </Space>
          </List.Item>
        )}
      />
    </div>
  );
}

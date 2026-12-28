import { useEffect, useState, useCallback } from 'react';
import {
  Table, Button, Select, Space, Tag, Modal, Form, Input, InputNumber, Tabs, Typography, message,
} from 'antd';
import { PlusOutlined, CheckOutlined, CloseOutlined, EditOutlined } from '@ant-design/icons';
import { inventoryApi } from '../../api/inventory.js';
import { errorMessage } from '../../api/http.js';
import { useAuth } from '../../context/AuthContext.jsx';

const VOUCHER_STATUS = {
  CHO_XAC_NHAN: <Tag color="orange">Chờ xác nhận</Tag>,
  DA_XAC_NHAN: <Tag color="green">Đã xác nhận</Tag>,
  TU_CHOI: <Tag color="red">Từ chối</Tag>,
};

export default function InventoryPage() {
  const { user } = useAuth();
  const perms = user?.permissions || [];
  const canManage = perms.includes('CN03_MANAGE');
  const canCreateVoucher = perms.includes('CN03_VOUCHER_CREATE');
  const canConfirmVoucher = perms.includes('CN03_VOUCHER_CONFIRM');

  const [stock, setStock] = useState([]);
  const [vouchers, setVouchers] = useState([]);
  const [materials, setMaterials] = useState([]);
  const [warehouses, setWarehouses] = useState([]);
  const [units, setUnits] = useState([]);
  const [equipment, setEquipment] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(false);

  const [matOpen, setMatOpen] = useState(false);
  const [whOpen, setWhOpen] = useState(false);
  const [vOpen, setVOpen] = useState(false);
  const [supOpen, setSupOpen] = useState(false);
  const [rejectTarget, setRejectTarget] = useState(null);
  const [eqTarget, setEqTarget] = useState(null);
  const [matForm] = Form.useForm();
  const [whForm] = Form.useForm();
  const [vForm] = Form.useForm();
  const [supForm] = Form.useForm();
  const [rejectForm] = Form.useForm();
  const [eqForm] = Form.useForm();

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [st, v, m, w, u, eq, sup] = await Promise.all([
        inventoryApi.listStock(),
        inventoryApi.listVouchers(),
        inventoryApi.listMaterials(),
        inventoryApi.listWarehouses(),
        inventoryApi.listUnits(),
        inventoryApi.listEquipment(),
        inventoryApi.listSuppliers(),
      ]);
      setStock(st);
      setVouchers(v);
      setMaterials(m);
      setWarehouses(w);
      setUnits(u);
      setEquipment(eq);
      setSuppliers(sup);
    } catch (err) {
      message.error(errorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleCreateMaterial = async (values) => {
    try {
      await inventoryApi.createMaterial(values);
      message.success('Thêm vật tư thành công');
      setMatOpen(false);
      matForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateWarehouse = async (values) => {
    try {
      await inventoryApi.createWarehouse(values);
      message.success('Thêm kho thành công');
      setWhOpen(false);
      whForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateVoucher = async (values) => {
    try {
      await inventoryApi.createVoucher({
        ...values,
        items: [{ material_id: values.material_id, quantity: values.quantity, unit_price: values.unit_price || 0 }],
      });
      message.success('Lập phiếu kho thành công');
      setVOpen(false);
      vForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleConfirm = async (id) => {
    try {
      await inventoryApi.confirmVoucher(id);
      message.success('Đã xác nhận phiếu và cập nhật tồn kho');
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleRejectVoucher = async (values) => {
    try {
      await inventoryApi.rejectVoucher(rejectTarget.id, values);
      message.success('Đã từ chối phiếu kho');
      setRejectTarget(null);
      rejectForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleCreateSupplier = async (values) => {
    try {
      await inventoryApi.createSupplier(values);
      message.success('Thêm nhà cung cấp thành công');
      setSupOpen(false);
      supForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  const handleUpdateEquipment = async (values) => {
    try {
      await inventoryApi.updateEquipmentStatus(eqTarget.id, values);
      message.success('Cập nhật thiết bị thành công');
      setEqTarget(null);
      eqForm.resetFields();
      load();
    } catch (err) {
      message.error(errorMessage(err));
    }
  };

  return (
    <div>
      <Space style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
        <Typography.Title level={4} style={{ margin: 0 }}>Quản lý vật tư, kho & thiết bị (CN03)</Typography.Title>
        <Space>
          {canManage && (
            <>
              <Button icon={<PlusOutlined />} onClick={() => setMatOpen(true)}>Thêm vật tư</Button>
              <Button icon={<PlusOutlined />} onClick={() => setWhOpen(true)}>Thêm kho</Button>
              <Button icon={<PlusOutlined />} onClick={() => setSupOpen(true)}>Thêm nhà cung cấp</Button>
            </>
          )}
          {canCreateVoucher && <Button type="primary" icon={<PlusOutlined />} onClick={() => setVOpen(true)}>Lập phiếu kho</Button>}
        </Space>
      </Space>

      <Tabs
        items={[
          {
            key: 'stock',
            label: 'Tồn kho hiện tại',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={stock}
                columns={[
                  { title: 'Kho', dataIndex: 'warehouse_name' },
                  { title: 'Mã VT', dataIndex: 'material_code', width: 110 },
                  { title: 'Tên vật tư', dataIndex: 'material_name' },
                  { title: 'ĐVT', dataIndex: 'unit_name', width: 80 },
                  { title: 'Tồn kho', dataIndex: 'quantity', render: (q, r) => Number(q) < Number(r.min_stock) ? <Tag color="red">{q} (Thiếu)</Tag> : q },
                  { title: 'Tồn tối thiểu', dataIndex: 'min_stock' },
                ]}
              />
            ),
          },
          {
            key: 'vouchers',
            label: 'Phiếu nhập / xuất / điều chuyển',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={vouchers}
                columns={[
                  { title: 'Mã phiếu', dataIndex: 'transaction_code', width: 120 },
                  { title: 'Loại', dataIndex: 'transaction_type', render: (t) => <Tag color={t === 'RECEIPT' ? 'green' : t === 'ISSUE' ? 'orange' : 'blue'}>{t}</Tag> },
                  { title: 'Kho xuất', dataIndex: 'source_warehouse_name' },
                  { title: 'Kho nhận', dataIndex: 'destination_warehouse_name' },
                  { title: 'Người lập', dataIndex: 'created_by_name' },
                  { title: 'Trạng thái', dataIndex: 'status', render: (s) => VOUCHER_STATUS[s] || s },
                  ...(canConfirmVoucher
                    ? [{
                        title: 'Thao tác',
                        render: (_, r) => r.status === 'CHO_XAC_NHAN' && (
                          <Space>
                            <Button size="small" type="primary" icon={<CheckOutlined />} onClick={() => handleConfirm(r.id)}>Xác nhận</Button>
                            <Button size="small" danger icon={<CloseOutlined />} onClick={() => setRejectTarget(r)}>Từ chối</Button>
                          </Space>
                        ),
                      }]
                    : []),
                ]}
              />
            ),
          },
          {
            key: 'materials',
            label: 'Danh mục vật tư',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={materials}
                columns={[
                  { title: 'Mã VT', dataIndex: 'material_code', width: 110 },
                  { title: 'Tên vật tư', dataIndex: 'name' },
                  { title: 'ĐVT', dataIndex: 'unit_name', width: 90 },
                  { title: 'Tồn tối thiểu', dataIndex: 'min_stock' },
                ]}
              />
            ),
          },
          {
            key: 'equipment',
            label: 'Máy móc, thiết bị',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={equipment}
                columns={[
                  { title: 'Mã TB', dataIndex: 'equipment_code', width: 110 },
                  { title: 'Tên thiết bị', dataIndex: 'equipment_name' },
                  { title: 'Vị trí kho', dataIndex: 'warehouse_name' },
                  { title: 'Công trình', dataIndex: 'project_name' },
                  { title: 'Tình trạng', dataIndex: 'current_status', render: (s) => <Tag>{s}</Tag> },
                  ...(canManage
                    ? [{
                        title: 'Thao tác',
                        render: (_, r) => (
                          <Button size="small" icon={<EditOutlined />} onClick={() => { setEqTarget(r); eqForm.setFieldsValue({ current_status: r.current_status, warehouse_id: r.warehouse_id }); }}>Cập nhật</Button>
                        ),
                      }]
                    : []),
                ]}
              />
            ),
          },
          {
            key: 'suppliers',
            label: 'Nhà cung cấp',
            children: (
              <Table
                rowKey="id"
                loading={loading}
                dataSource={suppliers}
                columns={[
                  { title: 'Mã NCC', dataIndex: 'supplier_code', width: 120 },
                  { title: 'Tên nhà cung cấp', dataIndex: 'name' },
                  { title: 'Điện thoại', dataIndex: 'phone', width: 140 },
                  { title: 'Địa chỉ', dataIndex: 'address' },
                ]}
              />
            ),
          },
        ]}
      />

      <Modal title="Thêm vật tư" open={matOpen} onCancel={() => setMatOpen(false)} onOk={() => matForm.submit()} destroyOnClose>
        <Form form={matForm} layout="vertical" onFinish={handleCreateMaterial}>
          <Form.Item name="material_code" label="Mã vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên vật tư" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="unit_id" label="Đơn vị tính" rules={[{ required: true }]}>
            <Select options={units.map((u) => ({ value: u.id, label: u.name }))} />
          </Form.Item>
          <Form.Item name="min_stock" label="Mức tồn tối thiểu" initialValue={0}><InputNumber min={0} style={{ width: '100%' }} /></Form.Item>
        </Form>
      </Modal>

      <Modal title="Thêm kho" open={whOpen} onCancel={() => setWhOpen(false)} onOk={() => whForm.submit()} destroyOnClose>
        <Form form={whForm} layout="vertical" onFinish={handleCreateWarehouse}>
          <Form.Item name="warehouse_code" label="Mã kho" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="warehouse_name" label="Tên kho" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="warehouse_type" label="Loại kho" initialValue="CENTRAL">
            <Select options={[{ value: 'CENTRAL', label: 'Kho tổng công ty' }, { value: 'PROJECT', label: 'Kho công trình' }]} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="Lập phiếu kho" open={vOpen} onCancel={() => setVOpen(false)} onOk={() => vForm.submit()} destroyOnClose>
        <Form form={vForm} layout="vertical" onFinish={handleCreateVoucher}>
          <Form.Item name="transaction_type" label="Loại phiếu" rules={[{ required: true }]}>
            <Select options={[
              { value: 'RECEIPT', label: 'Nhập kho' },
              { value: 'ISSUE', label: 'Xuất kho' },
              { value: 'TRANSFER', label: 'Điều chuyển kho' },
            ]} />
          </Form.Item>
          <Form.Item name="source_warehouse_id" label="Kho xuất (nếu Xuất / Điều chuyển)">
            <Select allowClear options={warehouses.map((w) => ({ value: w.id, label: w.warehouse_name }))} />
          </Form.Item>
          <Form.Item name="destination_warehouse_id" label="Kho nhận (nếu Nhập / Điều chuyển)">
            <Select allowClear options={warehouses.map((w) => ({ value: w.id, label: w.warehouse_name }))} />
          </Form.Item>
          <Form.Item name="material_id" label="Vật tư" rules={[{ required: true }]}>
            <Select options={materials.map((m) => ({ value: m.id, label: `${m.material_code} - ${m.name}` }))} />
          </Form.Item>
          <Form.Item name="quantity" label="Số lượng" rules={[{ required: true }]}>
            <InputNumber min={0.001} style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title="Thêm nhà cung cấp" open={supOpen} onCancel={() => setSupOpen(false)} onOk={() => supForm.submit()} destroyOnClose>
        <Form form={supForm} layout="vertical" onFinish={handleCreateSupplier}>
          <Form.Item name="supplier_code" label="Mã nhà cung cấp" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="name" label="Tên nhà cung cấp" rules={[{ required: true }]}><Input /></Form.Item>
          <Form.Item name="phone" label="Số điện thoại"><Input /></Form.Item>
          <Form.Item name="address" label="Địa chỉ"><Input /></Form.Item>
        </Form>
      </Modal>

      <Modal title={`Từ chối phiếu: ${rejectTarget?.transaction_code || ''}`} open={Boolean(rejectTarget)} onCancel={() => setRejectTarget(null)} onOk={() => rejectForm.submit()} destroyOnClose>
        <Form form={rejectForm} layout="vertical" onFinish={handleRejectVoucher}>
          <Form.Item name="reason" label="Lý do từ chối" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
        </Form>
      </Modal>

      <Modal title={`Cập nhật thiết bị: ${eqTarget?.equipment_name || ''}`} open={Boolean(eqTarget)} onCancel={() => setEqTarget(null)} onOk={() => eqForm.submit()} destroyOnClose>
        <Form form={eqForm} layout="vertical" onFinish={handleUpdateEquipment}>
          <Form.Item name="current_status" label="Tình trạng" rules={[{ required: true }]}>
            <Select options={[
              { value: 'AVAILABLE', label: 'Sẵn sàng' },
              { value: 'IN_USE', label: 'Đang sử dụng' },
              { value: 'MAINTENANCE', label: 'Bảo trì' },
              { value: 'BROKEN', label: 'Hỏng' },
            ]} />
          </Form.Item>
          <Form.Item name="warehouse_id" label="Kho lưu trữ">
            <Select allowClear options={warehouses.map((w) => ({ value: w.id, label: w.warehouse_name }))} />
          </Form.Item>
          <Form.Item name="note" label="Ghi chú"><Input.TextArea rows={2} /></Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

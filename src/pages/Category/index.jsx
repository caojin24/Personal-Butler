import { useEffect, useState } from "react";
import { Table, Button, Modal, Form, Input, Popconfirm, message } from "antd";
import {
  PlusOutlined,
  EditOutlined,
  DeleteOutlined,
  VideoCameraOutlined,
  CustomerServiceOutlined,
  CloudOutlined,
  PhoneOutlined,
  LaptopOutlined,
  CarOutlined,
  HomeOutlined,
  ShoppingOutlined,
  SkinOutlined,
  MedicineBoxOutlined,
  BookOutlined,
  BankOutlined,
  WifiOutlined,
  RocketOutlined,
  StarOutlined,
  HeartOutlined,
  RobotOutlined,
} from "@ant-design/icons";
import * as api from "../../services/api";
import { useStore } from "../../store";

const ICON_MAP = {
  VideoCameraOutlined: VideoCameraOutlined,
  CustomerServiceOutlined: CustomerServiceOutlined,
  CloudOutlined: CloudOutlined,
  PhoneOutlined: PhoneOutlined,
  LaptopOutlined: LaptopOutlined,
  CarOutlined: CarOutlined,
  HomeOutlined: HomeOutlined,
  ShoppingOutlined: ShoppingOutlined,
  SkinOutlined: SkinOutlined,
  MedicineBoxOutlined: MedicineBoxOutlined,
  BookOutlined: BookOutlined,
  BankOutlined: BankOutlined,
  WifiOutlined: WifiOutlined,
  RocketOutlined: RocketOutlined,
  StarOutlined: StarOutlined,
  HeartOutlined: HeartOutlined,
  RobotOutlined: RobotOutlined,
};

const ICONS = Object.keys(ICON_MAP);

const COLORS = [
  "#1890ff",
  "#52c41a",
  "#722ed1",
  "#fa8c16",
  "#f5222d",
  "#faad14",
  "#13c2c2",
  "#2f54eb",
  "#eb2f96",
  "#a0d911",
];

export default function Category() {
  const [data, setData] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();
  const { setCategories } = useStore();
  const [selectedIcon, setSelectedIcon] = useState(null);
  const [selectedColor, setSelectedColor] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const res = await api.getCategories();
      setData(res);
      setCategories(res);
    } catch (e) {
      message.error("加载失败: " + e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleAdd = () => {
    setEditingItem(null);
    setSelectedIcon(null);
    setSelectedColor(null);
    form.resetFields();
    setModalVisible(true);
  };

  const handleEdit = (record) => {
    setEditingItem(record);
    setSelectedIcon(record.icon);
    setSelectedColor(record.color);
    form.setFieldsValue(record);
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteCategory(id);
      message.success("删除成功");
      loadData();
    } catch (e) {
      message.error("删除失败: " + e);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      if (editingItem) {
        await api.updateCategory({ ...values, id: editingItem.id });
        message.success("更新成功");
      } else {
        await api.addCategory(values);
        message.success("添加成功");
      }
      setModalVisible(false);
      loadData();
    } catch (e) {
      if (e.errorFields) return;
      message.error("操作失败: " + e);
    }
  };

  const columns = [
    {
      title: "图标",
      dataIndex: "icon",
      width: 80,
      render: (icon) => {
        const IconComponent = ICON_MAP[icon];
        return IconComponent ? <IconComponent style={{ fontSize: 20 }} /> : null;
      },
    },
    {
      title: "名称",
      dataIndex: "name",
    },
    {
      title: "颜色",
      dataIndex: "color",
      width: 100,
      render: (color) => (
        <div
          style={{
            width: 24,
            height: 24,
            borderRadius: 4,
            background: color,
          }}
        />
      ),
    },
    {
      title: "操作",
      width: 120,
      render: (_, record) => (
        <>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => handleEdit(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确定删除该分类？"
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16 }}>
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增分类
        </Button>
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        loading={loading}
        pagination={false}
      />

      <Modal
        title={editingItem ? "编辑分类" : "新增分类"}
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="名称"
            rules={[{ required: true, message: "请输入分类名称" }]}
          >
            <Input placeholder="请输入分类名称" />
          </Form.Item>
          <Form.Item
            name="icon"
            label="图标"
            rules={[{ required: true, message: "请选择图标" }]}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {ICONS.map((icon) => {
                const IconComponent = ICON_MAP[icon];
                return (
                  <div
                    key={icon}
                    onClick={() => {
                      setSelectedIcon(icon);
                      form.setFieldValue("icon", icon);
                    }}
                    style={{
                      width: 36,
                      height: 36,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      cursor: "pointer",
                      border:
                        selectedIcon === icon
                          ? "2px solid #1890ff"
                          : "1px solid #d9d9d9",
                      borderRadius: 4,
                    }}
                  >
                    {IconComponent && <IconComponent />}
                  </div>
                );
              })}
            </div>
          </Form.Item>
          <Form.Item
            name="color"
            label="颜色"
            rules={[{ required: true, message: "请选择颜色" }]}
          >
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
              {COLORS.map((color) => (
                <div
                  key={color}
                  onClick={() => {
                    setSelectedColor(color);
                    form.setFieldValue("color", color);
                  }}
                  style={{
                    width: 32,
                    height: 32,
                    background: color,
                    cursor: "pointer",
                    borderRadius: 4,
                    border:
                      selectedColor === color
                        ? "2px solid #000"
                        : "2px solid transparent",
                  }}
                />
              ))}
            </div>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

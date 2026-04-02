import { useEffect, useState } from "react";
import {
  Table,
  Button,
  Modal,
  Form,
  Input,
  Select,
  DatePicker,
  Popconfirm,
  message,
  Space,
} from "antd";
import { PlusOutlined, DeleteOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import * as api from "../../services/api";

const { Option } = Select;

export default function Bill() {
  const [data, setData] = useState([]);
  const [subscriptions, setSubscriptions] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [form] = Form.useForm();
  const [filterCategory, setFilterCategory] = useState(null);
  const [filterDateRange, setFilterDateRange] = useState(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [bills, subs, cats] = await Promise.all([
        api.getBills(),
        api.getSubscriptions(),
        api.getCategories(),
      ]);
      setData(bills);
      setSubscriptions(subs);
      setCategories(cats);
    } catch (e) {
      message.error("加载失败: " + e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const getSubInfo = (subId) => {
    return subscriptions.find((s) => s.id === subId) || null;
  };

  const getCategoryInfo = (categoryId) => {
    return categories.find((c) => c.id === categoryId) || {};
  };

  const filteredData = data.filter((item) => {
    const sub = getSubInfo(item.subscription_id);
    const matchCategory =
      !filterCategory || (sub && sub.category_id === filterCategory);
    const matchDate =
      !filterDateRange ||
      (dayjs(item.date).isAfter(dayjs(filterDateRange[0]).subtract(1, "day")) &&
        dayjs(item.date).isBefore(dayjs(filterDateRange[1]).add(1, "day")));
    return matchCategory && matchDate;
  });

  const handleAdd = () => {
    form.resetFields();
    setModalVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteBill(id);
      message.success("删除成功");
      loadData();
    } catch (e) {
      message.error("删除失败: " + e);
    }
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        subscription_id: values.subscription_id || null,
        date: values.date ? values.date.format("YYYY-MM-DD") : "",
      };
      await api.addBill(payload);
      message.success("添加成功");
      setModalVisible(false);
      loadData();
    } catch (e) {
      if (e.errorFields) return;
      message.error("操作失败: " + e);
    }
  };

  const columns = [
    {
      title: "日期",
      dataIndex: "date",
      sorter: (a, b) => dayjs(a.date).unix() - dayjs(b.date).unix(),
    },
    {
      title: "关联订阅",
      dataIndex: "subscription_id",
      render: (subId) => {
        if (!subId) return "-";
        const sub = getSubInfo(subId);
        if (!sub) return "-";
        const cat = getCategoryInfo(sub.category_id);
        return (
          <Space>
            <span
              style={{
                display: "inline-block",
                width: 8,
                height: 8,
                borderRadius: "50%",
                background: cat.color || "#ccc",
              }}
            />
            {sub.name}
          </Space>
        );
      },
    },
    {
      title: "金额",
      dataIndex: "amount",
      render: (amount) => `¥${parseFloat(amount).toFixed(2)}`,
      sorter: (a, b) => parseFloat(a.amount) - parseFloat(b.amount),
    },
    {
      title: "备注",
      dataIndex: "remark",
      ellipsis: true,
    },
    {
      title: "操作",
      width: 100,
      render: (_, record) => (
        <Popconfirm
          title="确定删除该账单？"
          onConfirm={() => handleDelete(record.id)}
          okText="确定"
          cancelText="取消"
        >
          <Button type="link" danger icon={<DeleteOutlined />}>
            删除
          </Button>
        </Popconfirm>
      ),
    },
  ];

  return (
    <div>
      <div
        style={{
          marginBottom: 16,
          display: "flex",
          gap: 12,
          alignItems: "center",
          flexWrap: "wrap",
        }}
      >
        <Button type="primary" icon={<PlusOutlined />} onClick={handleAdd}>
          新增账单
        </Button>
        <Select
          placeholder="按分类筛选"
          style={{ width: 160 }}
          allowClear
          onChange={setFilterCategory}
        >
          {categories.map((c) => (
            <Option key={c.id} value={c.id}>
              <Space>
                <span
                  style={{
                    display: "inline-block",
                    width: 8,
                    height: 8,
                    borderRadius: "50%",
                    background: c.color,
                  }}
                />
                {c.name}
              </Space>
            </Option>
          ))}
        </Select>
        <DatePicker.RangePicker
          onChange={(dates) => {
            if (dates) {
              setFilterDateRange([dates[0], dates[1]]);
            } else {
              setFilterDateRange(null);
            }
          }}
        />
      </div>

      <Table
        columns={columns}
        dataSource={filteredData}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
      />

      <Modal
        title="新增账单"
        open={modalVisible}
        onOk={handleSubmit}
        onCancel={() => setModalVisible(false)}
        okText="确定"
        cancelText="取消"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 16 }}>
          <Form.Item
            name="subscription_id"
            label="关联订阅（可选）"
          >
            <Select placeholder="不关联则视为独立账单" allowClear>
              {subscriptions.map((s) => {
                const cat = getCategoryInfo(s.category_id);
                return (
                  <Option key={s.id} value={s.id}>
                    <Space>
                      <span
                        style={{
                          display: "inline-block",
                          width: 8,
                          height: 8,
                          borderRadius: "50%",
                          background: cat.color || "#ccc",
                        }}
                      />
                      {s.name}
                    </Space>
                  </Option>
                );
              })}
            </Select>
          </Form.Item>
          <Form.Item
            name="amount"
            label="金额"
            rules={[{ required: true, message: "请输入金额" }]}
          >
            <Input type="number" prefix="¥" placeholder="0.00" />
          </Form.Item>
          <Form.Item
            name="date"
            label="日期"
            rules={[{ required: true, message: "请选择日期" }]}
          >
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={2} placeholder="可选" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

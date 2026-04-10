import { useEffect, useState } from "react";
import {
  Table,
  Button,
  Drawer,
  Form,
  Input,
  Select,
  DatePicker,
  Popconfirm,
  message,
  Space,
} from "antd";
import { PlusOutlined, EditOutlined, DeleteOutlined } from "@ant-design/icons";
import { Switch } from "antd";
import dayjs from "dayjs";
import * as api from "../../services/api";
import { useStore } from "../../store";

const { Option } = Select;

export default function Subscription() {
  const [data, setData] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(false);
  const [drawerVisible, setDrawerVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [form] = Form.useForm();
  const [filterCategory, setFilterCategory] = useState(null);
  const [searchText, setSearchText] = useState("");
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const { setSubscriptions } = useStore();

  const loadData = async () => {
    setLoading(true);
    try {
      const [subs, cats] = await Promise.all([
        api.getSubscriptions(),
        api.getCategories(),
      ]);
      setData(subs);
      setCategories(cats);
      setSubscriptions(subs);
    } catch (e) {
      message.error("加载失败: " + e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredData = data.filter((item) => {
    const matchCategory = !filterCategory || item.category_id === filterCategory;
    const matchSearch =
      !searchText || item.name.toLowerCase().includes(searchText.toLowerCase());
    const matchYear =
      !selectedYear || !item.start_date || dayjs(item.start_date).year() === selectedYear;
    const matchMonth =
      !selectedMonth || !item.start_date || dayjs(item.start_date).month() + 1 === selectedMonth;
    return matchCategory && matchSearch && matchYear && matchMonth;
  });

  // 计算筛选后费用总和
  const totalAmount = filteredData.reduce(
    (sum, item) => sum + parseFloat(item.amount || 0),
    0
  );


  const getCategoryInfo = (categoryId) => {
    return categories.find((c) => c.id === categoryId) || {};
  };

  const handleAdd = () => {
    setEditingItem(null);
    form.resetFields();
    setDrawerVisible(true);
  };

  const handleEdit = (record) => {
    setEditingItem(record);
    form.setFieldsValue({
      ...record,
      category_id: Number(record.category_id),
      amount: Number(record.amount),
      start_date: record.start_date ? dayjs(record.start_date) : null,
      remark: record.remark || "",
      notify_before_days: record.notify_before_days === 1,
    });
    setDrawerVisible(true);
  };

  const handleDelete = async (id) => {
    try {
      await api.deleteSubscription(id);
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
        name: values.name,
        category_id: Number(values.category_id),
        amount: Number(values.amount),
        cycle: values.cycle,
        start_date: values.start_date
          ? values.start_date.format("YYYY-MM-DD")
          : null,
        remark: values.remark || null,
        notify_before_days: values.notify_before_days ? 1 : 0,
      };
      if (editingItem) {
        await api.updateSubscription({ ...payload, id: editingItem.id });
        message.success("更新成功");
      } else {
        await api.addSubscription(payload);
        message.success("添加成功");
      }
      setDrawerVisible(false);
      loadData();
    } catch (e) {
      if (e.errorFields) return;
      message.error("操作失败: " + e);
    }
  };

  const columns = [
    {
      title: "名称",
      dataIndex: "name",
    },
    {
      title: "分类",
      dataIndex: "category_id",
      render: (categoryId) => {
        const cat = getCategoryInfo(categoryId);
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
            {cat.name || "-"}
          </Space>
        );
      },
    },
    {
      title: "费用",
      dataIndex: "amount",
      render: (amount) => `¥${parseFloat(amount).toFixed(2)}`,
    },
    {
      title: "周期",
      dataIndex: "cycle",
      render: (cycle) => {
        const cycleMap = { monthly: "月付", quarterly: "季付", yearly: "年付" };
        return cycleMap[cycle] || cycle;
      },
    },
    {
      title: "起始日期",
      dataIndex: "start_date",
    },
    {
      title: "备注",
      dataIndex: "remark",
      ellipsis: true,
    },
    {
      title: "到期通知",
      dataIndex: "notify_before_days",
      render: (val) => (val ? "是" : "否"),
    },
    {
      title: "操作",
      width: 150,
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
            title="确定删除该订阅？"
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
          新增订阅
        </Button>
        <Input.Search
          placeholder="搜索订阅名称"
          style={{ width: 200 }}
          onSearch={setSearchText}
          allowClear
        />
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
        <Select
          value={selectedYear}
          onChange={setSelectedYear}
          style={{ width: 100 }}
          allowClear
          placeholder="全部年份"
        >
          {Array.from({ length: 5 }, (_, i) => dayjs().year() - i).map((year) => (
            <Option key={year} value={year}>{year}年</Option>
          ))}
        </Select>
        <Select
          value={selectedMonth}
          onChange={setSelectedMonth}
          style={{ width: 100 }}
          allowClear
          placeholder="全部月"
        >
          {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
            <Option key={month} value={month}>{month}月</Option>
          ))}
        </Select>
      </div>

      <Table
        columns={columns}
        dataSource={filteredData}
        rowKey="id"
        loading={loading}
        pagination={{ pageSize: 10 }}
        footer={() => (
          <div style={{ fontWeight: "bold", color: "#333" }}>
            总费用：¥{totalAmount.toFixed(2)} | 共 {filteredData.length} 个订阅 | {new Set(filteredData.map((d) => d.category_id)).size} 个分类
          </div>
        )}
      />

      <Drawer
        title={editingItem ? "编辑订阅" : "新增订阅"}
        open={drawerVisible}
        onClose={() => setDrawerVisible(false)}
        width={400}
        extra={
          <Button type="primary" onClick={handleSubmit}>
            确定
          </Button>
        }
      >
        <Form form={form} layout="vertical">
          <Form.Item
            name="name"
            label="订阅名称"
            rules={[{ required: true, message: "请输入订阅名称" }]}
          >
            <Input placeholder="如：Netflix、爱奇艺会员" />
          </Form.Item>
          <Form.Item
            name="category_id"
            label="分类"
            rules={[{ required: true, message: "请选择分类" }]}
          >
            <Select placeholder="请选择分类">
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
          </Form.Item>
          <Form.Item
            name="amount"
            label="费用"
            rules={[{ required: true, message: "请输入费用" }]}
          >
            <Input type="number" prefix="¥" placeholder="0.00" />
          </Form.Item>
          <Form.Item
            name="cycle"
            label="付款周期"
            rules={[{ required: true, message: "请选择周期" }]}
          >
            <Select placeholder="请选择周期">
              <Option value="monthly">月付</Option>
              <Option value="quarterly">季付</Option>
              <Option value="yearly">年付</Option>
            </Select>
          </Form.Item>
          <Form.Item name="start_date" label="起始日期">
            <DatePicker style={{ width: "100%" }} />
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={3} placeholder="可选" />
          </Form.Item>
          <Form.Item name="notify_before_days" label="到期前通知" valuePropName="checked">
            <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            <span style={{ marginLeft: 8, color: "#888" }}>开启后，到期前1天发送系统通知</span>
          </Form.Item>
        </Form>
      </Drawer>
    </div>
  );
}

import { useEffect, useState, useRef } from "react";
import { Card, Row, Col, Statistic, Table, Spin, message, Select } from "antd";
import {
  DollarOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import { Pie, Line } from "@ant-design/charts";
import dayjs from "dayjs";
import * as api from "../../services/api";

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [monthlyStats, setMonthlyStats] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);
  const [selectedYear, setSelectedYear] = useState(dayjs().year());
  const [selectedMonth, setSelectedMonth] = useState(dayjs().month() + 1);
  const [selectedYearCategories, setSelectedYearCategories] = useState([]);
  const [selectedMonthCategories, setSelectedMonthCategories] = useState([]);
  const yearPieRef = useRef(null);
  const monthPieRef = useRef(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [yearlyStats, monthlyStats, subs] = await Promise.all([
        api.getDashboardStats(selectedYear, "year"),
        api.getDashboardStats(selectedYear, "month"),
        api.getSubscriptions(),
      ]);
      setStats(yearlyStats);
      setSubscriptions(subs);
      setMonthlyStats(monthlyStats);
    } catch (e) {
      message.error("加载失败: " + e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [selectedYear]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", marginTop: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  const upcomingRenewals = subscriptions
    .map((s) => {
      const startDate = dayjs(s.start_date);
      const now = dayjs();
      let nextRenewal;
      if (s.cycle === "monthly") {
        const monthsSinceStart = now.diff(startDate, "month");
        nextRenewal = startDate.add(monthsSinceStart + 1, "month");
      } else if (s.cycle === "quarterly") {
        const monthsSinceStart = now.diff(startDate, "month");
        const periodsElapsed = Math.floor(monthsSinceStart / 3);
        nextRenewal = startDate.add((periodsElapsed + 1) * 3, "month");
      } else {
        const yearsSinceStart = now.diff(startDate, "year");
        nextRenewal = startDate.add(yearsSinceStart + 1, "year");
      }
      const daysUntil = nextRenewal.diff(now, "day");
      return { ...s, nextRenewal: nextRenewal.format("YYYY-MM-DD"), daysUntil };
    })
    .filter((s) => s.daysUntil <= 30)
    .sort((a, b) => a.daysUntil - b.daysUntil)
    .slice(0, 5);

  // 直接使用后端返回的数据
  const categoryBreakdown = stats?.category_breakdown || [];

  // 计算年度筛选后的总额
  const yearFilteredTotal = selectedYearCategories.length > 0
    ? categoryBreakdown
        .filter(item => selectedYearCategories.includes(item.category_name))
        .reduce((sum, item) => sum + parseFloat(item.amount), 0)
    : parseFloat(stats?.yearly_total || 0);

  // 计算月度筛选后的总额
  const monthFilteredTotal = selectedMonthCategories.length > 0
    ? (monthlyStats?.category_breakdown || [])
        .filter(item => selectedMonthCategories.includes(item.category_name))
        .reduce((sum, item) => sum + parseFloat(item.amount), 0)
    : parseFloat(monthlyStats?.total_this_month || 0);

  const pieConfig = {
    data: categoryBreakdown,
    angleField: "amount",
    colorField: "category_name",
    radius: 0.8,
    label: {
      text: "category_name",
      style: { fontWeight: "bold" },
    },
    legend: {
      itemName: {
        style: {
          cursor: "pointer",
        },
      },
    },
    interactions: [{ type: "legend-filter", enable: false }],
    state: {
      active: { style: { lineWidth: 2, stroke: "#000" } },
    },
    onReady: ({chart}) => {
      // element:click 包含完整数据，通过 data.data 获取分类名
      chart.on("element:click", (evt) => {
        const categoryName = evt.data?.data?.category_name;
        console.log("year element click:", categoryName, evt.data);
        if (categoryName) {
          setSelectedYearCategories((prev) =>
            prev.includes(categoryName)
              ? prev.filter((cat) => cat !== categoryName)
              : [...prev, categoryName]
          );
        }
      });
    },
  };

  const monthlyPieConfig = {
    data: monthlyStats?.category_breakdown || [],
    angleField: "amount",
    colorField: "category_name",
    radius: 0.8,
    label: {
      text: "category_name",
      style: { fontWeight: "bold" },
    },
    legend: {
      itemName: {
        style: {
          cursor: "pointer",
        },
      },
    },
    interactions: [{ type: "legend-filter", enable: false }],
    state: {
      active: { style: { lineWidth: 2, stroke: "#000" } },
    },
    onReady: ({chart}) => {
      // element:click 包含完整数据，通过 data.data 获取分类名
      chart.on("element:click", (evt) => {
        evt?.event?.preventDefault?.();
        const categoryName = evt.data?.data?.category_name;
        console.log("month element click:", categoryName, evt.data);
        if (categoryName) {
          setSelectedMonthCategories((prev) =>
            prev.includes(categoryName)
              ? prev.filter((cat) => cat !== categoryName)
              : [...prev, categoryName]
          );
        }
      });
    },
  };

  const lineConfig = {
    data:
      stats?.monthly_trend?.map((item) => ({
        month: item.month,
        amount: item.amount,
      })) || [],
    xField: "month",
    yField: "amount",
    point: { size: 4, shape: "circle" },
    label: { text: (d) => `¥${parseFloat(d.amount).toFixed(0)}` },
    smooth: true,
  };

  const renewalColumns = [
    { title: "订阅名称", dataIndex: "name" },
    { title: "下次续费", dataIndex: "nextRenewal" },
    {
      title: "距今天数",
      dataIndex: "daysUntil",
      render: (d) => (d <= 7 ? <span style={{ color: "#f5222d" }}>{d}天</span> : `${d}天`),
    },
  ];

  // 月份新增订阅筛选 - 根据起始日期的月份筛选
  const monthNewSubscriptions = subscriptions.filter((s) => {
    if (!s.start_date) return false;
    const d = dayjs(s.start_date);
    const yearMatch = d.year() === selectedYear;
    const monthMatch = d.month() + 1 === selectedMonth;
    return yearMatch && monthMatch;
  });

  // 计算筛选后订阅的费用总和
  const totalSubscriptionFee = monthNewSubscriptions.reduce(
    (sum, s) => sum + parseFloat(s.amount || 0),
    0
  );

  const newSubColumns = [
    { title: "订阅名称", dataIndex: "name" },
    { title: "费用", dataIndex: "amount", render: (a) => `¥${parseFloat(a).toFixed(2)}` },
    {
      title: "周期",
      dataIndex: "cycle",
      render: (c) => ({ monthly: "月付", quarterly: "季付", yearly: "年付" }[c] || c),
    },
    { title: "起始日期", dataIndex: "start_date" },
    { title: "备注", dataIndex: "remark" },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: "flex", gap: 16, alignItems: "center" }}>
        <Select
          value={selectedYear}
          onChange={setSelectedYear}
          style={{ width: 120 }}
        >
          {Array.from({ length: 5 }, (_, i) => dayjs().year() - i).map((year) => (
            <Select.Option key={year} value={year}>{year}年</Select.Option>
          ))}
        </Select>
      </div>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="本月支出"
              value={parseFloat(monthlyStats?.total_this_month || 0).toFixed(2)}
              prefix={<DollarOutlined />}
              suffix="元"
              precision={2}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="订阅总数"
              value={subscriptions.length}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="本年支出"
              value={parseFloat(stats?.yearly_total || 0).toFixed(2)}
              prefix={<DollarOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均月支出"
              value={stats?.yearly_avg?.toFixed(2) || 0}
              prefix={<DollarOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="消费分类占比（本年）">
            <Statistic
              title={selectedYearCategories.length > 0 ? "筛选后总额" : "年度总额"}
              value={yearFilteredTotal.toFixed(2)}
              prefix={<DollarOutlined />}
              suffix="元"
              style={{ marginBottom: 16 }}
            />
            {selectedYearCategories.length > 0 && (
              <div style={{ marginBottom: 8, fontSize: 12, color: "#666" }}>
                已选择: {selectedYearCategories.join(", ")}
              </div>
            )}
            <div style={{ height: 280 }}>
              <Pie {...pieConfig} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="消费分类占比（本月）">
            <Statistic
              title={selectedMonthCategories.length > 0 ? "筛选后总额" : "月度总额"}
              value={monthFilteredTotal.toFixed(2)}
              prefix={<DollarOutlined />}
              suffix="元"
              style={{ marginBottom: 16 }}
            />
            {selectedMonthCategories.length > 0 && (
              <div style={{ marginBottom: 8, fontSize: 12, color: "#666" }}>
                已选择: {selectedMonthCategories.join(", ")}
              </div>
            )}
            <div style={{ height: 280 }}>
              <Pie {...monthlyPieConfig} />
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={24}>
          <Card title="近6个月消费趋势">
            <div style={{ height: 300 }}>
              <Line {...lineConfig} />
            </div>
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={24}>
          <Card
            title={`${selectedYear}年新增订阅`}
            extra={
              <Select
                value={selectedMonth}
                onChange={setSelectedMonth}
                style={{ width: 100 }}
              >
                {Array.from({ length: 12 }, (_, i) => i + 1).map((month) => (
                  <Select.Option key={month} value={month}>{month}月</Select.Option>
                ))}
              </Select>
            }
          >
            <Table
              columns={newSubColumns}
              dataSource={monthNewSubscriptions}
              rowKey="id"
              pagination={{ pageSize: 10 }}
              locale={{ emptyText: "本月无新增订阅" }}
              footer={() => (
                <div style={{ fontWeight: "bold", color: "#333" }}>
                  总费用：¥{totalSubscriptionFee.toFixed(2)} | 共 {monthNewSubscriptions.length} 个订阅 | {new Set(monthNewSubscriptions.map((d) => d.category_id)).size} 个分类
                </div>
              )}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={24}>
          <Card title="即将续费的订阅（30天内）">
            <Table
              columns={renewalColumns}
              dataSource={upcomingRenewals}
              rowKey="id"
              pagination={false}
              locale={{ emptyText: "近期无续费订阅" }}
            />
          </Card>
        </Col>
      </Row>
    </div>
  );
}

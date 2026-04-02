import { useEffect, useState } from "react";
import { Card, Row, Col, Statistic, Table, Spin, message } from "antd";
import {
  DollarOutlined,
  RiseOutlined,
  CalendarOutlined,
} from "@ant-design/icons";
import { Pie, Line } from "@ant-design/charts";
import dayjs from "dayjs";
import * as api from "../../services/api";

export default function Dashboard() {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [subscriptions, setSubscriptions] = useState([]);

  const loadData = async () => {
    setLoading(true);
    try {
      const [dashStats, subs] = await Promise.all([
        api.getDashboardStats(),
        api.getSubscriptions(),
      ]);
      setStats(dashStats);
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

  if (loading) {
    return (
      <div style={{ textAlign: "center", marginTop: 100 }}>
        <Spin size="large" />
      </div>
    );
  }

  const pieConfig = {
    data: stats?.category_breakdown || [],
    angleField: "amount",
    colorField: "category_name",
    radius: 0.8,
    label: {
      text: "category_name",
      style: { fontWeight: "bold" },
    },
    legend: { position: "right" },
    statistic: {
      title: { content: "本月总计" },
      content: {
        content: `¥${parseFloat(stats?.total_this_month || 0).toFixed(2)}`,
      },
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

  // 计算最近续费（根据起始日期推算下次续费日期）
  const upcomingRenewals = subscriptions
    .map((s) => {
      const startDate = dayjs(s.start_date);
      const now = dayjs();
      let nextRenewal;
      if (s.cycle === "monthly") {
        const monthsSinceStart = now.diff(startDate, "month");
        nextRenewal = startDate.add(monthsSinceStart + 1, "month");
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

  const renewalColumns = [
    { title: "订阅名称", dataIndex: "name" },
    { title: "下次续费", dataIndex: "nextRenewal" },
    {
      title: "距今天数",
      dataIndex: "daysUntil",
      render: (d) => (d <= 7 ? <span style={{ color: "#f5222d" }}>{d}天</span> : `${d}天`),
    },
  ];

  return (
    <div>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="本月消费"
              value={stats?.total_this_month || 0}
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
              title="本月分类数"
              value={stats?.category_breakdown?.length || 0}
              prefix={<RiseOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均月支出"
              value={
                stats?.monthly_trend?.length
                  ? (
                      stats.monthly_trend.reduce((sum, m) => sum + m.amount, 0) /
                      stats.monthly_trend.length
                    ).toFixed(2)
                  : 0
              }
              prefix={<DollarOutlined />}
              suffix="元"
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={12}>
          <Card title="消费分类占比（本月）">
            <div style={{ height: 300 }}>
              <Pie {...pieConfig} />
            </div>
          </Card>
        </Col>
        <Col span={12}>
          <Card title="近6个月消费趋势">
            <div style={{ height: 300 }}>
              <Line {...lineConfig} />
            </div>
          </Card>
        </Col>
      </Row>

      <Row>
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

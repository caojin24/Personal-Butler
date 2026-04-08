import { ConfigProvider, Layout, Menu } from "antd";
import zhCN from "antd/locale/zh_CN";
import dayjs from "dayjs";
import "dayjs/locale/zh";
dayjs.locale("zh");
import {
  DashboardOutlined,
  CreditCardOutlined,
  AppstoreOutlined,
} from "@ant-design/icons";
import { useState } from "react";
import Dashboard from "./pages/Dashboard";
import Subscription from "./pages/Subscription";
import Category from "./pages/Category";

const { Header, Sider, Content } = Layout;

const items = [
  { key: "dashboard", icon: <DashboardOutlined />, label: "总览" },
  { key: "subscription", icon: <CreditCardOutlined />, label: "订阅管理" },
  { key: "category", icon: <AppstoreOutlined />, label: "分类管理" },
];

const pages = {
  dashboard: <Dashboard />,
  subscription: <Subscription />,
  category: <Category />,
};

function App() {
  const [selected, setSelected] = useState("dashboard");

  return (
    <ConfigProvider
      locale={zhCN}
      theme={{
        token: {
          colorPrimary: "#1890ff",
          borderRadius: 6,
        },
      }}
    >
      <Layout style={{ minHeight: "100vh" }}>
        <Sider width={200} theme="light">
          <div
            style={{
              height: 64,
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: 18,
              fontWeight: "bold",
              borderBottom: "1px solid #f0f0f0",
            }}
          >
            Personal Butler
          </div>
          <Menu
            mode="inline"
            selectedKeys={[selected]}
            onClick={({ key }) => setSelected(key)}
            items={items}
            style={{ height: "100%", borderRight: 0 }}
          />
        </Sider>
        <Layout>
          <Header
            style={{
              padding: "0 24px",
              background: "#fff",
              display: "flex",
              alignItems: "center",
              flexShrink: 0,
            }}
          >
            <span style={{ fontSize: 16, fontWeight: 500 }}>
              {items.find((i) => i.key === selected)?.label}
            </span>
          </Header>
          <Content style={{ padding: 24, background: "#f5f5f5", overflowY: "auto" }}>
            {pages[selected]}
          </Content>
        </Layout>
      </Layout>
    </ConfigProvider>
  );
}

export default App;

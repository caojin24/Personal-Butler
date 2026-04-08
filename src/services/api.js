import { invoke } from "@tauri-apps/api/core";

// Category APIs
export async function getCategories() {
  return await invoke("get_categories");
}

export async function addCategory(category) {
  return await invoke("add_category", { category });
}

export async function updateCategory(category) {
  return await invoke("update_category", { category });
}

export async function deleteCategory(id) {
  return await invoke("delete_category", { id });
}

// Subscription APIs
export async function getSubscriptions() {
  return await invoke("get_subscriptions");
}

export async function addSubscription(subscription) {
  return await invoke("add_subscription", { subscription });
}

export async function updateSubscription(subscription) {
  return await invoke("update_subscription", { subscription });
}

export async function deleteSubscription(id) {
  return await invoke("delete_subscription", { id });
}

// Bill APIs
export async function getBills() {
  return await invoke("get_bills");
}

export async function addBill(bill) {
  return await invoke("add_bill", { bill });
}

export async function deleteBill(id) {
  return await invoke("delete_bill", { id });
}

// Dashboard
export async function getDashboardStats(year, period = "month") {
  return await invoke("get_dashboard_stats", { year, period });
}

import { create } from "zustand";

export const useStore = create((set, get) => ({
  categories: [],
  subscriptions: [],
  bills: [],
  dashboardStats: null,

  setCategories: (categories) => set({ categories }),
  setSubscriptions: (subscriptions) => set({ subscriptions }),
  setBills: (bills) => set({ bills }),
  setDashboardStats: (stats) => set({ dashboardStats: stats }),

  getCategoryById: (id) => {
    return get().categories.find((c) => c.id === id) || null;
  },

  getSubscriptionById: (id) => {
    return get().subscriptions.find((s) => s.id === id) || null;
  },
}));

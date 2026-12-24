import axiosInstance from "@/lib/axiosInstance";

export const expensesApi = {
  getExpenses: (params = {}) => {
    const q = {};
    if (params.date) q.date = params.date;
    if (params.start_date) q.start_date = params.start_date;
    if (params.end_date) q.end_date = params.end_date;
    if (params.payment_type) q.payment_type = params.payment_type;
    if (params.currency) q.currency = params.currency;
    return axiosInstance.get("/expense/expenses", { params: q }).then((res) => res.data);
  },

  createExpense: (formData) => {
    return axiosInstance
      .post("/expense/expenses", formData, {
        headers: {
          "Content-Type": undefined,
        },
      })
      .then((res) => res.data);
  },

  updateExpense: (id, formData) => {
    return axiosInstance
      .patch(`/expense/expenses/${id}`, formData, {
        headers: {
          "Content-Type": undefined,
        },
      })
      .then((res) => res.data);
  },

  deleteExpense: (id) => {
    return axiosInstance.delete(`/expense/expenses/${id}`).then((res) => res.data);
  },
};

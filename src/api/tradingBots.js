import axiosInstance from "@/lib/axiosInstance";

const BOTS_URL = "/admin/trading-bots";

export const getTradingBots = (params) =>
  axiosInstance.get(BOTS_URL, { params });

export const getTradingBotById = (id) =>
  axiosInstance.get(`${BOTS_URL}/${id}`);

export const createTradingBot = (data) =>
  axiosInstance.post(BOTS_URL, data);

export const updateTradingBot = (id, data) =>
  axiosInstance.put(`${BOTS_URL}/${id}`, data);

export const deleteTradingBot = (id) =>
  axiosInstance.delete(`${BOTS_URL}/${id}`);

export const updateTradingBotStatus = (id, data) =>
  axiosInstance.patch(`${BOTS_URL}/${id}/status`, data);

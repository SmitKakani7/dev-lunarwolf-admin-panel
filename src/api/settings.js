import axiosInstance from "@/lib/axiosInstance";

const BASE = "/admin/settings";

/**
 * Fetch the current admin settings (credits, etc.)
 */
export const getSettings = () => axiosInstance.get(BASE);

/**
 * Update the admin settings
 * @param {Object} data - The settings payload containing approval_credits, chat_credits, past_trade_hit_limit, etc.
 */
export const updateSettings = (data) => axiosInstance.put(BASE, data);

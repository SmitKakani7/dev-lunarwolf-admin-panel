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

/**
 * Update Telegram settings (Global Kill-Switch & Credentials)
 * @param {Object} data - { telegram_signals_enabled, telegram_bot_username, telegram_general_channel_id, telegram_bot_token }
 */
export const updateTelegramSettings = (data) => axiosInstance.put(BASE, data);

/**
 * Fast Dynamic Config Check
 * Quick public check to confirm the active Telegram configuration.
 */
export const getTelegramSignalsConfig = () => axiosInstance.get("/telegram/signals/config");

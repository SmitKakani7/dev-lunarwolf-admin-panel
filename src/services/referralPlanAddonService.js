import axiosInstance from "@/lib/axiosInstance";

const BASE = "/admin/referral-plan-addons";

/**
 * Service for Referral Plan Add-on Credits API
 * Endpoints under /api/v1/admin/referral-plan-addons
 */
export const referralPlanAddonService = {
  /**
   * 1.1 List All Records (Paginated)
   * GET /admin/referral-plan-addons?page=1&limit=20&is_active=true
   * @param {number} [page=1]
   * @param {number} [limit=20]
   * @param {boolean|string} [isActive] - Optional filter (true, false, "active", "inactive", or "ALL")
   */
  list: async (page = 1, limit = 20, isActive) => {
    const params = { page, limit };
    if (isActive !== undefined && isActive !== null && isActive !== "" && isActive !== "ALL") {
      params.is_active =
        typeof isActive === "boolean"
          ? isActive
          : isActive === "true" || isActive === "active";
    }
    const res = await axiosInstance.get(BASE, { params });
    return res.data;
  },

  /**
   * 1.2 Get Single Record
   * GET /admin/referral-plan-addons/{user_id}
   * @param {string} userId - UUID of user
   */
  getByUserId: async (userId) => {
    const res = await axiosInstance.get(`${BASE}/${userId}`);
    return res.data;
  },

  /**
   * 1.3 Create / Upsert Record
   * POST /admin/referral-plan-addons
   * @param {Object} payload - { user_id, plan_addons: { basic, standard, premium }, is_active }
   */
  createOrUpdate: async (payload) => {
    const res = await axiosInstance.post(BASE, payload);
    return res.data;
  },

  /**
   * 1.4 Partial Update
   * PUT /admin/referral-plan-addons/{user_id}
   * @param {string} userId - UUID of user
   * @param {Object} payload - { plan_addons?, is_active? }
   */
  update: async (userId, payload) => {
    const res = await axiosInstance.put(`${BASE}/${userId}`, payload);
    return res.data;
  },

  /**
   * 1.5 Delete Record
   * DELETE /admin/referral-plan-addons/{user_id}
   * @param {string} userId - UUID of user
   */
  delete: async (userId) => {
    const res = await axiosInstance.delete(`${BASE}/${userId}`);
    return res.data;
  },
};

export default referralPlanAddonService;


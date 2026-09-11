import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabaseClient";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/deposits/stats
 * Response:
 * {
 *   "success": true,
 *   "data": {
 *     "total_volume_usdt": number,
 *     "completed_orders": number,
 *     "pending_orders": number,
 *     "failed_orders": number,
 *     "total_orders": number,
 *     "success_rate_percent": number
 *   }
 * }
 */
export async function GET(request) {
  try {
    const { data: deposits, error } = await supabase
      .from("cregis_deposits")
      .select("amount, status, currency");

    if (error) {
      console.error("Supabase stats query error:", error);
      return NextResponse.json(
        { success: false, error: error.message },
        { status: 500 }
      );
    }

    const items = deposits || [];
    const totalOrders = items.length;

    let totalVolumeUsdt = 0;
    let completedOrders = 0;
    let pendingOrders = 0;
    let failedOrders = 0;

    items.forEach((item) => {
      const amt = Number(item.amount) || 0;
      const status = (item.status || "").toUpperCase();

      if (status === "COMPLETED" || status === "PAID" || status === "SUCCESS") {
        completedOrders += 1;
        totalVolumeUsdt += amt;
      } else if (
        status === "WAITING_PAYMENT" ||
        status === "CREATED" ||
        status === "PENDING"
      ) {
        pendingOrders += 1;
      } else if (
        status === "FAILED" ||
        status === "CANCELLED" ||
        status === "EXPIRED"
      ) {
        failedOrders += 1;
      }
    });

    const successRate =
      totalOrders > 0
        ? Number(((completedOrders / totalOrders) * 100).toFixed(1))
        : 0;

    return NextResponse.json({
      success: true,
      data: {
        total_volume_usdt: totalVolumeUsdt,
        completed_orders: completedOrders,
        pending_orders: pendingOrders,
        failed_orders: failedOrders,
        total_orders: totalOrders,
        success_rate_percent: successRate,
      },
    });
  } catch (err) {
    console.error("Stats API error:", err);
    return NextResponse.json(
      { success: false, error: err.message || "Internal server error" },
      { status: 500 }
    );
  }
}

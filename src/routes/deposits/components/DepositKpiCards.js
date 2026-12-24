"use client";
import React from "react";
import styles from "../deposits.module.scss";
import {
  TrendingUp,
  CheckCircle2,
  Clock,
  Activity,
  ArrowUpRight,
} from "lucide-react";

export default function DepositKpiCards({ stats = {}, loading = false }) {
  const totalVolume = Number(stats?.total_volume_usdt || 0);
  const completed = Number(stats?.completed_orders || 0);
  const pending = Number(stats?.pending_orders || 0);
  const totalOrders = Number(stats?.total_orders || 0);
  const successRate = Number(stats?.success_rate_percent || 0);

  return (
    <div className={styles.kpiGrid}>
      {/* Card 1: Total Revenue */}
      <div className={`${styles.kpiCard} ${styles.totalRevenue}`}>
        <div>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Total Revenue</span>
            <div className={`${styles.kpiIconWrapper} ${styles.green}`}>
              <TrendingUp size={18} />
            </div>
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>
              ${totalVolume.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
            </span>
            <span className={styles.kpiUnit}>USDT</span>
          </div>
        </div>
        <div className={styles.kpiFooter}>
          <span className={styles.trendBadge}>
            <ArrowUpRight size={13} /> Active Volume
          </span>
          <span>across verified chains</span>
        </div>
      </div>

      {/* Card 2: Completed Orders */}
      <div className={`${styles.kpiCard} ${styles.completedOrders}`}>
        <div>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Completed Orders</span>
            <div className={`${styles.kpiIconWrapper} ${styles.blue}`}>
              <CheckCircle2 size={18} />
            </div>
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{completed.toLocaleString()}</span>
            <span className={styles.kpiUnit}>/ {totalOrders.toLocaleString()} Total</span>
          </div>
        </div>
        <div className={styles.kpiFooter}>
          <span>Settled blockchain deposits</span>
        </div>
      </div>

      {/* Card 3: Pending Payments */}
      <div className={`${styles.kpiCard} ${styles.pendingOrders}`}>
        <div>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Pending Payments</span>
            <div className={`${styles.kpiIconWrapper} ${styles.amber}`}>
              <Clock size={18} />
            </div>
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{pending.toLocaleString()}</span>
            <span className={styles.kpiUnit}>Orders</span>
          </div>
        </div>
        <div className={styles.kpiFooter}>
          <span>Awaiting blockchain confirmation</span>
        </div>
      </div>

      {/* Card 4: Success Rate */}
      <div className={`${styles.kpiCard} ${styles.successRate}`}>
        <div>
          <div className={styles.kpiTop}>
            <span className={styles.kpiLabel}>Success Rate</span>
            <div className={`${styles.kpiIconWrapper} ${styles.purple}`}>
              <Activity size={18} />
            </div>
          </div>
          <div className={styles.kpiValueRow}>
            <span className={styles.kpiValue}>{successRate.toFixed(1)}%</span>
            <span className={styles.kpiUnit}>Fulfilled</span>
          </div>
        </div>
        <div className={styles.gaugeContainer}>
          <div className={styles.gaugeTrack}>
            <div
              className={styles.gaugeFill}
              style={{ width: `${Math.min(100, Math.max(0, successRate))}%` }}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

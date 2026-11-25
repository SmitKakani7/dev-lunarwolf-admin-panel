/**
 * TypeScript Interfaces for Admin Panel Crypto Payments & Deposits Module
 */

export interface DepositStats {
  total_volume_usdt: number;
  completed_orders: number;
  pending_orders: number;
  failed_orders: number;
  total_orders: number;
  success_rate_percent: number;
}

export interface DepositUser {
  id: string;
  full_name: string | null;
  email: string;
  phone_number?: string | null;
}

export interface DepositPlan {
  id: string;
  name: string;
  tier_level: number;
  price?: number | null;
}

export interface WebhookPayload {
  tx_id?: string;
  amount?: number;
  status?: string;
  order_id?: string;
  verified_at?: string;
  [key: string]: any;
}

export interface CregisDepositItem {
  id: string;
  user_id: string;
  plan_id: string | null;
  amount: number;
  currency: string;
  chain: 'TRON' | 'SOLANA' | 'ETHEREUM' | 'POLYGON' | string;
  cregis_order_id: string;
  deposit_address: string;
  tx_hash: string | null;
  status: 'COMPLETED' | 'CREATED' | 'WAITING_PAYMENT' | 'FAILED' | 'CANCELLED' | string;
  created_at: string;
  completed_at: string | null;
  users?: DepositUser | null;
  subscription_plans?: DepositPlan | null;
  webhook_payload?: WebhookPayload | null;
}

export interface DepositsResponse {
  items: CregisDepositItem[];
  total: number;
  page: number;
  limit: number;
}

export interface DepositsQueryParams {
  page?: number;
  limit?: number;
  status?: 'ALL' | 'COMPLETED' | 'CREATED' | 'WAITING_PAYMENT' | 'FAILED' | 'CANCELLED' | string;
  chain?: 'ALL' | 'TRON' | 'SOLANA' | 'ETHEREUM' | 'POLYGON' | string;
  search?: string;
  start_date?: string;
  end_date?: string;
}

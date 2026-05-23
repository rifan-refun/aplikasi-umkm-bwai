/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface Transaction {
  id: string;
  description: string;
  amount: number;
  type: 'CASH_IN' | 'CASH_OUT';
  category: string;
  timestamp: string;
  source: 'manual' | 'smart_input' | 'numpad_draft' | 'widget' | 'wa';
  isDraft: boolean;
  notes?: string;
}

export interface QuickWidget {
  id: string;
  label: string;
  amount: number;
  type: 'CASH_IN' | 'CASH_OUT';
  category: string;
}

export interface CashierRekap {
  physicalCash: number;
  expectedCash: number;
  difference: number;
  analysis: string;
  timestamp: string;
}

export interface ReceiptInfo {
  merchantName: string;
  date: string;
  items: Array<{ name: string; price: number; qty: number }>;
  total: number;
}

export interface RiseFileRow {
  riseId: string;
  name: string;
  email: string;
  paymentDescription: string;
  [key: string]: any;
}

export interface PayoutFileRow {
  plan: string;
  disbursementAmount: number;
  paymentMethod: string;
  paymentMethodId: string;
  internalStatus: string;
  paymentMethodEmail: string;
  [key: string]: any;
}

export interface ProcessedPayment {
  riseId: string;
  name: string;
  email: string;
  paymentAmount: number;
  paymentDescription: string;
  plan: string;
  isStellarLite: boolean;
}

export interface ProcessingStats {
  totalCount: number;
  stellarLiteCount: number;
  totalAmount: number;
  avgPayment: number;
  minPayment: number;
  maxPayment: number;
  uniqueLoginCount?: number;
}

export interface DiscrepancyData {
  missingEntries: PayoutFileRow[];
  riseIdMismatches: any[];
  duplicates: PayoutFileRow[];
}
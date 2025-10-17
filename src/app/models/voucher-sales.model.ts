export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface Voucher {
  id?: string;
  code: string;
  voucherTypeId: string;
  voucherTypeName: string;
  customerId: string;
  customerName: string;
  issuedBranchId: string;
  issuedBranchName: string;
  mode: 'AMOUNT' | 'PERCENTAGE';
  value: number;
  originalAmount?: number;
  remainingAmount?: number;
  maxUsage: number;
  uses: number;
  remainingUses: number;
  issuanceDate: Date;
  expiryDate: Date;
  status: 'ACTIVE' | 'EXPIRED' | 'USED' | 'INACTIVE';
  createdAt?: Date;
}

export interface VoucherSalesFormValue {
  voucherTypeId: string | null;
  customerId: string | null;
  issuedBranchId: string | null;
}


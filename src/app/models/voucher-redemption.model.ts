export interface InvoiceLineItem {
  id?: string;
  itemId: string;
  itemName: string;
  grossAmount: number;
  taxAmount: number;
  netAmount: number;
}

export interface VoucherRedemption {
  id?: string;
  voucherId: string;
  voucherCode: string;
  customerId: string;
  customerName: string;
  invoiceNetAmount: number;
  invoiceLineItems: InvoiceLineItem[];
  discountAmount: number;
  finalAmount: number;
  redemptionDate: Date;
  status: 'SUCCESS' | 'FAILED';
  failureReason?: string;
}

export interface VoucherRedemptionFormValue {
  customerId: string | null;
  voucherCode: string | null;
  invoiceNetAmount: number | null;
  invoiceLineItems: InvoiceLineItem[];
}

export interface VoucherValidationResult {
  isValid: boolean;
  errors: string[];
  voucher?: any;
}


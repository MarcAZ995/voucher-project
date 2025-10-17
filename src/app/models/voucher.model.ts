export enum VoucherMode {
  AMOUNT = 'AMOUNT',
  PERCENTAGE = 'PERCENTAGE'
}

export enum VoucherStatus {
  ACTIVE = 'ACTIVE',
  INACTIVE = 'INACTIVE'
}

export interface Category {
  id: string;
  name: string;
}

export interface Group {
  id: string;
  name: string;
}

export interface Item {
  id: string;
  name: string;
  code?: string;
}

export interface Branch {
  id: string;
  name: string;
  code?: string;
}

export interface VoucherSetup {
  id?: string;
  name: string;
  mode: VoucherMode;
  value: number;
  capAmount?: number;
  minInvoiceAmount?: number;
  maxUsage: number;
  expiry: number;
  categories: Category[];
  groups: Group[];
  items: Item[];
  branches: Branch[];
  status: VoucherStatus;
  isIssued?: boolean;
  createdAt?: Date;
  updatedAt?: Date;
}

export interface VoucherSetupFormValue {
  name: string;
  mode: VoucherMode;
  value: number | null;
  capAmount: number | null;
  minInvoiceAmount: number | null;
  maxUsage: number | null;
  expiry: number | null;
  categories: Category[];
  groups: Group[];
  items: Item[];
  branches: Branch[];
}




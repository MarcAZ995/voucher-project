import { Injectable } from '@angular/core';
import { Observable, of, delay, throwError } from 'rxjs';
import { 
  VoucherSetup, 
  Category, 
  Group, 
  Item, 
  Branch,
  VoucherMode,
  VoucherStatus
} from '../models/voucher.model';
import { Customer, Voucher } from '../models/voucher-sales.model';
import { VoucherRedemption, VoucherValidationResult, InvoiceLineItem } from '../models/voucher-redemption.model';

@Injectable({
  providedIn: 'root'
})
export class VoucherService {
  // Mock data for dropdowns
  private mockCategories: Category[] = [
    { id: '1', name: 'Medical Consultation' },
    { id: '2', name: 'Laboratory Tests' },
    { id: '3', name: 'Radiology' },
    { id: '4', name: 'Dental Services' },
    { id: '5', name: 'Pharmacy' }
  ];

  private mockGroups: Group[] = [
    { id: '1', name: 'General Medicine' },
    { id: '2', name: 'Pediatrics' },
    { id: '3', name: 'Cardiology' },
    { id: '4', name: 'Dermatology' },
    { id: '5', name: 'Orthopedics' }
  ];

  private mockItems: Item[] = [
    { id: '1', name: 'Blood Test - CBC', code: 'BT001' },
    { id: '2', name: 'X-Ray - Chest', code: 'XR001' },
    { id: '3', name: 'Doctor Consultation', code: 'DC001' },
    { id: '4', name: 'ECG Test', code: 'ECG001' },
    { id: '5', name: 'Ultrasound', code: 'US001' },
    { id: '6', name: 'MRI Scan', code: 'MRI001' },
    { id: '7', name: 'CT Scan', code: 'CT001' },
    { id: '8', name: 'Dental Cleaning', code: 'DT001' }
  ];

  private mockBranches: Branch[] = [
    { id: '1', name: 'Main Branch', code: 'BR001' },
    { id: '2', name: 'Downtown Clinic', code: 'BR002' },
    { id: '3', name: 'North Branch', code: 'BR003' },
    { id: '4', name: 'South Branch', code: 'BR004' }
  ];

  private vouchers: VoucherSetup[] = [];
  private issuedVouchers: Voucher[] = [];

  // Mock customers
  private mockCustomers: Customer[] = [
    { id: '1', name: 'John Doe', email: 'john@example.com', phone: '+1234567890' },
    { id: '2', name: 'Jane Smith', email: 'jane@example.com', phone: '+0987654321' },
    { id: '3', name: 'Ahmed Ali', email: 'ahmed@example.com', phone: '+1122334455' },
    { id: '4', name: 'Sara Johnson', email: 'sara@example.com', phone: '+5544332211' },
    { id: '5', name: 'Michael Brown', email: 'michael@example.com', phone: '+9988776655' }
  ];

  getCategories(): Observable<Category[]> {
    return of(this.mockCategories).pipe(delay(300));
  }

  getGroups(): Observable<Group[]> {
    return of(this.mockGroups).pipe(delay(300));
  }

  getItems(): Observable<Item[]> {
    return of(this.mockItems).pipe(delay(300));
  }

  getBranches(): Observable<Branch[]> {
    return of(this.mockBranches).pipe(delay(300));
  }

  createVoucher(voucher: VoucherSetup): Observable<VoucherSetup> {
    const newVoucher: VoucherSetup = {
      ...voucher,
      id: this.generateId(),
      status: voucher.status || VoucherStatus.ACTIVE,
      isIssued: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
    
    this.vouchers.push(newVoucher);
    return of(newVoucher).pipe(delay(500));
  }

  updateVoucher(id: string, voucher: Partial<VoucherSetup>): Observable<VoucherSetup> {
    const index = this.vouchers.findIndex(v => v.id === id);
    if (index !== -1) {
      this.vouchers[index] = {
        ...this.vouchers[index],
        ...voucher,
        updatedAt: new Date()
      };
      return of(this.vouchers[index]).pipe(delay(500));
    }
    return throwError(() => new Error('Voucher not found'));
  }

  getVoucher(id: string): Observable<VoucherSetup | undefined> {
    const voucher = this.vouchers.find(v => v.id === id);
    return of(voucher).pipe(delay(300));
  }

  getAllVouchers(): Observable<VoucherSetup[]> {
    return of(this.vouchers).pipe(delay(300));
  }

  duplicateVoucher(id: string): Observable<VoucherSetup> {
    const originalVoucher = this.vouchers.find(v => v.id === id);
    if (!originalVoucher) {
      return throwError(() => new Error('Voucher not found'));
    }

    const duplicatedVoucher: VoucherSetup = {
      ...originalVoucher,
      id: this.generateId(),
      name: `${originalVoucher.name} (Copy)`,
      isIssued: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    this.vouchers.push(duplicatedVoucher);
    return of(duplicatedVoucher).pipe(delay(500));
  }

  private generateId(): string {
    return `VT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  // Voucher Sales Methods
  getCustomers(): Observable<Customer[]> {
    return of(this.mockCustomers).pipe(delay(300));
  }

  getActiveVoucherTypes(): Observable<VoucherSetup[]> {
    const activeVouchers = this.vouchers.filter(v => v.status === VoucherStatus.ACTIVE);
    return of(activeVouchers).pipe(delay(300));
  }

  issueVoucher(voucherTypeId: string, customerId: string, issuedBranchId: string): Observable<Voucher> {
    const voucherType = this.vouchers.find(v => v.id === voucherTypeId);
    const customer = this.mockCustomers.find(c => c.id === customerId);
    const branch = this.mockBranches.find(b => b.id === issuedBranchId);

    if (!voucherType || !customer || !branch) {
      return throwError(() => new Error('Invalid voucher type, customer, or branch'));
    }

    const issuanceDate = new Date();
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + voucherType.expiry);

    const newVoucher: Voucher = {
      id: this.generateVoucherId(),
      code: this.generateVoucherCode(),
      voucherTypeId: voucherType.id!,
      voucherTypeName: voucherType.name,
      customerId: customer.id,
      customerName: customer.name,
      issuedBranchId: branch.id,
      issuedBranchName: branch.name,
      mode: voucherType.mode,
      value: voucherType.value,
      originalAmount: voucherType.mode === VoucherMode.AMOUNT ? voucherType.value : undefined,
      remainingAmount: voucherType.mode === VoucherMode.AMOUNT ? voucherType.value : undefined,
      maxUsage: voucherType.maxUsage,
      uses: 0,
      remainingUses: voucherType.maxUsage,
      issuanceDate,
      expiryDate,
      status: 'ACTIVE',
      createdAt: new Date()
    };

    this.issuedVouchers.push(newVoucher);
    
    // Mark voucher type as issued
    const voucherTypeIndex = this.vouchers.findIndex(v => v.id === voucherTypeId);
    if (voucherTypeIndex !== -1 && !this.vouchers[voucherTypeIndex].isIssued) {
      this.vouchers[voucherTypeIndex].isIssued = true;
    }
    
    return of(newVoucher).pipe(delay(500));
  }

  private generateVoucherId(): string {
    return `V-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateVoucherCode(): string {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let code = 'VC-';
    for (let i = 0; i < 8; i++) {
      code += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return code;
  }

  getIssuedVouchers(): Observable<Voucher[]> {
    return of(this.issuedVouchers).pipe(delay(300));
  }

  // Voucher Redemption Methods
  validateVoucher(voucherCode: string, customerId: string, invoiceAmount: number): Observable<VoucherValidationResult> {
    // Sanitize and normalize voucher code
    const normalizedCode = voucherCode.trim().toUpperCase();
    const voucher = this.issuedVouchers.find(v => v.code.toUpperCase() === normalizedCode);

    if (!voucher) {
      return of({ isValid: false, errors: ['Voucher code not found'] }).pipe(delay(500));
    }

    // Blocking validation order - Stop at first error
    if (voucher.status !== 'ACTIVE') {
      return of({ isValid: false, errors: ['Voucher is not active'] }).pipe(delay(500));
    }

    if (new Date() > voucher.expiryDate) {
      return of({ isValid: false, errors: ['Voucher has expired'] }).pipe(delay(500));
    }

    if (voucher.remainingUses <= 0) {
      return of({ isValid: false, errors: ['Voucher has no remaining uses'] }).pipe(delay(500));
    }

    if (voucher.mode === 'AMOUNT' && voucher.remainingAmount !== undefined && voucher.remainingAmount <= 0) {
      return of({ isValid: false, errors: ['Voucher has no remaining balance'] }).pipe(delay(500));
    }

    // Rest of validations
    if (voucher.customerId !== customerId) {
      return of({ isValid: false, errors: ['Voucher does not belong to this customer'] }).pipe(delay(500));
    }

    // Get voucher type details for additional validations
    const voucherType = this.vouchers.find(v => v.id === voucher.voucherTypeId);
    if (voucherType && voucherType.minInvoiceAmount && invoiceAmount < voucherType.minInvoiceAmount) {
      return of({ isValid: false, errors: [`Minimum invoice amount is ${voucherType.minInvoiceAmount}`] }).pipe(delay(500));
    }

    return of({ isValid: true, errors: [], voucher }).pipe(delay(500));
  }

  calculateDiscount(voucher: Voucher, invoiceAmount: number): number {
    // Safety checks
    if (!invoiceAmount || invoiceAmount <= 0) {
      return 0;
    }

    let discount = 0;

    if (voucher.mode === 'PERCENTAGE') {
      discount = (invoiceAmount * voucher.value) / 100;
      
      // Apply cap amount if exists
      const voucherType = this.vouchers.find(v => v.id === voucher.voucherTypeId);
      if (voucherType?.capAmount && voucherType.capAmount > 0 && discount > voucherType.capAmount) {
        discount = voucherType.capAmount;
      }
    } else if (voucher.mode === 'AMOUNT') {
      discount = Math.min(voucher.value, invoiceAmount);
      if (voucher.remainingAmount !== undefined && voucher.remainingAmount > 0) {
        discount = Math.min(discount, voucher.remainingAmount);
      }
    }

    // Ensure discount doesn't exceed invoice amount
    discount = Math.min(discount, invoiceAmount);
    
    // Ensure discount is not negative or NaN
    discount = Math.max(0, discount);
    
    return Number(discount.toFixed(2));
  }

  redeemVoucher(
    voucherCode: string,
    customerId: string,
    invoiceNetAmount: number,
    invoiceLineItems: InvoiceLineItem[]
  ): Observable<VoucherRedemption> {
    // Sanitize and normalize voucher code
    const normalizedCode = voucherCode.trim().toUpperCase();
    const voucher = this.issuedVouchers.find(v => v.code.toUpperCase() === normalizedCode);
    const customer = this.mockCustomers.find(c => c.id === customerId);

    if (!voucher || !customer) {
      return throwError(() => new Error('Invalid voucher or customer'));
    }

    const discountAmount = this.calculateDiscount(voucher, invoiceNetAmount);
    // Ensure final amount is never negative
    const finalAmount = Math.max(0, invoiceNetAmount - discountAmount);

    // Update voucher
    voucher.uses += 1;
    voucher.remainingUses -= 1;
    if (voucher.remainingAmount !== undefined) {
      voucher.remainingAmount = Math.max(0, voucher.remainingAmount - discountAmount);
    }

    if (voucher.remainingUses <= 0 || (voucher.remainingAmount !== undefined && voucher.remainingAmount <= 0)) {
      voucher.status = 'USED';
    }

    const redemption: VoucherRedemption = {
      id: this.generateRedemptionId(),
      voucherId: voucher.id!,
      voucherCode: voucher.code,
      customerId: customer.id,
      customerName: customer.name,
      invoiceNetAmount,
      invoiceLineItems,
      discountAmount,
      finalAmount,
      redemptionDate: new Date(),
      status: 'SUCCESS'
    };

    return of(redemption).pipe(delay(500));
  }

  private generateRedemptionId(): string {
    return `R-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}




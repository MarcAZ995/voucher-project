import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, FormArray } from '@angular/forms';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { FloatLabelModule } from 'primeng/floatlabel';
import { TableModule } from 'primeng/table';
import { MessageModule } from 'primeng/message';
import { DividerModule } from 'primeng/divider';
import { MessageService } from 'primeng/api';

import { VoucherService } from '../../services/voucher.service';
import { Customer } from '../../models/voucher-sales.model';
import { Item } from '../../models/voucher.model';
import { InvoiceLineItem, VoucherValidationResult } from '../../models/voucher-redemption.model';

@Component({
  selector: 'app-voucher-redemption',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    SelectModule,
    InputNumberModule,
    ButtonModule,
    ToastModule,
    FloatLabelModule,
    TableModule,
    MessageModule,
    DividerModule
  ],
  providers: [MessageService],
  templateUrl: './voucher-redemption.component.html',
  styleUrl: './voucher-redemption.component.scss'
})
export class VoucherRedemptionComponent implements OnInit {
  redemptionForm!: FormGroup;
  
  customers: Customer[] = [];
  items: Item[] = [];
  
  isLoading = false;
  isValidating = false;
  isRedeeming = false;
  
  validationResult: VoucherValidationResult | null = null;
  discountAmount: number = 0;
  finalAmount: number = 0;

  constructor(
    private fb: FormBuilder,
    private voucherService: VoucherService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdownData();
    this.setupFormListeners();
  }

  private initializeForm(): void {
    this.redemptionForm = this.fb.group({
      customerId: [null, Validators.required],
      voucherCode: ['', Validators.required],
      invoiceNetAmount: [null, [Validators.required, Validators.min(0.01)]],
      invoiceLineItems: this.fb.array([])
    });

    // Add one line item by default
    this.addLineItem();
  }

  private setupFormListeners(): void {
    // Auto-calculate invoice net amount when line items change
    this.invoiceLineItems.valueChanges.subscribe(() => {
      this.calculateInvoiceAmount();
      // Clear validation when line items change
      this.clearValidation();
    });

    // Clear validation when customer or voucher code changes
    this.redemptionForm.get('customerId')?.valueChanges.subscribe(() => {
      this.clearValidation();
    });

    this.redemptionForm.get('voucherCode')?.valueChanges.subscribe(() => {
      this.clearValidation();
    });
  }

  private clearValidation(): void {
    this.validationResult = null;
    this.discountAmount = 0;
    const invoiceAmount = this.redemptionForm.get('invoiceNetAmount')?.value || 0;
    this.finalAmount = invoiceAmount;
  }

  private loadDropdownData(): void {
    this.isLoading = true;
    
    this.voucherService.getCustomers().subscribe({
      next: (data) => this.customers = data,
      error: (error) => this.handleError('Failed to load customers', error)
    });

    this.voucherService.getItems().subscribe({
      next: (data) => {
        this.items = data;
        this.isLoading = false;
      },
      error: (error) => {
        this.handleError('Failed to load items', error);
        this.isLoading = false;
      }
    });
  }

  get invoiceLineItems(): FormArray {
    return this.redemptionForm.get('invoiceLineItems') as FormArray;
  }

  createLineItem(): FormGroup {
    return this.fb.group({
      itemId: [null, Validators.required],
      itemName: [''],
      grossAmount: [null, [Validators.required, Validators.min(0.01)]],
      taxAmount: [null, [Validators.required, Validators.min(0)]],
      netAmount: [{ value: null, disabled: true }]
    });
  }

  addLineItem(): void {
    this.invoiceLineItems.push(this.createLineItem());
  }

  removeLineItem(index: number): void {
    if (this.invoiceLineItems.length > 1) {
      this.invoiceLineItems.removeAt(index);
    }
  }

  onItemSelect(index: number): void {
    const lineItem = this.invoiceLineItems.at(index);
    const itemId = lineItem.get('itemId')?.value;
    const item = this.items.find(i => i.id === itemId);
    
    if (item) {
      lineItem.patchValue({ itemName: item.name });
    }
  }

  calculateLineItemNet(index: number): void {
    const lineItem = this.invoiceLineItems.at(index);
    const gross = lineItem.get('grossAmount')?.value || 0;
    const tax = lineItem.get('taxAmount')?.value || 0;
    const net = gross - tax;
    
    lineItem.patchValue({ netAmount: net }, { emitEvent: false });
    this.calculateInvoiceAmount();
  }

  private calculateInvoiceAmount(): void {
    let total = 0;
    this.invoiceLineItems.controls.forEach(control => {
      const gross = control.get('grossAmount')?.value || 0;
      const tax = control.get('taxAmount')?.value || 0;
      total += (gross - tax);
    });
    
    this.redemptionForm.patchValue({ invoiceNetAmount: total }, { emitEvent: false });
  }

  validateVoucher(): void {
    const customerId = this.redemptionForm.get('customerId')?.value;
    let voucherCode = this.redemptionForm.get('voucherCode')?.value;
    const invoiceAmount = this.redemptionForm.get('invoiceNetAmount')?.value;

    // Sanitize voucher code - trim whitespace
    if (voucherCode) {
      voucherCode = voucherCode.trim();
      this.redemptionForm.patchValue({ voucherCode }, { emitEvent: false });
    }

    if (!customerId || !voucherCode || !invoiceAmount) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Missing Information',
        detail: 'Please fill Customer, Voucher Code, and Invoice Amount'
      });
      return;
    }

    this.isValidating = true;
    this.validationResult = null;
    this.discountAmount = 0;
    this.finalAmount = invoiceAmount;

    this.voucherService.validateVoucher(voucherCode, customerId, invoiceAmount).subscribe({
      next: (result) => {
        this.validationResult = result;
        this.isValidating = false;

        if (result.isValid && result.voucher) {
          this.discountAmount = this.voucherService.calculateDiscount(result.voucher, invoiceAmount);
          // Ensure final amount is never negative
          this.finalAmount = Math.max(0, invoiceAmount - this.discountAmount);
          
          this.messageService.add({
            severity: 'success',
            summary: 'Valid Voucher',
            detail: `Discount: ${this.discountAmount.toFixed(2)}`
          });
        } else {
          this.messageService.add({
            severity: 'error',
            summary: 'Invalid Voucher',
            detail: result.errors.join(', ')
          });
        }
      },
      error: (error) => {
        this.handleError('Validation failed', error);
        this.isValidating = false;
      }
    });
  }

  redeemVoucher(): void {
    if (this.redemptionForm.invalid) {
      Object.keys(this.redemptionForm.controls).forEach(key => {
        this.redemptionForm.get(key)?.markAsTouched();
      });
      
      this.invoiceLineItems.controls.forEach(control => {
        Object.keys(control.value).forEach(key => {
          control.get(key)?.markAsTouched();
        });
      });
      
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields correctly'
      });
      return;
    }

    if (!this.validationResult?.isValid) {
      this.messageService.add({
        severity: 'warn',
        summary: 'Validate First',
        detail: 'Please validate the voucher before redeeming'
      });
      return;
    }

    this.isRedeeming = true;
    const formValue = this.redemptionForm.getRawValue();

    // Prepare line items
    const lineItems: InvoiceLineItem[] = formValue.invoiceLineItems.map((item: any) => ({
      itemId: item.itemId,
      itemName: item.itemName,
      grossAmount: item.grossAmount,
      taxAmount: item.taxAmount,
      netAmount: item.grossAmount - item.taxAmount
    }));

    this.voucherService.redeemVoucher(
      formValue.voucherCode,
      formValue.customerId,
      formValue.invoiceNetAmount,
      lineItems
    ).subscribe({
      next: (redemption) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: `Voucher redeemed successfully! Final amount: ${redemption.finalAmount.toFixed(2)}`
        });
        this.isRedeeming = false;
        this.resetForm();
      },
      error: (error) => {
        this.handleError('Failed to redeem voucher', error);
        this.isRedeeming = false;
      }
    });
  }

  resetForm(): void {
    this.redemptionForm.reset();
    this.validationResult = null;
    this.discountAmount = 0;
    this.finalAmount = 0;
    
    // Clear line items and add one
    while (this.invoiceLineItems.length > 0) {
      this.invoiceLineItems.removeAt(0);
    }
    this.addLineItem();
  }

  hasError(controlName: string): boolean {
    const control = this.redemptionForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  getErrorMessage(controlName: string): string {
    const control = this.redemptionForm.get(controlName);
    
    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required';
    }

    if (control.errors['min']) {
      return `Minimum value is ${control.errors['min'].min}`;
    }

    return 'Invalid value';
  }

  private handleError(message: string, error: any): void {
    console.error(message, error);
    this.messageService.add({
      severity: 'error',
      summary: 'Error',
      detail: message
    });
  }
}


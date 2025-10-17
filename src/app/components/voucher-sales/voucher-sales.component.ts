import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';

// PrimeNG Modules
import { CardModule } from 'primeng/card';
import { SelectModule } from 'primeng/select';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { FloatLabelModule } from 'primeng/floatlabel';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { MessageService } from 'primeng/api';

import { VoucherService } from '../../services/voucher.service';
import { VoucherSetup } from '../../models/voucher.model';
import { Customer, Voucher } from '../../models/voucher-sales.model';

@Component({
  selector: 'app-voucher-sales',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    SelectModule,
    ButtonModule,
    ToastModule,
    FloatLabelModule,
    TableModule,
    TagModule
  ],
  providers: [MessageService],
  templateUrl: './voucher-sales.component.html',
  styleUrl: './voucher-sales.component.scss'
})
export class VoucherSalesComponent implements OnInit {
  voucherSalesForm!: FormGroup;
  
  voucherTypes: VoucherSetup[] = [];
  customers: Customer[] = [];
  branches: any[] = [];
  issuedVouchers: Voucher[] = [];
  
  isLoading = false;
  isSubmitting = false;
  selectedVoucherType: VoucherSetup | null = null;

  constructor(
    private fb: FormBuilder,
    private voucherService: VoucherService,
    private messageService: MessageService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdownData();
    this.loadIssuedVouchers();
    this.setupVoucherTypeListener();
  }

  private initializeForm(): void {
    this.voucherSalesForm = this.fb.group({
      voucherTypeId: [null, Validators.required],
      customerId: [null, Validators.required],
      issuedBranchId: [null, Validators.required]
    });
  }

  private setupVoucherTypeListener(): void {
    this.voucherSalesForm.get('voucherTypeId')?.valueChanges.subscribe(voucherTypeId => {
      this.selectedVoucherType = this.voucherTypes.find(v => v.id === voucherTypeId) || null;
    });
  }

  private loadDropdownData(): void {
    this.isLoading = true;
    
    this.voucherService.getActiveVoucherTypes().subscribe({
      next: (data) => this.voucherTypes = data,
      error: (error) => this.handleError('Failed to load voucher types', error)
    });

    this.voucherService.getCustomers().subscribe({
      next: (data) => this.customers = data,
      error: (error) => this.handleError('Failed to load customers', error)
    });

    this.voucherService.getBranches().subscribe({
      next: (data) => {
        this.branches = data;
        this.isLoading = false;
      },
      error: (error) => {
        this.handleError('Failed to load branches', error);
        this.isLoading = false;
      }
    });
  }

  private loadIssuedVouchers(): void {
    this.voucherService.getIssuedVouchers().subscribe({
      next: (data) => this.issuedVouchers = data,
      error: (error) => console.error('Failed to load issued vouchers', error)
    });
  }

  hasError(controlName: string): boolean {
    const control = this.voucherSalesForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  getErrorMessage(controlName: string): string {
    const control = this.voucherSalesForm.get(controlName);
    
    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required';
    }

    return 'Invalid value';
  }

  onSubmit(): void {
    if (this.voucherSalesForm.invalid) {
      Object.keys(this.voucherSalesForm.controls).forEach(key => {
        this.voucherSalesForm.get(key)?.markAsTouched();
      });
      
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please fill all required fields'
      });
      return;
    }

    this.isSubmitting = true;
    const formValue = this.voucherSalesForm.value;

    this.voucherService.issueVoucher(
      formValue.voucherTypeId,
      formValue.customerId,
      formValue.issuedBranchId
    ).subscribe({
      next: (voucher) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: `Voucher ${voucher.code} issued successfully`
        });
        this.isSubmitting = false;
        this.resetForm();
        this.loadIssuedVouchers();
      },
      error: (error) => {
        this.handleError('Failed to issue voucher', error);
        this.isSubmitting = false;
      }
    });
  }

  resetForm(): void {
    this.voucherSalesForm.reset();
    this.selectedVoucherType = null;
  }

  getStatusSeverity(status: string): 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast' {
    switch (status) {
      case 'ACTIVE': return 'success';
      case 'USED': return 'secondary';
      case 'EXPIRED': return 'danger';
      case 'INACTIVE': return 'warn';
      default: return 'info';
    }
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


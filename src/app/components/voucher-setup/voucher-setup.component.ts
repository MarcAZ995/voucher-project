import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule, AbstractControl, ValidationErrors } from '@angular/forms';

// PrimeNG Modules - ALL PRIMENG!
import { CardModule } from 'primeng/card';
import { InputTextModule } from 'primeng/inputtext';
import { SelectModule } from 'primeng/select';
import { InputNumberModule } from 'primeng/inputnumber';
import { MultiSelectModule } from 'primeng/multiselect';
import { ButtonModule } from 'primeng/button';
import { ToastModule } from 'primeng/toast';
import { FloatLabelModule } from 'primeng/floatlabel';
import { TableModule } from 'primeng/table';
import { TagModule } from 'primeng/tag';
import { ConfirmDialogModule } from 'primeng/confirmdialog';
import { MessageService, ConfirmationService } from 'primeng/api';

import { VoucherService } from '../../services/voucher.service';
import { 
  VoucherMode, 
  Category, 
  Group, 
  Item, 
  Branch,
  VoucherSetup,
  VoucherStatus
} from '../../models/voucher.model';

@Component({
  selector: 'app-voucher-setup',
  standalone: true,
  imports: [
    CommonModule,
    ReactiveFormsModule,
    CardModule,
    InputTextModule,
    SelectModule,
    InputNumberModule,
    MultiSelectModule,
    ButtonModule,
    ToastModule,
    FloatLabelModule,
    TableModule,
    TagModule,
    ConfirmDialogModule
  ],
  providers: [MessageService, ConfirmationService],
  templateUrl: './voucher-setup.component.html',
  styleUrl: './voucher-setup.component.scss'
})
export class VoucherSetupComponent implements OnInit {
  voucherForm!: FormGroup;
  
  modeOptions = [
    { label: 'Amount', value: VoucherMode.AMOUNT },
    { label: 'Percentage', value: VoucherMode.PERCENTAGE }
  ];

  statusOptions = [
    { label: 'Active', value: VoucherStatus.ACTIVE },
    { label: 'Inactive', value: VoucherStatus.INACTIVE }
  ];
  
  categories: Category[] = [];
  groups: Group[] = [];
  items: Item[] = [];
  branches: Branch[] = [];
  allVouchers: VoucherSetup[] = [];
  
  isLoading = false;
  isSubmitting = false;
  isEditMode = false;
  editingVoucherId: string | null = null;
  editingVoucher: VoucherSetup | null = null;

  constructor(
    private fb: FormBuilder,
    private voucherService: VoucherService,
    private messageService: MessageService,
    private confirmationService: ConfirmationService
  ) {}

  ngOnInit(): void {
    this.initializeForm();
    this.loadDropdownData();
    this.loadAllVouchers();
    this.setupModeChangeListener();
  }

  private initializeForm(): void {
    this.voucherForm = this.fb.group({
      name: ['', [Validators.required, Validators.maxLength(100)]],
      mode: [null, Validators.required],
      value: [null, Validators.required],
      capAmount: [null],
      minInvoiceAmount: [null],
      maxUsage: [null, [Validators.required, Validators.min(1)]],
      expiry: [null, [Validators.required, Validators.min(1)]],
      categories: [[]],
      groups: [[]],
      items: [[]],
      branches: [[]],
      status: [VoucherStatus.ACTIVE]
    });

    this.voucherForm.get('value')?.addValidators(this.valueValidator.bind(this));
    this.voucherForm.get('capAmount')?.addValidators(this.capAmountValidator.bind(this));
    this.voucherForm.get('minInvoiceAmount')?.addValidators(this.minInvoiceAmountValidator.bind(this));
  }

  private setupModeChangeListener(): void {
    this.voucherForm.get('mode')?.valueChanges.subscribe((mode: VoucherMode) => {
      const capAmountControl = this.voucherForm.get('capAmount');
      const valueControl = this.voucherForm.get('value');
      
      if (mode === VoucherMode.PERCENTAGE) {
        capAmountControl?.reset();
      } else {
        capAmountControl?.reset();
      }
      
      valueControl?.updateValueAndValidity();
      capAmountControl?.updateValueAndValidity();
    });
  }

  private loadDropdownData(): void {
    this.isLoading = true;
    
    this.voucherService.getCategories().subscribe({
      next: (data) => this.categories = data,
      error: (error) => this.handleError('Failed to load categories', error)
    });

    this.voucherService.getGroups().subscribe({
      next: (data) => this.groups = data,
      error: (error) => this.handleError('Failed to load groups', error)
    });

    this.voucherService.getItems().subscribe({
      next: (data) => this.items = data,
      error: (error) => this.handleError('Failed to load items', error)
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

  private loadAllVouchers(): void {
    this.voucherService.getAllVouchers().subscribe({
      next: (data) => this.allVouchers = data,
      error: (error) => this.handleError('Failed to load vouchers', error)
    });
  }

  private valueValidator(control: AbstractControl): ValidationErrors | null {
    const mode = this.voucherForm?.get('mode')?.value;
    const value = control.value;

    if (value === null || value === undefined || value === '') {
      return null;
    }

    if (mode === VoucherMode.PERCENTAGE) {
      if (value < 1 || value > 100) {
        return { percentageRange: { min: 1, max: 100, actual: value } };
      }
    } else if (mode === VoucherMode.AMOUNT) {
      if (value < 0.01) {
        return { minAmount: { min: 0.01, actual: value } };
      }
    }

    return null;
  }

  private capAmountValidator(control: AbstractControl): ValidationErrors | null {
    const mode = this.voucherForm?.get('mode')?.value;
    const value = control.value;

    if (mode !== VoucherMode.PERCENTAGE) {
      return null;
    }

    if (value !== null && value !== undefined && value !== '') {
      if (value < 0) {
        return { minCapAmount: { min: 0, actual: value } };
      }
    }

    return null;
  }

  private minInvoiceAmountValidator(control: AbstractControl): ValidationErrors | null {
    const value = control.value;

    if (value !== null && value !== undefined && value !== '') {
      if (value < 0) {
        return { minInvoiceAmount: { min: 0, actual: value } };
      }
    }

    return null;
  }

  get isPercentageMode(): boolean {
    return this.voucherForm.get('mode')?.value === VoucherMode.PERCENTAGE;
  }

  hasError(controlName: string): boolean {
    const control = this.voucherForm.get(controlName);
    return !!(control && control.invalid && (control.dirty || control.touched));
  }

  getErrorMessage(controlName: string): string {
    const control = this.voucherForm.get(controlName);
    
    if (!control || !control.errors) {
      return '';
    }

    if (control.errors['required']) {
      return 'This field is required';
    }

    if (control.errors['min']) {
      return `Minimum value is ${control.errors['min'].min}`;
    }

    if (control.errors['minAmount']) {
      return `Minimum amount must be at least 0.01`;
    }

    if (control.errors['percentageRange']) {
      return `Percentage must be between 1 and 100`;
    }

    if (control.errors['minCapAmount']) {
      return `Cap amount must be 0 or greater`;
    }

    if (control.errors['minInvoiceAmount']) {
      return `Minimum invoice amount must be 0 or greater`;
    }

    if (control.errors['maxlength']) {
      return `Maximum length is ${control.errors['maxlength'].requiredLength}`;
    }

    return 'Invalid value';
  }

  onSubmit(): void {
    if (this.voucherForm.invalid) {
      Object.keys(this.voucherForm.controls).forEach(key => {
        this.voucherForm.get(key)?.markAsTouched();
      });
      
      this.messageService.add({
        severity: 'error',
        summary: 'Validation Error',
        detail: 'Please correct the errors in the form before submitting'
      });
      return;
    }

    this.isSubmitting = true;

    if (this.isEditMode && this.editingVoucherId) {
      this.updateVoucher();
    } else {
      this.createVoucher();
    }
  }

  private createVoucher(): void {
    const formValue = this.voucherForm.value;

    const voucherData: VoucherSetup = {
      name: formValue.name,
      mode: formValue.mode,
      value: formValue.value,
      capAmount: formValue.capAmount,
      minInvoiceAmount: formValue.minInvoiceAmount,
      maxUsage: formValue.maxUsage,
      expiry: formValue.expiry,
      categories: formValue.categories || [],
      groups: formValue.groups || [],
      items: formValue.items || [],
      branches: formValue.branches || [],
      status: VoucherStatus.ACTIVE
    };

    this.voucherService.createVoucher(voucherData).subscribe({
      next: (result) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Voucher type created successfully'
        });
        this.isSubmitting = false;
        this.resetForm();
        this.loadAllVouchers();
      },
      error: (error) => {
        this.handleError('Failed to create voucher type', error);
        this.isSubmitting = false;
      }
    });
  }

  private updateVoucher(): void {
    if (!this.editingVoucherId || !this.editingVoucher) {
      return;
    }

    const formValue = this.voucherForm.value;

    // Check if voucher has been issued - only allow status updates
    if (this.editingVoucher.isIssued) {
      // Only update status
      this.voucherService.updateVoucher(this.editingVoucherId, {
        status: formValue.status || this.editingVoucher.status
      }).subscribe({
        next: (result) => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Voucher type status updated successfully'
          });
          this.isSubmitting = false;
          this.resetForm();
          this.loadAllVouchers();
        },
        error: (error) => {
          this.handleError('Failed to update voucher type', error);
          this.isSubmitting = false;
        }
      });
    } else {
      // Full update allowed
      const voucherData: Partial<VoucherSetup> = {
        name: formValue.name,
        mode: formValue.mode,
        value: formValue.value,
        capAmount: formValue.capAmount,
        minInvoiceAmount: formValue.minInvoiceAmount,
        maxUsage: formValue.maxUsage,
        expiry: formValue.expiry,
        categories: formValue.categories || [],
        groups: formValue.groups || [],
        items: formValue.items || [],
        branches: formValue.branches || [],
        status: formValue.status || VoucherStatus.ACTIVE
      };

      this.voucherService.updateVoucher(this.editingVoucherId, voucherData).subscribe({
        next: (result) => {
          this.messageService.add({
            severity: 'success',
            summary: 'Success',
            detail: 'Voucher type updated successfully'
          });
          this.isSubmitting = false;
          this.resetForm();
          this.loadAllVouchers();
        },
        error: (error) => {
          this.handleError('Failed to update voucher type', error);
          this.isSubmitting = false;
        }
      });
    }
  }

  resetForm(): void {
    this.voucherForm.reset({
      categories: [],
      groups: [],
      items: [],
      branches: [],
      status: VoucherStatus.ACTIVE
    });
    this.isEditMode = false;
    this.editingVoucherId = null;
    this.editingVoucher = null;
    this.enableAllFields();
  }

  editVoucher(voucher: VoucherSetup): void {
    // Check if voucher has been issued
    if (voucher.isIssued) {
      this.confirmationService.confirm({
        message: 'Type in use. Duplicate this type to create a new version?',
        header: 'Cannot Edit Issued Voucher',
        icon: 'pi pi-exclamation-triangle',
        acceptLabel: 'Duplicate',
        rejectLabel: 'Cancel',
        accept: () => {
          this.duplicateVoucher(voucher);
        }
      });
      return;
    }

    // Allow full edit for non-issued vouchers
    this.isEditMode = true;
    this.editingVoucherId = voucher.id || null;
    this.editingVoucher = voucher;

    this.voucherForm.patchValue({
      name: voucher.name,
      mode: voucher.mode,
      value: voucher.value,
      capAmount: voucher.capAmount,
      minInvoiceAmount: voucher.minInvoiceAmount,
      maxUsage: voucher.maxUsage,
      expiry: voucher.expiry,
      categories: voucher.categories,
      groups: voucher.groups,
      items: voucher.items,
      branches: voucher.branches
    });

    this.messageService.add({
      severity: 'info',
      summary: 'Edit Mode',
      detail: 'Editing voucher type: ' + voucher.name
    });

    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  editVoucherStatus(voucher: VoucherSetup): void {
    // Allow status-only edit for issued vouchers
    this.isEditMode = true;
    this.editingVoucherId = voucher.id || null;
    this.editingVoucher = voucher;

    this.voucherForm.patchValue({
      name: voucher.name,
      mode: voucher.mode,
      value: voucher.value,
      capAmount: voucher.capAmount,
      minInvoiceAmount: voucher.minInvoiceAmount,
      maxUsage: voucher.maxUsage,
      expiry: voucher.expiry,
      categories: voucher.categories,
      groups: voucher.groups,
      items: voucher.items,
      branches: voucher.branches,
      status: voucher.status
    });

    // Disable all fields except status
    this.disableAllFieldsExceptStatus();

    this.messageService.add({
      severity: 'info',
      summary: 'Status Edit Mode',
      detail: 'Only status can be changed for issued vouchers'
    });

    // Scroll to form
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  duplicateVoucher(voucher: VoucherSetup): void {
    this.voucherService.duplicateVoucher(voucher.id!).subscribe({
      next: (result) => {
        this.messageService.add({
          severity: 'success',
          summary: 'Success',
          detail: 'Voucher type duplicated successfully'
        });
        this.loadAllVouchers();
      },
      error: (error) => {
        this.handleError('Failed to duplicate voucher type', error);
      }
    });
  }

  cancelEdit(): void {
    this.resetForm();
    this.messageService.add({
      severity: 'info',
      summary: 'Edit Cancelled',
      detail: 'Edit mode cancelled'
    });
  }

  private disableAllFieldsExceptStatus(): void {
    Object.keys(this.voucherForm.controls).forEach(key => {
      if (key !== 'status') {
        this.voucherForm.get(key)?.disable();
      }
    });
  }

  private enableAllFields(): void {
    Object.keys(this.voucherForm.controls).forEach(key => {
      this.voucherForm.get(key)?.enable();
    });
  }

  getStatusSeverity(status: VoucherStatus): 'success' | 'secondary' | 'info' | 'warn' | 'danger' | 'contrast' {
    return status === VoucherStatus.ACTIVE ? 'success' : 'warn';
  }

  isVoucherIssued(voucher: VoucherSetup): boolean {
    return voucher.isIssued || false;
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



import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'voucher-setup',
    pathMatch: 'full'
  },
  {
    path: 'voucher-setup',
    loadComponent: () => import('./components/voucher-setup/voucher-setup.component')
      .then(m => m.VoucherSetupComponent)
  },
  {
    path: 'voucher-sales',
    loadComponent: () => import('./components/voucher-sales/voucher-sales.component')
      .then(m => m.VoucherSalesComponent)
  },
  {
    path: 'voucher-redemption',
    loadComponent: () => import('./components/voucher-redemption/voucher-redemption.component')
      .then(m => m.VoucherRedemptionComponent)
  }
];

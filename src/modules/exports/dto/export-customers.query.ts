import { OmitType } from '@nestjs/swagger';
import { AdminCustomersQuery } from '../../admin-customers/dto/admin-customers.query';

/**
 * `GET /admin/exports/customers.csv` (PRD "Customers (current filters)"): exactly the filters of
 * `GET /admin/customers`, validated by the same decorators, without the paging (`cursor`, `limit`, `page`, `pageSize`, `sort`, `order`).
 */
export class ExportCustomersQuery extends OmitType(AdminCustomersQuery, [
  'cursor',
  'limit',
  'page',
  'pageSize',
  'sort',
  'order',
] as const) {}

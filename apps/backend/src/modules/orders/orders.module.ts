import { Module } from '@nestjs/common';
import { NotificationsModule } from '../notifications/notifications.module';
import { OrdersController } from './orders.controller';
import { OrdersService } from './orders.service';
import { ErpOrdersClient } from './erp-orders.client';

@Module({
  imports: [NotificationsModule],
  providers: [OrdersService, ErpOrdersClient],
  controllers: [OrdersController],
  exports: [OrdersService],
})
export class OrdersModule {}

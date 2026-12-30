import { Global, Module } from "@nestjs/common";
import { PrismaUserRepository } from "./repositories/prisma-user.repository";
import { PrismaReviewRepository } from "./repositories/prisma-review.repository";
import { DomainEventBus } from "../domain/common/events/domain-event.bus";

@Global()
@Module({
  providers: [
    { provide: 'IUserRepository', useClass: PrismaUserRepository },
    { provide: 'IReviewRepository', useClass: PrismaReviewRepository },
    DomainEventBus,
  ],
  exports: [
    'IUserRepository',
    'IReviewRepository',
    DomainEventBus,
  ],
})
export class InfrastructureModule {}

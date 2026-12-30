import type { Prisma } from '@prisma/client';
import type { reviewAuthorSelect } from '../../../shared/security/user-selects';

export type ReviewWithAuthor = Prisma.ReviewGetPayload<{
  include: { author: { select: typeof reviewAuthorSelect } };
}>;

export interface IReviewRepository {
  findByProductId(productId: string): Promise<ReviewWithAuthor[]>;
  create(
    productId: string,
    userId: string,
    rating: number,
    comment: string,
  ): Promise<ReviewWithAuthor>;
}

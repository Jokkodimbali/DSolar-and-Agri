import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { reviewAuthorSelect } from '../../shared/security/user-selects';
import type { Prisma } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import {
  IReviewRepository,
  ReviewWithAuthor,
} from '../../domain/reviews/repositories/review.repository.interface';

type ReviewWithRelations = Prisma.ReviewGetPayload<{
  include: { author: { select: typeof reviewAuthorSelect }; product: true };
}>;

@Injectable()
export class PrismaReviewRepository implements IReviewRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findByProductId(productId: string): Promise<ReviewWithAuthor[]> {
    return this.prisma.review.findMany({
      where: { productId },
      include: { author: { select: reviewAuthorSelect } },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(
    productId: string,
    userId: string,
    rating: number,
    comment: string,
  ): Promise<ReviewWithAuthor> {
    const [product, author] = await this.prisma.$transaction([
      this.prisma.product.findUnique({ where: { id: productId } }),
      this.prisma.user.findUnique({ where: { id: userId } }),
    ]);
    
    if (!product || !author) {
      throw new NotFoundException('Produit ou auteur introuvable.');
    }

    if (await this.prisma.review.findFirst({ where: { productId, authorId: userId } })) {
      throw new ConflictException('Vous avez déjà donné votre avis sur ce produit.');
    }

    const review: ReviewWithRelations = await this.prisma.review.create({
      data: {
        productId,
        authorId: userId,
        rating,
        comment,
      },
      include: { author: { select: reviewAuthorSelect }, product: true },
    });

    const { product: _product, ...reviewWithAuthor } = review;
    return reviewWithAuthor;
  }
}

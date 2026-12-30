import { Prisma } from '@prisma/client';

/** Champs d'un client renvoyés avec une commande : jamais les empreintes. */
export const customerSelect = {
  id: true,
  firstName: true,
  lastName: true,
  email: true,
  phone: true,
  country: true,
} satisfies Prisma.UserSelect;

/** Auteur d'un avis, visible par tout le monde. */
export const reviewAuthorSelect = {
  id: true,
  firstName: true,
} satisfies Prisma.UserSelect;

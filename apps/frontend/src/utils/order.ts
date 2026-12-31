import { useRouter } from 'vue-router';
import { useCartStore } from '../stores/cart';
import { useToastStore } from '../stores/toast';
import type { Product } from '../types/models';

/** « Commander » : ajoute l’article au panier et ouvre le panier, où la commande se valide. */
export function useOrderProduct() {
  const cart = useCartStore();
  const toast = useToastStore();
  const router = useRouter();

  return (product: Pick<Product, 'id' | 'name' | 'price' | 'image'>) => {
    cart.add({
      id: product.id,
      name: product.name,
      price: product.price,
      image: product.image ?? undefined,
      quantity: 1,
    });
    toast.success(`${product.name} ajouté au panier.`);
    void router.push('/cart');
  };
}

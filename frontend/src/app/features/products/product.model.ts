export interface Product {
  id: string;
  code: string;
  name: string;
  brand: string;
  price: number;
  created_at: string;
}

export type ProductPayload = Pick<Product, 'name' | 'brand' | 'price'>;

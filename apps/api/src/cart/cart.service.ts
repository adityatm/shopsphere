import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import { PrismaService } from '../prisma/prisma.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async addToCart(userId: string, dto: AddToCartDto) {
    const { productId, quantity } = dto;

    // 1. Product check
    const product = await this.prisma.product.findUnique({
      where: {
        id: productId,
      },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    // 2. Product active check
    if (!product.isActive) {
      throw new BadRequestException('Product is not available');
    }

    // 3. Inventory check
    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found for this product');
    }

    // 4. Stock check
    if (inventory.quantity < quantity) {
      throw new BadRequestException(
        `Only ${inventory.quantity} item(s) available in stock`,
      );
    }

    // 6. Find or create cart
    let cart = await this.prisma.cart.findUnique({
      where: {
        userId,
      },
    });

    if (!cart) {
      cart = await this.prisma.cart.create({
        data: {
          userId,
        },
      });
    }

    // 7. Check existing cart item
    const existingItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    // 8. Calculate final quantity
    const finalQuantity = existingItem
      ? existingItem.quantity + quantity
      : quantity;

    // 9. Check stock again for existing item
    if (finalQuantity > inventory.quantity) {
      throw new BadRequestException(
        `Only ${inventory.quantity} item(s) available in stock`,
      );
    }

    // 10. Price snapshot
    const price = product.salePrice ?? product.price;

    // 11. Create / update cart item
    const cartItem = existingItem
      ? await this.prisma.cartItem.update({
          where: {
            id: existingItem.id,
          },
          data: {
            quantity: finalQuantity,
            price,
          },
        })
      : await this.prisma.cartItem.create({
          data: {
            cartId: cart.id,
            productId,
            quantity,
            price,
          },
        });

    return {
      message: 'Product added to cart successfully',
      cartItem,
    };
  }

  // Get cart details for a user
  async getCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: {
        userId,
      },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    if (!cart) {
      return {
        id: null,
        items: [],
        subtotal: 0,
        totalItems: 0,
      };
    }

    const subtotal = cart.items.reduce(
      (total, item) => total + Number(item.price) * item.quantity,
      0,
    );

    const totalItems = cart.items.reduce(
      (total, item) => total + item.quantity,
      0,
    );

    return {
      id: cart.id,
      items: cart.items,
      subtotal,
      totalItems,
    };
  }

  // Update cart item quantity
  async updateCartItem(
    userId: string,
    productId: string,
    dto: UpdateCartItemDto,
  ) {
    const cart = await this.prisma.cart.findUnique({
      where: {
        userId,
      },
    });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const cartItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    const inventory = await this.prisma.inventory.findUnique({
      where: {
        productId,
      },
    });

    if (!inventory) {
      throw new NotFoundException('Inventory not found');
    }

    if (dto.quantity > inventory.quantity) {
      throw new BadRequestException(
        `Only ${inventory.quantity} item(s) available in stock`,
      );
    }

    const updatedItem = await this.prisma.cartItem.update({
      where: {
        id: cartItem.id,
      },
      data: {
        quantity: dto.quantity,
      },
      include: {
        product: true,
      },
    });

    return {
      message: 'Cart item quantity updated successfully',
      cartItem: updatedItem,
    };
  }

  // Remove cart item
  async removeCartItem(userId: string, productId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: {
        userId,
      },
    });

    if (!cart) {
      throw new NotFoundException('Cart not found');
    }

    const cartItem = await this.prisma.cartItem.findUnique({
      where: {
        cartId_productId: {
          cartId: cart.id,
          productId,
        },
      },
    });

    if (!cartItem) {
      throw new NotFoundException('Cart item not found');
    }

    await this.prisma.cartItem.delete({
      where: {
        id: cartItem.id,
      },
    });

    return {
      message: 'Cart item removed successfully',
    };
  }

  // Clear cart
  async clearCart(userId: string) {
    const cart = await this.prisma.cart.findUnique({
      where: {
        userId,
      },
    });

    if (!cart) {
      return {
        message: 'Cart is already empty',
      };
    }

    await this.prisma.cartItem.deleteMany({
      where: {
        cartId: cart.id,
      },
    });

    return {
      message: 'Cart cleared successfully',
    };
  }
}

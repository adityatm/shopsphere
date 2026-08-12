import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';

import { CartService } from './cart.service';
import { AddToCartDto } from './dto/add-to-cart.dto';
import { JwtAuthGuard } from '../modules/auth/guards/jwt-auth.guard';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { PermissionsGuard } from '../modules/auth/guards/permissions.guard';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
  };
}

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('items')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  addToCart(@Req() req: AuthenticatedRequest, @Body() dto: AddToCartDto) {
    return this.cartService.addToCart(req.user.id, dto);
  }

  @Get()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  getcart(@Req() req: AuthenticatedRequest) {
    return this.cartService.getCart(req.user.id);
  }

  @Patch('items/:productId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  updateCartItem(
    @Req() req: AuthenticatedRequest,
    @Param('productId') productId: string,
    @Body() dto: UpdateCartItemDto,
  ) {
    return this.cartService.updateCartItem(req.user.id, productId, dto);
  }

  @Delete('items/:productId')
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  removeCartItem(
    @Req() req: AuthenticatedRequest,
    @Param('productId') productId: string,
  ) {
    return this.cartService.removeCartItem(req.user.id, productId);
  }

  @Delete()
  @UseGuards(JwtAuthGuard, PermissionsGuard)
  clearCart(@Req() req: AuthenticatedRequest) {
    return this.cartService.clearCart(req.user.id);
  }
}

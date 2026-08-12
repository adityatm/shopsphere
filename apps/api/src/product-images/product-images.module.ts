import { Module } from '@nestjs/common';
import { ProductImagesService } from './product-images.service';
import { ProductImagesController } from './product-images.controller';
import { PrismaModule } from '../prisma/prisma.service.spec';

@Module({
  imports: [PrismaModule],
  providers: [ProductImagesService],
  controllers: [ProductImagesController],
})
export class ProductImagesModule {}

import {
  Controller,
  Post,
  Get,
  Patch,
  Delete,
  Param,
  UploadedFile,
  UseInterceptors,
  UploadedFiles,
} from '@nestjs/common';
import { FileInterceptor, FilesInterceptor } from '@nestjs/platform-express';
import { multerOptions } from '../common/multer/multer.config';
import { ProductImagesService } from './product-images.service';

@Controller('products')
export class ProductImagesController {
  constructor(private readonly productImagesService: ProductImagesService) {}

  // Upload an image for a specific product, using the FileInterceptor to handle file uploads and delegating the upload logic to the ProductImagesService
  @Post(':productId/images')
  @UseInterceptors(FileInterceptor('image', multerOptions))
  uploadImage(
    @Param('productId') productId: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.productImagesService.upload(productId, file);
  }

  // Retrieve all images associated with a specific product by its ID, delegating the retrieval logic to the ProductImagesService
  @Get(':productId/images')
  findAll(@Param('productId') productId: string) {
    return this.productImagesService.findAll(productId);
  }

  // Remove a specific image by its ID, delegating the removal logic to the ProductImagesService
  @Delete('/images/:imageId')
  remove(@Param('imageId') imageId: string) {
    return this.productImagesService.remove(imageId);
  }

  // Set a specific image as the primary image for a product, delegating the primary image setting logic to the ProductImagesService
  @Patch('/images/:imageId/primary')
  setPrimary(@Param('imageId') imageId: string) {
    return this.productImagesService.setPrimary(imageId);
  }

  // Upload multiple images for a specific product, using the FilesInterceptor to handle multiple file uploads and delegating the upload logic to the ProductImagesService
  @Post(':productId/images/multiple')
  @UseInterceptors(FilesInterceptor('images', 10, multerOptions))
  uploadMultiple(
    @Param('productId') productId: string,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.productImagesService.uploadMultiple(productId, files);
  }
}

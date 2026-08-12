import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { join } from 'path';
import * as fs from 'fs/promises';

@Injectable()
export class ProductImagesService {
  constructor(private prisma: PrismaService) {}

  // Upload an image for a specific product, ensuring the product exists before saving the image data
  async upload(productId: string, file: Express.Multer.File) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    return this.prisma.productImage.create({
      data: {
        productId,
        url: `/uploads/${file.filename}`,
        alt: file.originalname,
        isPrimary: false,
      },
    });
  }

  // Retrieve all images associated with a specific product, ordered by creation date in descending order
  async findAll(productId: string) {
    return this.prisma.productImage.findMany({
      where: {
        productId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  // Remove a specific image by its ID, ensuring the image exists before attempting deletion and handling file system cleanup
  async remove(imageId: string) {
    const image = await this.prisma.productImage.findUnique({
      where: { id: imageId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    try {
      const filePath = join(
        process.cwd(),
        image.url.replace('/uploads/', 'uploads/'),
      );
      await fs.unlink(filePath);
    } catch (error) {
      console.error('Error deleting file:', error);
    }

    await this.prisma.productImage.delete({
      where: { id: imageId },
    });

    return {
      message: 'Image deleted successfully',
    };
  }

  // Set a specific image as the primary image for a product, ensuring the image exists and updating the database accordingly
  async setPrimary(imageId: string) {
    const image = await this.prisma.productImage.findUnique({
      where: {
        id: imageId,
      },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    await this.prisma.$transaction([
      this.prisma.productImage.updateMany({
        where: {
          productId: image.productId,
        },
        data: {
          isPrimary: false,
        },
      }),

      this.prisma.productImage.update({
        where: {
          id: imageId,
        },
        data: {
          isPrimary: true,
        },
      }),
    ]);

    return {
      message: 'Primary image updated successfully',
    };
  }

  // Upload multiple images for a specific product, ensuring the product exists before saving the image data
  async uploadMultiple(productId: string, files: Express.Multer.File[]) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });

    if (!product) {
      throw new NotFoundException('Product not found');
    }

    await this.prisma.productImage.createMany({
      data: files.map((file) => ({
        productId,
        url: `/uploads/${file.filename}`,
        alt: file.originalname,
        isPrimary: false,
      })),
    });

    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }
}

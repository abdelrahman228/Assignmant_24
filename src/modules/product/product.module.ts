import { Module } from '@nestjs/common';
import { ProductService } from './product.service';
import { ProductController } from './product.controller';
import { BrandModel, CategoryModel } from 'src/model';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import { S3Service } from 'src/common/service';

@Module({
  imports:[ProductModule,CategoryModel,BrandModel],
  controllers: [ProductController],
  providers: [ProductService,CategoryRepository,BrandRepository,ProductRepository,S3Service],
})
export class ProductModule {}

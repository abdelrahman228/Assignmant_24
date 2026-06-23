import { BadRequestException, ConflictException, Injectable, NotAcceptableException } from '@nestjs/common';
import { CreateProductDto } from './dto/create-product.dto';
import { UpdateProductDto, UpdateProductParamsDto } from './dto/update-product.dto';
import { S3Service } from 'src/common/service';
import { BrandRepository, CategoryRepository, ProductRepository } from 'src/common/repository';
import type { HUserDocument } from 'src/model';
import type { IFile, IProduct } from 'src/common/interfaces';
import { generateSlug, toObjectId } from 'src/common/utils';
import { randomUUID } from 'crypto';

@Injectable()
export class ProductService {

  constructor(
    private readonly s3Service: S3Service,
    private readonly brandRepository: BrandRepository,
    private readonly categoryRepository: CategoryRepository,
    private readonly productRepository: ProductRepository,
  ) { }

  async create(
    { brandId, categoryId, description, name, originalPrice, salePrice, discountPercent = 0, stock }: CreateProductDto,
    user: HUserDocument,
    files: { image: IFile[], gallery?: IFile[] }): Promise<IProduct> {
    brandId = toObjectId(brandId as unknown as string)
    categoryId = toObjectId(categoryId as unknown as string)

    const category = await this.categoryRepository.findOne({ filter: { _id: categoryId } });
    if (category) throw new NotAcceptableException("Category Not Exist");


    const brand = await this.brandRepository.findOne({ filter: { _id: brandId } });
    if (brand) throw new NotAcceptableException("brand Not Exist");

    const finalPrice: number = Number((salePrice - (salePrice * (discountPercent / 100))).toFixed(2))
    const productId: string = randomUUID().slice(0, 6)
    const image = await this.s3Service.uploadAsset({ file: files.image[0], path: `Products${productId}` })
    let gallery!: string[]
    if (files.gallery?.length) {
      gallery = await this.s3Service.uploadAssets({ files: files.gallery, path: `Products${productId}/gallery` })
    }

    const product = await this.productRepository.createOne({
      data: {
        brandId, categoryId, description, name,
        originalPrice, salePrice, discountPercent, finalPrice,
        stock, productId, image, gallery, createdBy: user._id
      }
    })

    if (!product) {
      await this.s3Service.deleteFolderByPrefix({ Prefix: `Products${productId}` })
      throw new BadRequestException("Fal to create this product ")
    }

    return product.toJSON();
  }
  private async deleteAttachments(gallery: string[] = [], image?: string | undefined) {
    let Keys: { Key: string }[] = []
    if (image) {
      Keys.push({ Key: image })
    }
    if (gallery.length) {
      Keys.push(...gallery.map(ele => { return { Key: ele } }))
    }
    await this.s3Service.deleteAssets({ Keys })

  }
  async update(
    { productId }: UpdateProductParamsDto,
    { removeGallery = [], brandId, categoryId, description, name, originalPrice, salePrice, discountPercent, stock }: UpdateProductDto,
    user: HUserDocument,
    files?: { image?: IFile[], gallery?: IFile[] }): Promise<IProduct> {
    brandId = toObjectId(brandId as unknown as string)
    categoryId = toObjectId(categoryId as unknown as string)

    const product = await this.productRepository.findOne({ filter: { _id: productId } })
    if (!product) throw new NotAcceptableException("product Not Exist");
    if (brandId) {
      const brand = await this.brandRepository.findOne({ filter: { _id: brandId, paranoid: files } });
      if (!brand) throw new NotAcceptableException("brand Not Exist");
    }
    if (categoryId) {
      const category = await this.categoryRepository.findOne({ filter: { _id: categoryId, paranoid: files } });
      if (!category) throw new NotAcceptableException("Category Not Exist");
    }
    let finalPrice: number = product.finalPrice;
    if (originalPrice || discountPercent || salePrice) {
      originalPrice ??= product.originalPrice;
      discountPercent ??= product.discountPercent;
      salePrice ??= product.salePrice;

      if (salePrice < originalPrice) {
        throw new BadRequestException("sale price cannot be lower than original price")
      }
      finalPrice = Number((salePrice - (salePrice * (discountPercent / 100))).toFixed(2))

    }

    let image: string = product.image;
    if (files?.image?.length) {
      image = await this.s3Service.uploadAsset({ path: `Products${product.productId}`, file: files.image[0] })

    }

    let gallery: string[] = product.gallery || [];
    if (files?.gallery?.length) {
      gallery = await this.s3Service.uploadAssets({ path: `Products${product.productId}/gallery`, files: files.gallery })
    }


    const uProduct = await this.productRepository.findOneAndUpdate({
      filter: { _id: productId },
      update: [
        {
          $set: {
            ...(name ? { name, slug: generateSlug(name) } : {}),
            ...(description ? { description } : {}),
            ...(brandId ? { brandId } : {}),
            ...(categoryId ? { categoryId } : {}),
            ...(stock ? { stock } : {}),

            originalPrice,
            discountPercent,
            salePrice,
            finalPrice,
            productId,
            image,
            gallery: {
              $setUnion: [
                {
                  $setDifference: ["$gallery", removeGallery]
                },
                gallery
              ]
            },

            updatedBy: user._id
          }
        }
      ]
    })

    if (!uProduct) {
      await this.deleteAttachments(removeGallery, files?.image?.length ? image : undefined)
      throw new BadRequestException("Fal to update this product ")
    }

    await this.deleteAttachments(gallery, files?.image?.length ? image : undefined)
    return uProduct.toJSON();
  }


  findAll() {
    return `This action returns all product`;
  }

  findOne(id: number) {
    return `This action returns a #${id} product`;
  }

  remove(id: number) {
    return `This action removes a #${id} product`;
  }
}

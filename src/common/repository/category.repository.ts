
import { Model } from "mongoose"
import { ICategory } from "../interfaces"
import { DatabaseRepository } from "./base.repository"
import { Category } from "src/model"
import { InjectModel } from "@nestjs/mongoose"
import { Injectable } from "@nestjs/common"


@Injectable()
export class CategoryRepository extends DatabaseRepository<ICategory> {
    constructor(@InjectModel(Category.name) protected readonly model: Model<ICategory>) {
        super(model)
    }

}
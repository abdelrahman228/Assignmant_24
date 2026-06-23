import { Types } from "mongoose";
import { IUser } from "./user.interfaces";
import { IBrand } from "./brand.interfaces";

export interface ICategory {

    name: string;
    slug: string;
    image: string;
    deletedAt?: Date;
    restoredAt?: Date;
    
    createdBy:Types.ObjectId |IUser
    updatedBy?:Types.ObjectId |IUser
    brandIds?:Types.ObjectId[] |IBrand[]
    
    createdAt?: Date;
    updatedAt?: Date;

    

}
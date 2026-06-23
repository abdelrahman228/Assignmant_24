import { Types } from "mongoose";
import { IUser } from "./user.interfaces";
import { ChatEnum } from "../enum";

export interface IMessage {
     folderId: string;
    content?: string;
    attachments?: string[];

    likes?: Types.ObjectId[] | IUser[];
    tags?: Types.ObjectId[] | IUser[];

    createdBy: Types.ObjectId | IUser;
    createdAt: Date;
    deletedAt?: Date;
    restoredAt?: Date;
    updatedAt?: Date;
}

export interface IChat {

    participants: Types.ObjectId[] | IUser[];
    createdBy: Types.ObjectId | IUser;
    messages: IMessage[];
    type:ChatEnum;
    
    //OVM
    group: string;
    group_image: string;
    roomId: string;

    createdAt: Date;
    deletedAt?: Date;
    restoredAt?: Date;
    updatedAt?: Date;
}
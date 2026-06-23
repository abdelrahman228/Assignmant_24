import { MongooseModule, Prop, Schema, SchemaFactory } from "@nestjs/mongoose";
import { Types } from "mongoose";
import { HydratedDocument } from "mongoose";
import { IBrand, ICategory, IUser } from "src/common/interfaces";
import { generateSlug } from "src/common/utils";

export type HCategoryDocument = HydratedDocument<ICategory>

@Schema({
    timestamps: true,
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
    strict: true,
    strictQuery: true,
})

export class Category implements ICategory {

    @Prop({ type: String, required: true, unique: true, minLength: 2, maxLength: 50 })
    name!: string;
    @Prop({ type: String })
    slug!: string;

    @Prop({ type: String, required: false })
    image!: string
    @Prop({ type: Types.ObjectId, ref: "USERS", required: true })
    createdBy!: Types.ObjectId | IUser;
    @Prop({ type: Types.ObjectId, ref: "USERS"})
    updatedBy?: Types.ObjectId | IUser | undefined;
    @Prop([{ type: Types.ObjectId, ref: "Brand"}])
    brandId?: Types.ObjectId[] |IBrand[] | undefined;

    @Prop({ type: Date })
    DOB?: Date;
    @Prop({ type: Date })
    deletedAt?: Date;
    @Prop({ type: Date })
    restoredAt?: Date;

}

export const CategorySchema = SchemaFactory.createForClass(Category)
export const CategoryModel = MongooseModule.forFeatureAsync([
    {
        name: Category.name,
        useFactory: () => {


            CategorySchema.pre(["findOne", "find"], function () {
                console.log(this);
                console.log(this.getQuery());
                const query = this.getQuery()
                if (query.paranoid === false) {
                    const { paranoid, ...rest } = query
                    this.setQuery({ ...rest })
                } else {
                    this.setQuery({ ...query, deletedAt: { $exists: false } })
                }
                console.log(this.getQuery());

            })

            CategorySchema.pre(["updateOne", "findOneAndUpdate"], function () {
                const update = this.getUpdate() as HydratedDocument<ICategory>
                if (update.deletedAt) {
                    this.setUpdate({ ...update, $unset: { restoredAt: 1 } })
                }
                if (update.restoredAt) {
                    this.setUpdate({ ...update, $unset: { deletedAt: 1 } })
                    this.setQuery({ ...this.getQuery(), deletedAt: { $exists: true } })
                }

                const query = this.getQuery()
                if (query.paranoid === false) {
                    const { paranoid, ...rest } = query
                    this.setQuery({ ...rest })
                } else {
                    this.setQuery({ deletedAt: { $exists: false }, ...query })
                }
                console.log(this.getQuery());

            })

            CategorySchema.pre(["deleteOne", "findOneAndDelete"], function () {

                const query = this.getQuery()
                if (query.force === true) {
                    const { force, ...rest } = query
                    this.setQuery({ ...rest })
                } else {
                    this.setQuery({ deletedAt: { $exists: true }, ...query })
                }
                console.log(this.getQuery());

            })

            CategorySchema.pre("save", async function (this: HydratedDocument<ICategory> & { wasNew: boolean }) {
            
                if (this.isModified("name")) {
                    this.slug = generateSlug(this.name)
                }
            })


            //hard delete
            CategorySchema.post(["findOneAndDelete", "deleteOne"], async function (doc) {

            })
            return CategorySchema;
        },
    },
])

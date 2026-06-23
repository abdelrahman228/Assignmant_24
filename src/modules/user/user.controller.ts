import { Controller, Get, MaxFileSizeValidator, ParseFilePipe, Patch, Req, UploadedFile, UploadedFiles, UseInterceptors } from "@nestjs/common";
import { UserService } from "./user.service";
import { RoleEnum } from "src/common/enum";
import { Auth, User } from "src/common/decorator";
import type { HUserDocument } from "src/model";
import type { Request } from "express";
import type { IFile, IUser } from "src/common/interfaces";
import { AnyFilesInterceptor, FileFieldsInterceptor, FileInterceptor, FilesInterceptor } from "@nestjs/platform-express";
import { fileFieldValidation, cloudMulter } from "src/common/utils";

@Controller('user')
export class UserController {
    constructor(private readonly userService: UserService) { }

    @Auth([RoleEnum.USER])
    @Get()
    profile(
        @Req() req: Request,
        @User() user: HUserDocument): IUser {
        return user
    }

    @UseInterceptors(FileInterceptor("attachment",cloudMulter({validation:fileFieldValidation.image })))
    @Auth([RoleEnum.USER])
    @Patch("profile-image")
    async profileImage(
        @UploadedFile(new ParseFilePipe({ fileIsRequired: true, validators: [new MaxFileSizeValidator({ maxSize: 2 * 1024 * 1024 })] })) file: IFile,
        @Req() req: Request,
        @User() user: HUserDocument): Promise<IUser>{

        return await this.userService.profileImage(file,user)
    }

  

}
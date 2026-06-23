import { applyDecorators, UseGuards } from "@nestjs/common"
import { Token } from "./token.decorator"
import { RoleEnum, TokenTypeEnum } from "../enum"
import { Role } from "./role.decorator"
import { AuthenticationGuard, AuthorizationGuard } from "../guard"


export const Auth =(roles:RoleEnum[],type:TokenTypeEnum=TokenTypeEnum.ACCESS)=>{
    return applyDecorators( 
        Token(type),
        Role(roles),
        UseGuards(AuthenticationGuard,AuthorizationGuard)
    )
}
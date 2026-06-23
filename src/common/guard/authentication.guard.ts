import { BadRequestException, CanActivate, ExecutionContext, Injectable, UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import { Observable } from 'rxjs';
import { TokenService } from '../service';
import { IAuthReq } from '../interfaces';
import { Reflector } from '@nestjs/core';
import { TokenTypeEnum } from '../enum';
import { tokenTypeName } from '../decorator';

@Injectable()
export class AuthenticationGuard implements CanActivate {
  constructor(
    private readonly reflector:Reflector,
    private readonly tokenService:TokenService

  ){}

 async canActivate(
    context: ExecutionContext,
  ): Promise<boolean> {
    try {
      
    const tokenType=this.reflector.getAllAndOverride<TokenTypeEnum>(tokenTypeName, [context.getHandler(),context.getClass()]) ?? TokenTypeEnum.ACCESS

      let req!: IAuthReq;
      let authorization!: string;
      switch (context.getType()) {
        case "http":
          req = context.switchToHttp().getRequest()
          authorization = req.headers['authorization'] as string
          break;

        default:
          break;
      }

    const [key, credential] = authorization.split(" ") || []

    if (!key || !credential) {
      throw new UnauthorizedException("Missing authorization")
    }

    switch (key) {
      case 'Basic':
        break;
      case 'Bearer':
         req.credentials = await this.tokenService.decodeToken({ token: credential ,tokenType })
        
        
        break;
      default:
        break;
    }

    return true;
    } catch (error:any) {
      throw new BadRequestException(error.message || "fail in  authentication")
    }
  }
}

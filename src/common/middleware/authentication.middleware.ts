import { Injectable, NestMiddleware } from "@nestjs/common";
import { NextFunction, Request, Response } from "express";
import { TokenService } from "../service";
import { TokenTypeEnum } from "../enum";


export const preAuthMiddleware = (req: Request & { tokenType: TokenTypeEnum }, res: Response, next: NextFunction) => {
    if (!req.headers['accept-language']) {
        return res.status(401).json({ message: "missing authorization" })
    }
    next()
}


@Injectable()
export class AuthenticationMiddleware implements NestMiddleware {
    constructor(private readonly tokenService: TokenService) { }
    async use(req: Request & { tokenType: TokenTypeEnum }, res: Response, next: NextFunction) {
        const [key, token] = req.headers['authorization']?.split(" ") as string[]

        const { user, decoded } = await this.tokenService.decodeToken({ token, tokenType: req.tokenType })
        next();
    }
}
import jwt, { JwtPayload, SignOptions } from "jsonwebtoken"
import { HydratedDocument, Types } from "mongoose"
import { IUser } from "../interfaces"
import { randomUUID } from "node:crypto"
import { CacheService } from "./cache.service"
import { UserRepository } from "../repository"
import { JwtService } from "@nestjs/jwt"
import { ConfigService } from "@nestjs/config"
import { RoleEnum, TokenTypeEnum } from "../enum"
import { BadRequestException, NotFoundException, UnauthorizedException } from "@nestjs/common"

type SignaturesType = { accessSignature: string, refreshSignature: string }
export class TokenService {

    private ACCESS_TOKEN_EXPIRES_IN: number;
    private REFRESH_TOKEN_EXPIRES_IN: number;
    private SYSTEM_ACCESS_TOKEN_SIGNATURE: string;
    private SYSTEM_REFRESH_TOKEN_SIGNATURE: string;
    private USER_ACCESS_TOKEN_SIGNATURE: string;
    private USER_REFRESH_TOKEN_SIGNATURE: string
    constructor(
        private readonly jwtService: JwtService,
        private readonly configService: ConfigService,
        private readonly redis: CacheService,
        private readonly userRspository: UserRepository
    ) {
        this.ACCESS_TOKEN_EXPIRES_IN = Number(this.configService.get("ACCESS_TOKEN_EXPIRES_IN"))
        this.REFRESH_TOKEN_EXPIRES_IN = Number(this.configService.get("REFRESH_TOKEN_EXPIRES_IN"))
        this.SYSTEM_ACCESS_TOKEN_SIGNATURE = this.configService.get("SYSTEM_ACCESS_TOKEN_SIGNATURE") as string
        this.SYSTEM_REFRESH_TOKEN_SIGNATURE = this.configService.get("SYSTEM_REFRESH_TOKEN_SIGNATURE") as string
        this.USER_ACCESS_TOKEN_SIGNATURE = this.configService.get("USER_ACCESS_TOKEN_SIGNATURE") as string
        this.USER_REFRESH_TOKEN_SIGNATURE = this.configService.get("USER_REFRESH_TOKEN_SIGNATURE") as string
    }

    async sign({
        payload,
        secret = this.USER_ACCESS_TOKEN_SIGNATURE,
        options
    }: {
        payload: object,
        secret?: string,
        options?: SignOptions
    }): Promise<string> {
        return await this.jwtService.signAsync(payload, { secret, ...options })
    }

    async verify({
        token,
        secret = this.USER_ACCESS_TOKEN_SIGNATURE,
        options
    }: {
        token: string,
        secret?: string,
        options?: SignOptions
    }): Promise<JwtPayload> {
        return await this.jwtService.verifyAsync(token, { secret }) as JwtPayload
    }

    detectSignatureLevel = async (role: RoleEnum): Promise<SignaturesType> => {
        let signatuers: SignaturesType
        switch (role) {
            case RoleEnum.ADMIN:
                signatuers = {
                    accessSignature: this.SYSTEM_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature: this.SYSTEM_REFRESH_TOKEN_SIGNATURE
                }
                break;
            default:
                signatuers = {
                    accessSignature: this.USER_ACCESS_TOKEN_SIGNATURE,
                    refreshSignature:this. USER_REFRESH_TOKEN_SIGNATURE
                }
                break;
        }
        return signatuers
    }


    getSignature = async (tokenType = TokenTypeEnum.ACCESS, signatuerLevel: RoleEnum): Promise<string> => {
        const signatueres = await this.detectSignatureLevel(signatuerLevel)
        let signatuere: string;
        switch (tokenType) {
            case TokenTypeEnum.REFRESH:
                signatuere = signatueres.refreshSignature
                break;
            default:
                signatuere = signatueres.accessSignature
                break;
        }
        return signatuere
    }


    decodeToken = async ({ token, tokenType = TokenTypeEnum.ACCESS }: { token: string, tokenType?: TokenTypeEnum }): Promise<{
        user: HydratedDocument<IUser>,
        decoded: JwtPayload
    }> => {
        const decoded = jwt.decode(token) as JwtPayload

        if (!decoded?.aud?.length) {
            throw new BadRequestException("Fail to decoded this token aud is required")
        }


        const [tokenApproach, signatureLevel] = decoded.aud
        console.log({ tokenApproach, signatureLevel });
        if (tokenApproach == undefined || signatureLevel == undefined) {
            throw new BadRequestException(`Missing token audiance`)
        }

        if (tokenType != tokenApproach as unknown as TokenTypeEnum) {
            throw new BadRequestException(`Invalid Token approach only ${tokenType} allowed for this endpoin`)
        }
        if (decoded.jti && await this.redis.get(this.redis.revokeTokenKey({ userID: decoded.sub as string, jti: decoded.jti }))) {
            throw new UnauthorizedException("Invalid login session")

        }
        const secret = await this.getSignature(tokenApproach as unknown as TokenTypeEnum, signatureLevel as unknown as RoleEnum)

        const verifyedData = await this.verify({ token, secret })
        if (!verifyedData?.sub) {
            throw new BadRequestException("Invalid token payload ")
        }

        const user = await this.userRspository.findOne({
            filter: {
                _id: Types.ObjectId.createFromHexString(verifyedData.sub as string),
                paranoid: false
                //deletedAt: { $exists: false }

            }
        })
        if (!user) {
            throw new NotFoundException("Not Register account")
        }
        if (user.changeCrdentialsTime && user.changeCrdentialsTime?.getTime() >= (decoded.iat as number || 0) * 1000) {
            throw new UnauthorizedException("Invalid login session")
        }

        return { user, decoded }
    }

    createLoginCredentials = async (user: HydratedDocument<IUser>, issuer: string): Promise<{ access_token: string, refresh_token: string }> => {
        const { accessSignature, refreshSignature } = await this.detectSignatureLevel(user.role);

        const jwtid = randomUUID()
        const access_token = await this.sign({
            payload: { sub: user._id },
            secret: accessSignature,
            options: {
                issuer,
                audience: [TokenTypeEnum.ACCESS as unknown as string, user.role as unknown as string],
                expiresIn: this.ACCESS_TOKEN_EXPIRES_IN,
                jwtid
            }

        })
        const refresh_token = await this.sign({
            payload: { sub: user._id },
            secret: refreshSignature,
            options: {
                issuer,
                audience: [TokenTypeEnum.REFRESH as unknown as string, user.role as unknown as string],
                expiresIn: this.REFRESH_TOKEN_EXPIRES_IN,
                jwtid
            }

        })
        return { access_token, refresh_token }
    }

    creatRevokeToken = async ({ userID, jti, ttl }: { userID: Types.ObjectId | string, jti: string, ttl: number }) => {
        await this.redis.set({
            key: this.redis.revokeTokenKey({ userID, jti }),
            value: jti,
            ttl

        })
        return;
    }
}
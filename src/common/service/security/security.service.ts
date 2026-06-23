import { Injectable } from "@nestjs/common";
import crypto from "crypto";
import { BadRequestException } from "@nestjs/common";
import { compare, hash } from "bcrypt";
import { ConfigService } from "@nestjs/config";


@Injectable()
export class SecurityService {
    constructor(private readonly configService: ConfigService) { }


    generateHash = async ({
        plainText,
        salt = Number(this.configService.get<string>("SALT_ROUND"))
    }: {
        plainText: string;
        salt?: number
    }): Promise<string> => {
        return await hash(plainText, salt)
    }

    compareHash = async ({
        plainText,
        cipherText
    }: {
        plainText: string;
        cipherText: string;
    }): Promise<boolean> => {
        return await compare(plainText, cipherText)
    }
    generateEncryption = async (plainText: string): Promise<string> => {
        const iv = crypto.randomBytes(Number(this.configService.get<string>("ENC_IV_LENGTH")));
        const ENC_KEY = this.configService.get<string>("ENC_KEY") as string
        const cipherIvVector = crypto.createCipheriv('aes-256-cbc', ENC_KEY, iv)

        let cipherText = cipherIvVector.update(plainText, 'utf-8', 'hex')
        cipherText += cipherIvVector.final('hex')
        console.log({ iv, cipherIvVector, cipherText, ivv: iv.toString('hex') });

        return `${iv.toString('hex')}:${cipherText}`
    }

    generateDecryption = async (cipherText: string): Promise<string> => {
        const ENC_KEY = this.configService.get<string>("ENC_KEY") as string

        const [iv, encryption] = cipherText.split(":") || [] as string[];
        if (!iv || !encryption) {
            throw new BadRequestException("Invalid encrypted parts")
        }
        const ivLikeBinary = Buffer.from(iv, 'hex');
        console.log({ iv, ivLikeBinary, encryption });


        const deCipher = crypto.createDecipheriv('aes-256-cbc', ENC_KEY, ivLikeBinary);
        let plaintext = deCipher.update(encryption, 'hex', 'utf-8');
        plaintext += deCipher.final('utf-8')
        return plaintext
    }
}
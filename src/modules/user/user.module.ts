import { MiddlewareConsumer, Module } from "@nestjs/common";
import { UserService } from "./user.service";
import { UserController } from "./user.controller";
import { preAuthMiddleware } from "src/common/middleware/authentication.middleware";
import { S3Service } from "src/common/service";

@Module({
    imports: [

    ],
    exports: [],
    controllers: [UserController],
    providers: [UserService,S3Service],
})
export class UserModule {
    configure(consumer: MiddlewareConsumer) {
        consumer
            .apply(preAuthMiddleware)
            .forRoutes(
                UserController,
            )
    }
}
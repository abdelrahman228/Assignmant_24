import { Controller, Get, Req, Res } from '@nestjs/common';
import { AppService } from './app.service';
import { pipeline } from 'node:stream';
import {promisify} from 'node:util'
import { S3Service } from './common/service';
import type{ Request, Response } from 'express';
const s3writeStream =promisify(pipeline)

@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly s3Service: S3Service
  ) {}

  @Get()
  getHello(): string {
    return this.appService.getHello();
  }

  @Get("uploads/*path")
  async getFile(@Req() req:Request ,@Res() res:Response){
    const{download,fileName }=req.query as {download?:string,fileName?:string}
    const{path} = req.params as {path:string[]}
    const Key =path.join("/") 
    const {Body,ContentType}=await this.s3Service.getAsset({ Key })
    res.setHeader(
      "Content-Type",
      ContentType || "application/octet-stream"
    );
    res.set("Cross-Origin-Resource-policy","cross-origin");
    if (download==="true") {
      res.setHeader("Content-Disposition",`attachment; filename="${fileName||path.pop()}"`)

    }
    return await s3writeStream(Body as NodeJS.ReadableStream,res)
  }


  @Get("pre-signed/*path")
  async getFileLink(@Req() req:Request ){
    const{download,fileName }=req.query as {download?:string,fileName?:string}
    const{path} = req.params as {path:string[]}
    const Key =path.join("/") 

    return await this.s3Service.createPreSignedFetchLink({Key,download,fileName})
  }


}

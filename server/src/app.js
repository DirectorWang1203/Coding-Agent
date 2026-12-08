import {OpenAI} from "openai";
import express from "express";
import cors from "cors";
import routes from "./routes/index.js";

const server = express();

server.use(cors());              // 开发环境放开，生产指定 origin
server.use(express.json());      // 解析 JSON body
server.use(express.urlencoded({ extended: true }));

server.use('/', routes);

export default server;
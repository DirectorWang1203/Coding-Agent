// 读取文件内容
import fs from "node:fs/promises";

import { tool } from "ai";
import { z } from "zod";

// 工具描述
const read_file_desc = {
    type: "function",
    function: {
        name: "read_file",
        description: "获取指定路径下文件的内容。",
        parameters: {
            type: "object",
            properties: {
                filePath: { type: "string", description: "指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。" }
            },
            required: ["filePath"]
        }
    }
};

// 读取文件内容的工具
const read_file = async function({filePath}) {
    try {
        return await fs.readFile(filePath, "utf-8");
    } catch(error) {
        return JSON.stringify(error);
    }
}

// const response = await read_file({filePath: "C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace\\01\\d.html"});
//
// console.log(response);

// Vercel 工具
const readFileTool = tool({
    description: '获取指定路径下文件的内容。',

    inputSchema: z.object({
        filePath: z.string().describe('指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。')
    }),

    execute: read_file
})

export {read_file_desc, read_file, readFileTool};
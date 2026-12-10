// 读取文件内容
import fs from "node:fs/promises";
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
        const result = await fs.readFile(filePath, "utf-8");

        return {
            content: [
                { type: 'text', text: result }
            ]
        }
    } catch(error) {
        return {
            content: [
                { type: 'text', text: '工具调用出错，报错信息：' + JSON.stringify(error) }
            ]
        }
    }
}

// MCP 工具
const readFileTool = {
    name: read_file_desc.function.name,
    description: read_file_desc.function.description,
    inputSchema: {
        filePath: z.string().describe('指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。')
    },
    execute: read_file
}

export {read_file_desc, read_file, readFileTool};
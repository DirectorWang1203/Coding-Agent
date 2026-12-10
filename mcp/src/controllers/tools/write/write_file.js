// 创建、写入文件
import fs from "node:fs/promises";
import { z } from "zod";

// 工具描述
const write_file_desc = {
    type: "function",
    function: {
        name: "write_file",
        description: "创建或将内容写入到指定文件内。",
        parameters: {
            type: "object",
            properties: {
                filePath: { type: "string", description: "指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。" },
                content: { type: "string", description: "写入到文件中的内容。" }
            },
            required: ["filePath", "content"]
        }
    }
};

// 创建、写入文件的工具
const write_file = async function({filePath, content}) {
    try {
        await fs.writeFile(filePath, content, 'utf-8');

        return {
            content: [
                { type: 'text', text: "写入成功，文件路径：" + filePath }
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
const writeFileTool = {
    name: write_file_desc.function.name,
    description: write_file_desc.function.description,
    inputSchema: {
        filePath: z.string().describe('指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。'),
        content: z.string().describe('写入到文件中的内容。')
    },
    execute: write_file
}

export {write_file_desc, write_file, writeFileTool};
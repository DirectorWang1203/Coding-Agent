// 编辑文件
import fs from "node:fs/promises";

import { tool } from "ai";
import { z } from "zod";

// 工具描述
const edit_file_desc = {
    type: "function",
    function: {
        name: "edit_file",
        description: "创建或将内容写入到指定文件内，一次调用仅会修改一处。",
        parameters: {
            type: "object",
            properties: {
                filePath: { type: "string", description: "指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。" },
                oldContent: { type: "string", description: "文件中要修改的部分，需要与原文完全一致，并且需要有可分辨性，不接受能被多个部分匹配的修改。" },
                newContent: { type: "string", description: "新的内容，用于替换content参数选中的内容。" }
            },
            required: ["filePath", "content", "newContent"]
        }
    }
};

// 编辑文件的工具
const edit_file = async function({filePath, oldContent, newContent}) {
    try {
        const content = await fs.readFile(filePath, 'utf-8');

        console.log("需替换的部分：", oldContent);
        console.log("全新的内容：", newContent);

        const index = content.split(oldContent).length - 1;
        if(index === 0) {
            return "编辑失败。未在文件中找到匹配的部分，请重新检查，确保内容与文件中需替换部分一致！";
        }
        if(index > 1) {
            return "编辑失败。文章中发现多个匹配部分，请扩大修改内容范围以确保此次修改的安全性！";
        }
        const editContent = content.replace(oldContent, newContent);
        await fs.writeFile(filePath, editContent);

        return "修改成功！";
    } catch(error) {
        return JSON.stringify(error);
    }
}

// const response = await edit_file({filePath: "C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace\\test.md", oldContent: "2345", newContent: "5555"});
// console.log(response);

// Vercel 工具
const editFileTool = tool({
    description: '创建或将内容写入到指定文件内，一次调用仅会修改一处。',

    inputSchema: z.object({
        filePath: z.string().describe('指定的文件地址，如C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\workspace + 补充文件目录 + 文件名称（带后缀，有些文件没有后缀是正常的，有的话要带）。'),
        oldContent: z.string().describe('文件中要修改的部分，需要与原文完全一致，并且需要有可分辨性，不接受能被多个部分匹配的修改。'),
        newContent: z.string().describe('新的内容，用于替换content参数选中的内容。')
    }),

    execute: edit_file
})

export {edit_file_desc, edit_file, editFileTool};
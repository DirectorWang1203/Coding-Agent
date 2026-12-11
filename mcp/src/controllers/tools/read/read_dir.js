// 读取文件路径
import fs from "node:fs/promises";
import path from "path";
import { z } from "zod";

// 工具描述
const read_dir_desc = {
    type: "function",
    function: {
        name: "read_dir",
        description: "获取指定路径下的目录结构。",
        parameters: {
            type: "object",
            properties: {
                dirPath: { type: "string", description: "指定目录地址，默认值为C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\workspace，及工作区。" }
            },
            required: []
        }
    }
};

// /
// ├── [DIR] 01/
// │   ├── [FILE] 4797 (5B)
// │   ├── [DIR] 33333/
// │   │   ├── [FILE] d.ts (0B)
// │   │   └── [FILE] d2.ts (0B)
// │   └── [FILE] d.html (132B)
// └── [DIR] two/
//     └── [FILE] aji.js (0B)

// JSON结构式输出转换工具
const printTree = function(dirTree, prefix = "", isLast = true, name) {
    let result = "";

    if(!name) {
        result += "/\n";
    } else {
        const laststr = isLast ? "└── " : "├── ";
        result += dirTree.type === "directory" ? prefix + laststr +  "[DIR] " + name + "/\n" : prefix + laststr + "[FILE] " + name + " (" + dirTree.size + "B)\n";
    }

    const temp = dirTree?.children ? Object.keys(dirTree.children) : [];
    for(let tree of temp) {
        let newPrefix = "";
        // console.log(temp.indexOf(tree), temp.length - 1, dirTree.children[tree].type)
        const newLast = temp.indexOf(tree) === temp.length - 1;
        if(!name) {
            if(dirTree.children[tree].type === "directory") {
                newPrefix = newLast ? prefix + "" : prefix + "";
            } else if (dirTree.children[tree].type === "file") {
                newPrefix = newLast ? prefix + "    " : prefix + "";
            }
        } else {
            if(dirTree.children[tree].type === "directory" && isLast === true) {
                newPrefix = newLast ? prefix + "    " : prefix + "    ";
            } else if (dirTree.children[tree].type === "directory") {
                newPrefix = newLast ? prefix + "│   " : prefix + "│   ";
            } else if (dirTree.children[tree].type === "file" && isLast === true) {
                newPrefix = newLast ? prefix + "    " : prefix + "    ";
            } else if (dirTree.children[tree].type === "file") {
                newPrefix = newLast ? prefix + "│   " : prefix + "│   ";
            }
        }

        result += printTree(dirTree.children[tree], newPrefix, newLast , tree);
    }

    return result;
}

// 不要用项目目录测试！会遍历node_modules！要做修改！
// 读取文件路径的函数
const read_dir_ = async function({dirPath}) {
    // if(!fs.existsSync(dirPath)) {
    //     throw Error("路径不存在！");
    // }

    try {
        const stat = await fs.lstat(dirPath);
        const dirTree = {};

        if(stat.isDirectory()) {
            dirTree.type = 'directory';
            dirTree.children = {};
            const filePath = await fs.readdir(dirPath);
            // console.log(filePath);

            for(let dir of filePath) {
                // 跳过 node_modules 文件夹
                if(['node_modules'].includes(dir)) continue;
                dirTree.children[dir] = await read_dir_({dirPath: dirPath + '\\' + dir});
            }
        } else {
            return {
                type: 'file',
                size: stat.size
            };
        }

        return dirTree;
    } catch(error) {
        throw Error(error);
    }
}

// 读取文件路径的工具 调用函数，转化JSON
const read_dir = async function({dirPath = "C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\workspace"}) {
    // 不要信任模型传入的数据，必须做保护
    try {
        const response = await read_dir_({dirPath});
        // return JSON.stringify(response); // json格式化输出更容易被识别
        // return printTree(response, "", true); // 结构化输出给人看，不是给模型看的，模型提取信息时会消耗更多的算力
        return {
            content: [
                { type: 'text', text: JSON.stringify(response) }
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

// const response = await read_dir({});
// console.log(response);

// MCP 工具
const readDirTool = {
    name: read_dir_desc.function.name,
    description: read_dir_desc.function.description,
    inputSchema: {
        dirPath: z.string().describe('指定目录地址，默认值为C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\workspace，及工作区。')
    },
    execute: read_dir
}

export {read_dir_desc, read_dir, readDirTool};

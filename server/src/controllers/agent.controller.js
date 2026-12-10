import {OpenAI} from "openai";
import {toolLists, toolNames, tools, vercelTools} from "./tools/tools.js";
import fs from "node:fs/promises";

import {createUIMessageStreamResponse, generateText, stepCountIs, streamText, toUIMessageStream} from 'ai';
import { createAlibaba } from '@ai-sdk/alibaba';

import { createMCPClient } from '@ai-sdk/mcp';

// openai实例化
const host = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://maas.qianwenaiapi.com/compatible-mode/v1"
});

// alibaba实例化
const alibaba = createAlibaba({
    apiKey: process.env.API_KEY,
    baseURL: "https://maas.qianwenaiapi.com/compatible-mode/v1"
})

// Vercel AI SDK 调用接口
const agentVercel = async (req, res) => {
    const { question } = req.body;

    try {
        const mcpClient = await createMCPClient({
            transport: {
                type: 'http',
                url: 'http://localhost:8081/mcp',
            }
        });

        const tools = await mcpClient.tools();

        // 直接输出
        // const { text, usage, finishReason, toolCalls, toolResults, steps } = await generateText({
        //     model: alibaba ('qwen4-max'),
        //     prompt: question,
        //     tools: vercelTools,
        //     stopWhen: stepCountIs(5)
        // });
        //
        // res.json({
        //     code: 200,
        //     data: {
        //         text,
        //         usage,
        //         steps
        //     }
        // })

        // 流式输出
        const result = streamText({
            model: alibaba ('qwen4-max'),
            prompt: question,
            tools: tools,
            stopWhen: stepCountIs(5)
        })

        // 已废弃
        // const response = result.toUIMessageStreamResponse();

        // 【v7 新写法】将原始流转换为 UI 消息流，并创建标准 Response
        const uiStream = toUIMessageStream({ stream: result.stream });
        const response = createUIMessageStreamResponse({ stream: uiStream });

        response.headers.forEach((value, key) => {
            res.setHeader(key, value);
        });

        // 将 ReadableStream 管道到 Express res
        if (response.body) {
            const { Readable } = await import('stream');
            Readable.fromWeb(response.body).pipe(res);
        }
    } catch(error) {
        console.log(error)
        res.json({
            code: 500,
            data: {
                message: JSON.stringify(error)
            }
        })
    }
}

// 健康检测
const agentHealth = (req, res) => {
    res.json({
        code: 200,
        data: {
            message: "Coding Agent server进程已启动，连接正常。"
        }
    })
}

// agent调用
const agentChat = async (req, res) => {
    let block = true;
    let runblock = 1;

    const { question } = req.body;
    // const question = "MCP Server是什么";

    const messages = [
        { role: "system" , content: "工作目录固定为C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace，如要检查其他文件目录，务必携带C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\workspace作为前缀。" +
                "任务涉及到文件写入时，没有的文件可以调用写入工具自动创建，已经有的文件优先调用修改工具。" +
                "在调用edit_file或write_file工具之前，务必确认已经调用过read_file工具。" },
        { role: "user", content: question }
    ]

// const messages = JSON.parse(await fs.readFile("C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\src\\memory\\messages.json", "utf-8"));
// messages.push({ role: "user", content: question });

// 思考 执行 观察
    console.log("用户问题：", question);

    while(block && runblock <= 5) {
        console.log("正在进行第 " + runblock + " 轮思考......");
        const response = await host.chat.completions.create({
            model: "qwen4-max",
            messages: messages,
            tools: toolLists,
            tool_choice: "auto",
            parallel_tool_calls: true
        });

        messages.push(response.choices[0].message);

        if(response.choices[0].finish_reason === "tool_calls") {
            for(let tool_call of response.choices[0].message.tool_calls) {
                const functionName = tool_call.function.name;
                const functionArgs = JSON.parse(tool_call.function.arguments);
                const functionId = tool_call.id;

                let functionResult;

                const index = toolNames.indexOf(functionName);

                if(index > -1) {
                    console.log("调用工具 " + functionName);
                    functionResult = await tools[toolNames[index]](functionArgs);
                } else {
                    functionResult = "错误！未知的工具名！";
                }

                messages.push({ role: "tool", tool_call_id: functionId, content: functionResult });
            }
        }

        if(response.choices[0].finish_reason === "stop") {
            block = false;
            console.log("思考结束，回复用户：", response.choices[0].message.content);

            // try {
            //     await fs.writeFile("C:\\Users\\13252\\Desktop\\firefly\\Coding Agent\\server\\src\\memory\\messages.json", JSON.stringify(messages));
            // } catch(error) {
            //     console.log(error);
            // }

            console.log(messages);

            res.json({
                code: 200,
                messages: messages,
                reply: response.choices[0].message.content
            })
        }

        runblock++;
    }

    res.json({
        code: 200,
        messages: "思考轮次达到上限"
    })
}

export {agentHealth, agentChat, agentVercel};
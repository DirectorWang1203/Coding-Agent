import {OpenAI} from "openai";
import {toolLists, toolNames, tools, vercelTools} from "./tools/tools.js";

import {createUIMessageStreamResponse, convertToModelMessages, generateText, stepCountIs, streamText, toUIMessageStream} from 'ai';
import { createAlibaba } from '@ai-sdk/alibaba';

import { createMCPClient } from '@ai-sdk/mcp';

import db from '../db.js';

import { LocalIndex } from 'vectra';
import path from 'node:path';

const modelName = 'qwen4-35b-a3b';

// 初始化本地索引，指定数据存储的文件夹路径
const indexPath = path.join(process.cwd(), 'vectra_db');
const index = new LocalIndex(indexPath);
if (!(await index.isIndexCreated())) {
    await index.createIndex();
    console.log("Vectra索引创建成功");
}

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

// bge-m3实例化 Embedding模型
const bgem3 = new OpenAI({
    baseURL: "http://localhost:11434/v1",
    apiKey: "ollama"
});

// 向量化函数
async function getEmbedding(text) {
    try {
        const response = await bgem3.embeddings.create({
            model: "bge-m3",
            input: text
        });
        return response.data[0].embedding;
    } catch (error) {
        console.error("调用失败:", error);
    }
}

// 查询向量数据库
const searchVectraDB = async (query) => {
    console.log(`正在检索: "${query}"...`);

    const queryVector = await getEmbedding(query);

    const results = await index.queryItems(queryVector, query, 3); // 取最相似的 3 条

    if (results.length > 0) {
        console.log("检索结果:");
        for (const result of results) {
            // result.score 是余弦相似度，0~1 之间，越接近 1 越相似
            console.log(`相似度: ${result.score.toFixed(4)}`);
            console.log(`内容: ${result.item.metadata.text}`);
            console.log(`元数据: ${JSON.stringify(result.item.metadata)}`);
        }
    } else {
        console.log("未找到相关数据");
    }

    return results;
};

// 会话列表查询接口
const agentConversation = async (req, res) => {
    try {
        const searchConversation = db.prepare('SELECT * FROM conversations');
        const conversationList = searchConversation.all();

        res.json({
            code: 200,
            data: {
                message: '会话列表获取成功',
                conversationList
            }
        })
    } catch(error) {
        res.json({
            code: 500,
            data: {
                message: JSON.stringify(error)
            }
        })
    }
}

// 会话详情查询接口
const agentConversationDetail = async (req, res) => {
    try {
        const {conversation_id} = req.body;

        const getConversationDetail = db.prepare('SELECT * FROM messages WHERE conversation_id = ?');
        const conversationDetail = getConversationDetail.all(conversation_id);

        res.json({
            code: 200,
            data: {
                message: '会话详情获取成功',
                conversationDetail
            }
        })
    } catch(error) {
        res.json({
            code: 500,
            data: {
                message: JSON.stringify(error)
            }
        })
    }
}

// 创建新会话
const agentConversationCreate = async (req, res) => {
    try {
        const { question } = req.body;

        // 新会话入库，传入标题
        const insertConversation = db.prepare('INSERT INTO conversations (title) VALUES (?)');
        const conversation = insertConversation.run(question);

        // 返回会话ID
        res.json({
            code: 200,
            data: {
                message: '会话创建成功',
                conversation_id: conversation.lastInsertRowid
            }
        })
    } catch(error) {
        res.json({
            code: 500,
            data: {
                message: JSON.stringify(error)
            }
        })
    }
}

// Vercel AI SDK 调用接口
const agentVercel = async (req, res) => {
    const { id, messages, conversation_id:cid, question } = req.body;

    // 获取从向量库中查询到的数据，限制3条，目前存储格式有问题，尚待优化
    const vecMessages = await searchVectraDB(question);

    console.log(vecMessages);

    let conversation_id = cid;
    let conversationDetail = [];
    let conversationSQL = [];

    // const oldMessages = await convertToModelMessages(messages);

    const newMessage = [{ role: 'user', content: [{ type: 'text', text: question }] }];

    // 通过会话ID查询过往对话数据，限制未被摘要过的消息
    const getConversationDetail = db.prepare('SELECT * FROM messages WHERE conversation_id = ? AND summarized = 0 ORDER BY created_at ASC');
    conversationSQL = getConversationDetail.all(conversation_id);
    console.log('查询结果：', conversationSQL);
    conversationDetail = conversationSQL.map(detail => detail.content);
    conversationDetail.push(JSON.stringify(newMessage));
    // console.log('查询会话ID为 ', conversation_id, ' 的消息数据');

    // 通过会话ID查询摘要
    const getSummary = db.prepare('SELECT * FROM summary WHERE conversation_id = ? ORDER BY id DESC LIMIT 1');
    const summary = getSummary.all(conversation_id);
    console.log('summary: ', summary);

    try {
        // 连接MCP服务
        const mcpClient = await createMCPClient({
            transport: {
                type: 'http',
                url: 'http://localhost:8081/mcp',
            }
        });

        const tools = await mcpClient.tools();

        // console.log('传入上下文', JSON.stringify(newMessages));
        // console.log('查询上下文', JSON.stringify(conversationDetail));

        // 声明要发送给模型的上下文，拼接版，不要这个，已经被Vercel AI SDK处理好了，不需要手动拼接
//         const messages = [];
//         let tempContent = [];
//         for(let message of conversationDetail) { // 遍历要处理的消息列表
//             if(message.role === 'user') {
//                 console.log('user:', message);
//                 if(tempContent.length) {
//                     messages.push({
//                         role: 'assistant',
//                         content: tempContent
//                     });
//                     tempContent = [];
//                 }
//                 messages.push({
//                     role: 'user',
//                     content: [
//                         { type: 'text', text: message.content }
//                     ]
//                 })
//             } else if (message.role === 'assistant') {
//                 console.log('assistant:', message);
//                 const messagesList = JSON.parse(message.content);
//                 for(let content of messagesList) {
//                     console.log('遍历存储的系统消息：', content);
//                     if(content.type === 'text') {
//                         tempContent.push({ type: 'text', text: content.text });
//                     } else if(content.type === 'tool-call') {
//                         tempContent.push({ type: content.type, toolCallId: content.toolCallId, toolName: content.toolName, input: content.input });
//                     } else if(content.type === 'tool-result') {
//                         if(tempContent.length) {
//                             messages.push({
//                                 role: 'assistant',
//                                 content: tempContent
//                             });
//                             tempContent = [];
//                         }
//                         messages.push({
//                             role: 'tool',
//                             content: [
//                                 { type: content.type, toolCallId: content.toolCallId, toolName: content.toolName, output: { type: 'json', value: content.output } }
//                             ]
//                         })
//                     }
//                 }
// //{"role":"assistant","content":[{"type":"tool-call","toolCallId":"call_d1504dc20ec4413da7831c35","toolName":"get_time","input":{}}]},
// //{"role":"tool","content":[{"type":"tool-result","toolCallId":"call_d1504dc20ec4413da7831c35","toolName":"get_time","output":{"type":"json","value":{"content":[{"type":"text","text":"2026/12/15 18:38:07"}],"isError":false}}}]}
//             }
//         }

        // console.log(conversationDetail);
        const messages = [];
        for(let message of conversationDetail) {
            messages.push(...JSON.parse(message));
        }

        // console.log('Vercel AI SDK传输的上下文：', oldMessages, JSON.stringify(oldMessages));
        console.log('处理后查询上下文：', messages, JSON.stringify(messages));

        // event.content
        // [
        //     {
        //         type: 'reasoning',
        //         text: 'The user wants to test two tool calls at once. Make two independent calls. For example, get_time and get_longlat (Beijing).',
        //         providerMetadata: undefined
        //     },
        //     {
        //         type: 'text',
        //         text: '好的，我将同时调用两个独立的工具进行测试：获取当前时间和查询北京的经纬度。',
        //         providerMetadata: undefined
        //     },
        //     {
        //         type: 'tool-call',
        //         toolCallId: 'call_f60e06ca877842e6b2fa5306',
        //         toolName: 'get_time',
        //         input: {},
        //         providerExecuted: undefined,
        //         providerMetadata: undefined,
        //         toolMetadata: {clientName: 'ai-sdk-mcp-client', toolName: 'get_time'},
        //         dynamic: true,
        //         title: undefined
        //     },
        //     {
        //         type: 'tool-call',
        //         toolCallId: 'call_8f947d1e516f44559cb60e2c',
        //         toolName: 'get_longlat',
        //         input: {cityName: '北京'},
        //         providerExecuted: undefined,
        //         providerMetadata: undefined,
        //         toolMetadata: {clientName: 'ai-sdk-mcp-client', toolName: 'get_longlat'},
        //         dynamic: true,
        //         title: undefined
        //     },
        //     {
        //         type: 'tool-result',
        //         toolCallId: 'call_f60e06ca877842e6b2fa5306',
        //         toolName: 'get_time',
        //         input: {},
        //         output: {content: [Array], isError: false},
        //         dynamic: true,
        //         toolMetadata: {clientName: 'ai-sdk-mcp-client', toolName: 'get_time'}
        //     },
        //     {
        //         type: 'tool-result',
        //         toolCallId: 'call_8f947d1e516f44559cb60e2c',
        //         toolName: 'get_longlat',
        //         input: {cityName: '北京'},
        //         output: {content: [Array], isError: false},
        //         dynamic: true,
        //         toolMetadata: {clientName: 'ai-sdk-mcp-client', toolName: 'get_longlat'}
        //     },
        //     {
        //         type: 'reasoning',
        //         text: 'Please report the results concisely.',
        //         providerMetadata: undefined
        //     },
        //     {
        //         type: 'text',
        //         text: '两个工具已成功并行调用，测试结果如下：\n' +
        //             '\n' +
        //             '**1. 获取当前时间（get_time）**\n' +
        //             '- 当前时间：2026年12月16日 10:17:20（东八区）\n' +
        //             '\n' +
        //             '**2. 获取城市经纬度（get_longlat）**\n' +
        //             '- 城市：北京（中国）\n' +
        //             '- 纬度：39.9075\n' +
        //             '- 经度：116.39723\n' +
        //             '- 海拔：49 米\n' +
        //             '- 时区：Asia/Shanghai\n' +
        //             '\n' +
        //             '✅ 测试通过：两个无依赖关系的工具调用已在同一批次中一次性完成，均正常返回结果。',
        //         providerMetadata: undefined
        //     }
        // ]

        // 关于模型思考内容是否要保留在上下文中
        // claude、qwen、GLM 默认不保留，但可以选择保留，会增加上下文长度
        // deepseek 上下文中不保留思考过程，但会保留工具调用的思考过程
        // kimi 部分模型必须保留，但更多是选择保留，默认关闭
        // minimax 强调必须保留思考过程
        // 因此考虑保留工具调用及其思考，去除这之外的所有思考过程

        // 流式输出
        const result = streamText({
            model: alibaba (modelName),
            tools: tools,
            stopWhen: stepCountIs(5),
            system: `
                        # 身份
                        你是一个专业的 AI 智能体。
                        你需要遵循以下工作流：
                        1. 分析用户需求
                        2. 调用相关工具
                        3. 给出最终回复
                        
                        # 过往对话摘要（不包括现有上下文）
                        ${summary[0]?.content}
                    `,
            messages,
            onFinish: async (event) => {
                // console.log('UIMessages：', event.responseMessages, JSON.stringify(event.responseMessages));
                // console.log(event.content, event.text);
                const usage = event.usage; // totalUsage
                console.log('usage', usage);
                console.log("输入token：", usage.inputTokens, " 命中缓存：", usage.inputTokenDetails.cacheReadTokens, " 未命中缓存：", usage.inputTokenDetails.noCacheTokens);
                console.log("输出token：", usage.outputTokens, " 输出文本token：", usage.outputTokenDetails.textTokens, " 思考消耗token：", usage.outputTokenDetails.reasoningTokens);
                console.log("总消耗token：", usage.totalTokens);

                const insertMessage = db.prepare('INSERT INTO messages (conversation_id, role, content, token_count, input_tokens, output_tokens, cache_read_tokens) VALUES (?, ?, ?, ?, ?, ?, ?)');
                const saveMessages = db.transaction((conversation_id, userMessage, aiMessage, usage) => {
                    insertMessage.run(conversation_id, 'user', userMessage, usage.totalTokens, usage.inputTokens, usage.outputTokens, usage.inputTokenDetails.cacheReadTokens);
                    insertMessage.run(conversation_id, 'assistant', aiMessage, usage.totalTokens, usage.inputTokens, usage.outputTokens, usage.inputTokenDetails.cacheReadTokens);
                });

                // 向量化数据
                const response = await getEmbedding(event.text);
                // console.log(response);

                // UIMessage入库
                try {
                    // console.log('即将保存消息：', conversation_id, newMessage, event.responseMessages);
                    saveMessages(conversation_id, JSON.stringify(newMessage), JSON.stringify(event.responseMessages), usage);
                    // console.log('消息保存成功', conversation_id, newMessage, event.responseMessages);
                } catch(error) {
                    console.log('出错了', error);
                }

                await index.insertItem({
                    vector: response,
                    metadata: {
                        conversation_id,
                        text: event.text,
                        source: 'ollama_bge_m3',
                        timestamp: new Date()
                    }
                });

                console.log("向量数据已成功存入Vectra");

                try {
                    // 发现输入上下文超过限制
                    if (usage.inputTokens >= 700000) {
                        // 摘要并不需要小模型，直接让主模型带缓存做摘要，极致性价比
                        // 使用小模型进行摘要，直接输出模式
                        // const { text, usage, finishReason } = await generateText({
                        //     model: alibaba('qwen4-35b-a3b'),
                        //     prompt: `
                        //                 # 角色
                        //                 你是一个专业的对话摘要助手。
                        //
                        //                 # 任务
                        //                 请阅读以下 JSON 格式的聊天记录，提取核心信息，并生成一段简明扼要的中文摘要。后六条数据无需摘要
                        //
                        //                 # 约束
                        //                 1. 忽略无意义的寒暄（如“你好”、“在吗”）。
                        //                 2. 重点总结用户提出的问题、核心诉求以及助手的最终解决方案。
                        //                 3. 摘要必须客观，不要包含你的主观评论。
                        //                 4. 字数控制在 100 字以内。
                        //
                        //                 # 输入数据
                        //                 ${JSON.stringify(conversationDetail)}
                        //             `
                        // });
                        // console.log('摘要后的文本：', text, usage);

                        // 计算截取ID  目标ID < index
                        let index = conversationSQL[conversationSQL.length - 1].id + 1;
                        let sumToken = 0;
                        for(let i = conversationSQL.length - 1 ; sumToken < 200000; i = i - 2 ) {
                            sumToken = sumToken + conversationSQL[i].input_tokens - conversationSQL[i].cache_read_tokens;
                            if(sumToken < 200000) {
                                index = conversationSQL[i - 2]?.id ? conversationSQL[i - 2].id : conversationSQL.length;
                            }
                        }

                        // 筛选摘要数据，去除近期对话消息
                        let sumMessages = conversationSQL.filter(message => {
                            if (message.id < index) {
                                return message;
                            }
                        });

                        // console.log('去除近期后的历史对话：', sumMessages);

                        sumMessages = sumMessages.map(detail => detail.content);
                        sumMessages.push(JSON.stringify([{role: 'user',
                            content: [{
                                type: 'text',
                                text: '请基于以上所有对话内容，生成一份简洁的压缩摘要，保留关键决策和上下文。如果已有摘要，请根据新对话更新。'
                            }]
                        }]));

                        // console.log('处理好后的历史对话：', sumMessages);

                        const tempMessages = [];
                        for (let message of sumMessages) {
                            tempMessages.push(...JSON.parse(message));
                        }

                        console.log('摘要消息：', JSON.stringify(tempMessages));

                        // 超出阈值，强制清理上下文，进行摘要
                        const {text, usage:cumUsage} = await generateText({
                            model: alibaba(modelName),
                            system: `
                                # 身份
                                你是一个专业的 AI 智能体。
                                你需要遵循以下工作流：
                                1. 分析用户需求
                                2. 调用相关工具
                                3. 给出最终回复
                                
                                # 过往对话摘要（不包括现有上下文）
                                ${summary[0]?.content}
                            `,
                            messages: tempMessages
                        })

                        console.log("输入token：", cumUsage.inputTokens, " 命中缓存：", cumUsage.inputTokenDetails.cacheReadTokens, " 未命中缓存：", cumUsage.inputTokenDetails.noCacheTokens);
                        console.log("输出token：", cumUsage.outputTokens, " 输出文本token：", cumUsage.outputTokenDetails.textTokens, " 思考消耗token：", cumUsage.outputTokenDetails.reasoningTokens);
                        console.log("总消耗token：", cumUsage.totalTokens);

                        // 消息标志，表示已经做过摘要，后续的调用中不携带这些消息
                        const insertSummary = db.prepare('INSERT INTO summary (conversation_id, content) VALUES (?, ?)');
                        const updateMessages = db.prepare('UPDATE messages SET summarized = 1 WHERE conversation_id = ? AND id NOT IN (SELECT id FROM messages WHERE id >= ?)');
                        db.transaction(conversation_id => {
                            insertSummary.run(conversation_id, text);
                            updateMessages.run(conversation_id, index);
                        })(conversation_id);

                        console.log('摘要内容：', text);
                    }
                } catch(error) {
                    console.log('摘要出错：', error)
                }
            }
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

export {agentHealth, agentChat, agentVercel, agentConversation, agentConversationDetail, agentConversationCreate};
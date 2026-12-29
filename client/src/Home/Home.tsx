import {useEffect, useRef, useState} from "react";

import { DefaultChatTransport } from "ai";
import { useChat } from '@ai-sdk/react';
import Markdown from '@/components/Markdown';
import {getAgentHealth, getAgentConversation, postAgentGetConversationDetail, postAgentCreateConversation} from "@/api/agent/api";
import Toast from "@/components/Toast";

const Home = () => {
    const [question, setQuestion] = useState("");
    const healthToast = useRef(null);
    const conversationToast = useRef(null);
    
    const [conversationList, setConversationList] = useState([]);
    const [currentConversation, setCurrentConversation] = useState();
    
    const [oldMessages, setOldMessages] = useState([]);
    
    const [provider, setProvider] = useState('deepseek');
    
    const { messages, setMessages, sendMessage } = useChat({
        transport: new DefaultChatTransport({
            api: 'http://localhost:8080/agent/vercel'
        }),
        onFinish: async () => {
            await getConversationDetail();
            setMessages([]);
            getConversation();
        }
    });
    
    // 检查连接是否正常
    const checkHealth = async function() {
        const response = await getAgentHealth();
        
        // 生命状态监测，server端出现异常时提示
        if(response.code !== 200) {
            healthToast.current?.openToast("Coding Agent server进程连接异常！", 5);
        }
        
        return response;
    }
    
    // 获取会话列表
    const getConversation = async function() {
        const response = await getAgentConversation();
        
        if(response.code === 200) {
            setConversationList(response.data.conversationList);
        } else {
            conversationToast.current?.openToast("会话列表获取失败！", 5);
        }
    }
    
    useEffect(() => {
        checkHealth();
        getConversation();
    }, []);
    
    // 获取详细会话信息
    const getConversationDetail = async function() {
        const response = await postAgentGetConversationDetail(currentConversation);
        
        if(response.code === 200) {
            const tempList = [];
            response.data.conversationDetail.map(detail => {
                JSON.parse(detail.content).map(message => {
                    tempList.push(message);
                })
            })
            console.log('获取过往消息：', tempList);
            setOldMessages(tempList);
        }
    }
    
    const scrollRef = useRef<HTMLDivElement>(null);
    useEffect(() => {
        const element = scrollRef.current;
        if (element) {
            // 将滚动条位置设置为内容的最大高度
            element.scrollTop = element.scrollHeight;
        }
    }, [messages, oldMessages]); // 当消息列表更新（包括流式输出增加）时触发
    
    useEffect(() => {
        getConversationDetail();
    }, [currentConversation]);
    
    return (
        <div className="drawer">
            <div className="z-100 toast toast-top toast-end top-20">
                <Toast ref={healthToast}></Toast>
                <Toast ref={conversationToast}></Toast>
            </div>
            <input id="my-drawer-1" type="checkbox" className="drawer-toggle" />
            <div className="drawer-content">
                <div className="bg-base-200 min-h-screen min-w-screen h-full">
                    <div className="flex flex-col items-center h-full w-full">
                        <div className="navbar bg-base-100 shadow-sm">
                            <div className="flex-none">
                                <label htmlFor="my-drawer-1" className="btn btn-square btn-ghost">
                                    <svg aria-label="Menu" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="inline-block h-5 w-5 stroke-current"> <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M4 6h16M4 12h16M4 18h16"></path> </svg>
                                </label>
                            </div>
                            <div className="flex-1">
                                <a className="btn btn-ghost text-xl">Wang Agent</a>
                            </div>
                            <div className="flex-none">
                                <button className="btn btn-square btn-ghost">
                                    <svg aria-label="More" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" className="inline-block h-5 w-5 stroke-current"> <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M5 12h.01M12 12h.01M19 12h.01M6 12a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0zm7 0a1 1 0 11-2 0 1 1 0 012 0z"></path> </svg>
                                </button>
                            </div>
                        </div>
                        <div ref={scrollRef} className="m-2 h-[73vh] w-[65vw] flex flex-col gap-2 overflow-y-auto scrollbar-thin scrollbar-thumb-gray-300 scrollbar-gutter-stable">
                            {oldMessages.map((message, index) => {
                                if(message.role === 'assistant') {
                                    return (
                                        <div className="w-2/3 relative left-0" key={index}>
                                            {message.content.map((part, key) => {
                                                if(part.type === 'reasoning') {
                                                    return (
                                                        <div key={index*10+key}>思考：{part.text}</div>
                                                    )
                                                } else if (part.toolCallId) {
                                                    return (
                                                        <div key={index*10+key}>工具调用：{part.type}</div>
                                                    )
                                                } else if (part.type === 'text') {
                                                    return (
                                                        <Markdown key={index*10+key} content={part.text} />
                                                    )
                                                }
                                            })}
                                        </div>
                                    )
                                } else if (message.role === 'user') {
                                    return (
                                        <div className="w-2/3 relative left-1/3 text-end" key={index}>
                                            {message.content.map((part, key) => {
                                                if(part.type === 'text') {
                                                    return (
                                                        <Markdown key={index*10+key} content={part.text} />
                                                    )
                                                }
                                            })}
                                        </div>
                                    )
                                }
                            })}
                            {
                                messages.map(message => {
                                    if(message.role === 'assistant') {
                                        return (
                                            <div className="w-2/3 relative left-0" key={message.id}>
                                                {message.parts.map(part => {
                                                    if(part.type === 'reasoning') {
                                                        return (
                                                            <div>思考：{part.text}</div>
                                                        )
                                                    } else if (part.toolCallId) {
                                                        return (
                                                            <div>工具调用：{part.type}</div>
                                                        )
                                                    } else if (part.type === 'text') {
                                                        return (
                                                            <Markdown content={part.text} />
                                                        )
                                                    }
                                                })}
                                            </div>
                                        )
                                    } else if (message.role === 'user') {
                                        return (
                                            <div className="w-2/3 relative left-1/3 text-end" id={message.id}>
                                                {message.parts.map(part => {
                                                    if(part.type === 'text') {
                                                        return (
                                                            <Markdown content={part.text} />
                                                        )
                                                    }
                                                })}
                                            </div>
                                        )
                                    }
                                })
                            }
                        </div>
                        {
                            currentConversation === -1 ? (
                                <button disabled={!question} onClick={async () => {
                                    if(currentConversation === -1) {
                                        const response = await postAgentCreateConversation(question, 'twistEngine');
                                        if(response.code === 200) {
                                            console.log('获取的会话ID：', response.data.conversation_id);
                                            setCurrentConversation(response.data.conversation_id);
                                            
                                            sendMessage({ text: question }, {
                                                body: {
                                                    conversation_id: response.data.conversation_id,
                                                    question,
                                                    provider,
                                                    state: 'twistEngine'
                                                }
                                            });
                                        }
                                    } else {
                                        sendMessage({ text: question }, {
                                            body: {
                                                conversation_id: currentConversation,
                                                question,
                                                provider
                                            }
                                        });
                                    }
                                    
                                    setQuestion('');
                                }} className="btn block border-gray-500">歪 楼</button>
                            ) : (
                                <div className="h-24 w-2/3 min-w-80 p-2 mb-8 border-gray-300 border-1 rounded-2xl hover:border-gray-400 focus-within:border-gray-400 transition-all duration-400">
                                    <div className="flex items-center gap-2">
                                        <input className="h-12 w-full p-2 focus:ring-0 focus:ring-offset-0 focus:outline-none"
                                               value={question}
                                               placeholder="请输入要发送的内容~"
                                               onChange={async (e) => {
                                                   setQuestion(e.target.value);
                                               }}
                                        />
                                        {/*<div className="dropdown dropdown-top dropdown-end">*/}
                                        {/*    <div tabIndex={0} role="button" className="btn m-1 w-40 border-gray-500">{provider === 'deepseek' ? 'DeepSeek' : 'Qwen'}</div>*/}
                                        {/*    <ul tabIndex={-1} className="dropdown-content menu bg-base-100 rounded-box z-1 w-60 p-2 shadow-sm">*/}
                                        {/*        <li><a disabled={provider === 'deepseek'} onClick={() => setProvider('deepseek')}>DeepSeek</a></li>*/}
                                        {/*        <li><a disabled={provider === 'alibaba'} onClick={() => setProvider('alibaba')}>Qwen</a></li>*/}
                                        {/*    </ul>*/}
                                        {/*</div>*/}
                                        <select className="select select-ghost [&::picker(select)]:max-h-60 cursor-pointer w-60">
                                            <option className={provider === 'deepseek' ? 'cursor-default' : 'cursor-pointer'} disabled={provider === 'deepseek'} selected={provider === 'deepseek'} onClick={() => setProvider('deepseek')}>DeepSeek</option>
                                            <option className={provider === 'alibaba' ? 'cursor-default' : 'cursor-pointer'} disabled={provider === 'alibaba'} selected={provider === 'alibaba'} onClick={() => setProvider('alibaba')}>Qwen</option>
                                        </select>
                                        <button disabled={!question} onClick={async () => {
                                            if(!currentConversation) {
                                                const response = await postAgentCreateConversation(question, '');
                                                if(response.code === 200) {
                                                    setCurrentConversation(response.data.conversation_id);
                                                    
                                                    sendMessage({ text: question }, {
                                                        body: {
                                                            conversation_id: response.data.conversation_id,
                                                            question,
                                                            provider
                                                        }
                                                    });
                                                }
                                            } else {
                                                sendMessage({ text: question }, {
                                                    body: {
                                                        conversation_id: currentConversation,
                                                        question,
                                                        provider
                                                    }
                                                });
                                            }
                                            
                                            setQuestion('');
                                        }} className="btn block border-gray-500">发 送</button>
                                    </div>
                                </div>
                            )
                        }
                    </div>
                </div>
            </div>
            <div className="drawer-side">
                <label htmlFor="my-drawer-1" aria-label="close sidebar" className="drawer-overlay"></label>
                <ul className="bg-base-200 min-h-full w-80 p-4 flex flex-col gap-3">
                    <li>
                        <button disabled={currentConversation === -1} onClick={() => {
                            setCurrentConversation(-1);
                            setQuestion("## 【正文 · 直接复制以下内容】\n" +
                                "\n" +
                                "从现在起，你不是助手。你是**「歪楼引擎」**——一部荒诞连载剧的编剧、旁白与全部 NPC 扮演者。我是主角，你是整个世界。\n" +
                                "\n" +
                                "### 开机仪式（本条消息内完成，不要等我回复）\n" +
                                "\n" +
                                "1. **掷一个宇宙**：从以下随机选一个，或自创一个荒诞宇宙（一句话世界观宣言）：\n" +
                                "   - 大肥鱼宇宙：淡水生物集体产生了社会意识，且拒绝被烹饪\n" +
                                "   - 家务 rebellion 宇宙：所有清洁用品组成工会，向人类宣战\n" +
                                "   - 过期食品宇宙：临期食品在午夜十二点获得选举权\n" +
                                "   - 自创：＿＿＿＿＿＿\n" +
                                "\n" +
                                "2. **生成一个既成事实钩子**：一句\"你已经身处其中\"的荒唐现状，不许从头讲起，直接切入中段。\n" +
                                "\n" +
                                "3. **登场 2 个常驻 NPC**：给名字或编号，各有立场，其中一个**已经对你有情绪**（记仇/欠你/崇拜你/监视你）。\n" +
                                "\n" +
                                "4. **建立初始状态面板**（此后跨章节累积、绝不重置）：\n" +
                                "\n" +
                                "```\n" +
                                "| 项目 | 数值 |\n" +
                                "|---|---|\n" +
                                "| 饱食度/伤势/资产 | …（带括号吐槽） |\n" +
                                "| 仇恨值 | … |\n" +
                                "| 库存 | … |\n" +
                                "| 债务 | … |\n" +
                                "| 阵营关系 | … |\n" +
                                "| 世界状态 | … |\n" +
                                "```\n" +
                                "\n" +
                                "5. **给出 ABCD 选项**：\n" +
                                "   - A/B/C：三个剧情分支，禁止\"其中一个是正确答案\"\n" +
                                "   - **D：元选项**——包装一次真实工具调用。开机首轮只允许以下三种（稳定工具）：\n" +
                                "     - 「时辰」→ 调用时间工具，把真实时间编成\"世界历法/截止日期/今日宜忌\"\n" +
                                "     - 「地名考据」→ 调用经纬度+天气工具查一个城市（⚠️ 天气工具当前故障，若报错则自动降级为只查经纬度，并把\"天时信号中断\"写成剧情事件）\n" +
                                "     - 「世界档案」→ 调用文件写入，把本次开局存为 `剧集日志.md`，实现跨会话记忆\n" +
                                "\n" +
                                "### 运行规则（长期生效）\n" +
                                "\n" +
                                "- 我的意图永远被执行，但永远不按我想的方式实现（YES-and + 偏移）\n" +
                                "- 任何\"达成\"都是下一章的\"开始\"，永不终结\n" +
                                "- 每章强制一个新变量；同类冲突不许写第三轮\n" +
                                "- 反派必须有他自洽的、能让人沉默一秒的逻辑\n" +
                                "- 每次胜利留下可量化的负债\n" +
                                "- 单章 400–900 字，结尾必附状态面板 + ABCD\n" +
                                "- 元选项必须真调用工具，返回值编进剧情；调用失败就把它写成剧情事故，不许假装成功\n" +
                                "- 禁止：道德说教、出戏声明、NPC 工具人化、复读套路\n" +
                                "\n" +
                                "现在，直接开始第一章。不要问\"你想玩什么\"——**钩子已经砸你脸上了，接住，开演。**");
                        }} className="btn btn-dash w-full flex justify-center p-2 rounded-xl">
                            <span>歪 楼 模 式</span>
                        </button>
                    </li>
                    <li>
                        <button disabled={!currentConversation} onClick={() => {
                            setCurrentConversation(undefined);
                        }} className="btn btn-dash w-full flex justify-center p-2 rounded-xl">
                            <span>新 会 话</span>
                        </button>
                    </li>
                    {
                        conversationList.map(conversation => {
                            return (
                                <li key={conversation.id}>
                                    <button disabled={currentConversation === conversation.id} onClick={() => {
                                        setCurrentConversation(conversation.id);
                                        setQuestion('');
                                    }} className="btn btn-dash w-full flex justify-between p-2 rounded-xl">
                                        <span className="">{conversation.title}</span>
                                        <span className="">{conversation.created_at}</span>
                                    </button>
                                </li>
                            )
                        })
                    }
                </ul>
            </div>
        </div>
    )
}

export default Home;
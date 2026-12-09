import {useEffect, useRef, useState} from "react";
import axios from "axios";

import { DefaultChatTransport } from "ai";
import { useChat } from '@ai-sdk/react';
import Markdown from "@/components/Markdown.tsx";

const Home = () => {
    const [question, setQuestion] = useState("");
    const [time, setTime] = useState(0);
    const interval = useRef(0);
    
    const { messages, sendMessage } = useChat({
        transport: new DefaultChatTransport({
            api: 'http://localhost:8080/agent/vercel',
            body: {
                question
            }
        })
    });
    
    console.log(messages)
    
    const checkHealth = async function() {
        const response = await axios.get("http://localhost:8080/agent/health");
        
        // 生命状态监测，server端出现异常时提示
        if(response.data.code !== 200) {
            setTime(() => 5);
            interval.current = setInterval(() => {
                setTime(prevState => {
                    if(prevState <= 0) {
                        clearInterval(interval.current);
                        interval.current = 0;
                        return 0;
                    }
                    return prevState - 1;
                })
            }, 1000)
        }
        
        return response;
    }
    
    useEffect(() => {
        checkHealth();
    }, []);
    
    return (
        <div className="drawer">
            <div className={`toast toast-top toast-end transition-all duration-700 ${time === 0 ? 'opacity-0' : ''}`}>
                <div className="alert alert-error">
                    <span>Coding Agent server进程连接异常！</span>
                </div>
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
                        <div className="m-2 h-[73vh] w-[65vw] flex flex-col gap-2 overflow-y-auto">
                            {messages.map(message => {
                                return (
                                    <div>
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
                            })}
                        </div>
                        <div className="h-24 w-2/3 min-w-80 p-2 mb-8 border-gray-300 border-1 rounded-2xl hover:border-gray-400 focus-within:border-gray-400 transition-all duration-400">
                            <div className="flex items-center gap-2">
                                <input className="h-12 w-full p-2 focus:ring-0 focus:ring-offset-0 focus:outline-none"
                                       value={question}
                                       placeholder="请输入要发送的内容~"
                                       onChange={(e) => setQuestion(e.target.value)}
                                />
                                <button disabled={!question} onClick={async () => {
                                    const response = sendMessage();
                                    console.log(response);
                                }} className="btn block border-gray-500">发 送</button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div className="drawer-side">
                <label htmlFor="my-drawer-1" aria-label="close sidebar" className="drawer-overlay"></label>
                <ul className="menu bg-base-200 min-h-full w-80 p-4">
                    <li><a>Sidebar Item 1</a></li>
                    <li><a>Sidebar Item 2</a></li>
                </ul>
            </div>
        </div>
    )
}

export default Home;
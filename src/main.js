import OpenAI from "openai";
import {toolLists, toolNames, tools} from "./tools/tools.js";

const host = new OpenAI({
    apiKey: process.env.API_KEY,
    baseURL: "https://maas.qianwenaiapi.com/compatible-mode/v1"
});

let block = true;
let runblock = 1;

const question = "我明天到大后天想去杭州旅游，帮我规划一下行程";

const messages = [
    // { role: "system" , content: "" },
    { role: "user", content: question }
]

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
        // console.log(messages);
    }

    runblock++;
}

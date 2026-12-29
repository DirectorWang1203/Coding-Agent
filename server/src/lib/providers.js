import {createAlibaba} from "@ai-sdk/alibaba";
import {createDeepSeek} from "@ai-sdk/deepseek";

// alibaba实例化
const alibaba = createAlibaba({
    apiKey: process.env.ALIBABA_API_KEY,
    baseURL: "https://maas.qianwenaiapi.com/compatible-mode/v1"
})

// deepseek实例化
const deepseek = createDeepSeek({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: "https://api.deepseek.com"
})

// 全局定义模型名称与调用模型
const getModel = (provider) => {
    let model, modelName;
    if(provider === 'alibaba') {
        model = alibaba;
        modelName = 'qwen4-35b-a3b';
    } else if(provider === 'deepseek') {
        model = deepseek;
        modelName = 'deepseek-flash';
    }

    if(!model) {
        return {alibaba, modelName: 'qwen4-35b-a3b'};
    } else {
        return {model, modelName};
    }
}

export {getModel};
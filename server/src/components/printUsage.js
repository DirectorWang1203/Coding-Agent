/**
 * 打印 usage 的各项数值
 * @param usage Vercel AI SDK 返回的模型消耗总览
 * @returns {undefined} 无返回值
 */

const printUsage = (usage) => {
    try {
        console.log("输入token：", usage.inputTokens, " 命中缓存：", usage.inputTokenDetails.cacheReadTokens, " 未命中缓存：", usage.inputTokenDetails.noCacheTokens);
        console.log("输出token：", usage.outputTokens, " 输出文本token：", usage.outputTokenDetails.textTokens, " 思考消耗token：", usage.outputTokenDetails.reasoningTokens);
        console.log("总消耗token：", usage.totalTokens);
    } catch(error) {
        console.error(JSON.stringify(error));
    }
}

export default printUsage;
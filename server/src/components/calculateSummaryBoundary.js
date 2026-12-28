/**
 * 根据 Token 限制计算摘要截断边界
 * @param conversationSQL 对话消息数组
 * @param limit 最大 Token 阈值
 * @param text 要添加的最后一条指令，不传则不添加
 * @returns 截断的索引 ID， 截断后的消息数组
 */

const calculateSummaryBoundary = (conversationSQL, limit, text) => {
    try {
        // 计算截取ID  目标ID < index
        let index = conversationSQL[conversationSQL.length - 1].id + 1;
        let sumToken = 0;
        for(let i = conversationSQL.length - 1 ; sumToken < limit; i = i - 2 ) {
            sumToken = sumToken + conversationSQL[i].input_tokens - conversationSQL[i].cache_read_tokens;
            if(sumToken < limit) {
                index = conversationSQL[i - 2]?.id ? conversationSQL[i - 2].id : conversationSQL.length;
            }
        }

        // 筛选摘要数据，去除近期对话消息
        let tempMessages = conversationSQL.filter(message => {
            if (message.id < index) {
                return message;
            }
        });

        // 整理数组，添加摘要指令
        tempMessages = tempMessages.map(detail => detail.content);
        if(text) {
            tempMessages.push(JSON.stringify([{role: 'user',
                content: [{
                    type: 'text',
                    text
                }]
            }]));
        }

        // 获取最终传入模型的上下文
        const sumMessages = [];
        for (let message of tempMessages) {
            sumMessages.push(...JSON.parse(message));
        }

        return {index, sumMessages};
    } catch(error) {
        console.error(JSON.stringify(error));
    }
}

export default calculateSummaryBoundary;
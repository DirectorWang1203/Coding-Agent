import {get, post} from '@/api/request';

// 呼吸监测
const getAgentHealth = async function() {
    const response = await get("/agent/health");
    
    return response;
}

// 获取会话列表
const getAgentConversation = async function() {
    const response = await get("/agent/conversation");
    
    return response;
}

// 获取会话详情
const postAgentGetConversationDetail = async function(conversation_id:number) {
    const response = await post("/agent/conversationDetail", {
        conversation_id
    });
    
    return response;
}

// 创建会话
const postAgentCreateConversation = async function(question:string, state:string) {
    const response = await post('/agent/create', {
        question,
        state
    })
    
    return response;
}

export {getAgentHealth, getAgentConversation, postAgentGetConversationDetail, postAgentCreateConversation};
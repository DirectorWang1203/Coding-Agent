// 获取当前时间

// 工具描述
const get_time_desc = {
    type: "function",
    function: {
        name: "get_time",
        description: "获取东八区当前年月日时分秒。使用场景：1) 用户询问当前时间；2) 部分其他工具调用需要年月日时分秒作为参数，调用获取。",
        parameters: {
            type: "object",
            properties: {

            },
            required: []
        }
    }
};

// 获取当前时间的工具
const get_time = async function() {
    try {
        const now = new Date();
        const result = now.toLocaleString('zh-CN', {
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit',
            hour12: false,
            timeZone: 'Asia/Shanghai'
        });
        return {
            content: [
                { type: 'text', text: result }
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

// MCP 工具
const getTimeTool = {
    name: get_time_desc.function.name,
    description: get_time_desc.function.description,
    inputSchema: {

    },
    execute: get_time
}

export {get_time_desc, get_time, getTimeTool};
// 获取天气预报
import axios from "axios";
import { z } from "zod";

// 工具描述
const get_weather_desc = {
    type: "function",
    function: {
        name: "get_weather",
        description: "获取指定城市今天及未来的天气，需要该城市的经纬度。使用场景：1) 用户指定要查询天气；2) 回复中涉及到需要查询天气的情况，确定天气后再回复。",
        parameters: {
            type: "object",
            properties: {
                longitude: { type: "string", description: "要查询天气城市的经度。" },
                latitude: { type: "string", description: "要查询天气城市的纬度。" },
                days: { type: "string", description: "预报天数，支持1-10天，默认返回7天，1为今天，以此类推。" }
            },
            required: ["longitude", "latitude", "days"]
        }
    }
};

// 获取天气预报的工具
async function get_weather({latitude, longitude, days}) {
    try {
        const url = `https://${process.env.HEFENG_HOST}/weather/v1/daily/${latitude}/${longitude}`;

        const response = await axios.get(url, {
            headers: {
                'X-QW-Api-Key': process.env.HEFENG_TOKEN
            },
            params: {
                days: days, // 预报天数，支持 1-10 天，默认返回 7 天
                localTime: true, // 显示当前时间
                lang: 'zh' // 语言
            }
        });

        return {
            content: [
                { type: 'text', text: JSON.stringify(response.data) }
            ]
        };
    } catch(error) {
        return {
            content: [
                { type: 'text', text: '工具调用出错，报错信息：' + JSON.stringify(error) }
            ]
        }
    }
}

// MCP 工具
const getWeatherTool = {
    name: get_weather_desc.function.name,
    description: get_weather_desc.function.description,
    inputSchema: {
        longitude: z.string().describe('要查询天气城市的经度。'),
        latitude: z.string().describe('要查询天气城市的纬度。'),
        days: z.string().describe('预报天数，支持1-10天，默认返回7天，1为今天，以此类推。')
    },
    execute: get_weather
}

export {get_weather_desc, get_weather, getWeatherTool};
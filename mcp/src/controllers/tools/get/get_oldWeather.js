// 获取过往天气
import axios from "axios";
import { z } from "zod";

// 工具描述
const get_oldWeather_desc = {
    type: "function",
    function: {
        name: "get_oldWeather",
        description: "获取指定城市今天及过去的天气，需要该城市的经纬度。使用场景：1) 用户指定要查询天气；2) 回复中涉及到需要查询天气的情况，确定天气后再回复。",
        parameters: {
            type: "object",
            properties: {
                longitude: { type: "string", description: "要查询天气城市的经度。" },
                latitude: { type: "string", description: "要查询天气城市的纬度。" },
                start_date: { type: "string", description: "指定查询的日期，格式为：2025-12-01。" },
                end_date: { type: "string", description: "指定查询截止的日期，查单日则与 start_date 相同，格式为：2025-12-01。" }
            },
            required: ["longitude", "latitude", "start_date", "end_date"]
        }
    }
};

// 获取过往天气的工具
const get_oldWeather = async function({longitude, latitude, start_date, end_date}) {
    try {
        const url = 'https://archive-api.open-meteo.com/v1/archive';
        const params = {
            longitude: longitude,
            latitude: latitude,
            start_date: start_date, // 指定查询的日期
            end_date: end_date,   // 查单日则与 start_date 相同
            daily: 'temperature_2m_max,temperature_2m_min,precipitation_sum',
            timezone: 'Asia/Shanghai'
        };

        const response = await axios.get(url, { params });
        return {
            content: [
                { type: 'text', text: JSON.stringify(response.data.daily) }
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
const getOldWeatherTool = {
    name: get_oldWeather_desc.function.name,
    description: get_oldWeather_desc.function.description,
    inputSchema: {
        longitude: z.string().describe('要查询天气城市的经度。'),
        latitude: z.string().describe('要查询天气城市的纬度。'),
        start_date: z.string().describe('指定查询的日期，格式为：2025-12-01。'),
        end_date: z.string().describe('指定查询截止的日期，查单日则与 start_date 相同，格式为：2025-12-01。')
    },
    execute: get_oldWeather
};

export {get_oldWeather_desc, get_oldWeather, getOldWeatherTool};
// 获取经纬度
import axios from "axios";
import {z} from "zod";

// 工具描述
const get_longlat_desc = {
    type: "function",
    function: {
        name: "get_longlat",
        description: "获取指定城市的经纬度。使用场景：1) 用户指定要查询经纬度；2) 部分其他工具调用需要具体的经纬度作为参数，调用获取。",
        parameters: {
            type: "object",
            properties: {
                cityName: { type: "string", description: "要查询经纬度的城市。" }
            },
            required: ["cityName"]
        }
    }
};

// 获取经纬度的工具
const get_longlat = async function({cityName}) {
    try {
        const response = await axios.get('https://geocoding-api.open-meteo.com/v1/search', {
            params: {
                name: cityName,    // 支持中文，如 '上海'
                count: 1,
                language: 'zh',    // 返回中文名称
                format: 'json'
            }
        })

        // MCP 协议固定返回格式，必须携带 content 数组，数组中的对象要有 type 和 text 属性
        if (response.data && response.data.results?.length > 0) {
            return {
                content: [
                    { type: 'text', text: JSON.stringify(response.data) }
                ]
            };
        } else {
            return {
                content: [
                    { type: 'text', text: '未找到该城市' }
                ]
            };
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
const getLonglatTool = {
    name: get_longlat_desc.function.name,
    description: get_longlat_desc.function.description,
    inputSchema: {
        cityName: z.string().describe('要查询经纬度的城市，如"北京"')
    },
    execute: get_longlat
}

export {get_longlat_desc, get_longlat, getLonglatTool};